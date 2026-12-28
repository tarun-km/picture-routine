// Everything that touches the phone: storage, voice, recording, photos and files.
(function (root) {
  'use strict';

  // ----- storage: one record in IndexedDB, so photos and voices fit -----
  let dbPromise;
  function db() {
    dbPromise = dbPromise || new Promise((resolve, reject) => {
      const r = root.indexedDB.open('picture-routine', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('kv');
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(r.error);
    });
    return dbPromise;
  }
  async function run(mode, fn) {
    const tx = (await db()).transaction('kv', mode);
    const req = fn(tx.objectStore('kv'));
    return new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve(req.result);
      tx.onerror = tx.onabort = () => reject(tx.error);
    });
  }
  const load = () => run('readonly', (s) => s.get('state'));
  const save = (state) => run('readwrite', (s) => s.put(state, 'state'));

  // ----- voice: recorded sound first, then a voice that is stored on the phone. Online voices are never used,
  // because they would send the person's plan to another company.
  const synth = root.speechSynthesis;
  let audio = null;
  let turn = 0;
  function voiceFor(lang) {
    const all = synth ? synth.getVoices() : [];
    return all.find((v) => v.localService && v.lang.toLowerCase().replace('_', '-').split('-')[0] === lang) || null;
  }
  function hush() {
    turn++;
    if (audio) { audio.pause(); audio = null; }
    if (synth) synth.cancel();
  }
  // parts: [{text, sound}]. Resolves to false if some text could not be spoken.
  async function say(parts, lang) {
    hush();
    const mine = turn;
    let all = true;
    for (const p of parts) {
      if (mine !== turn) return true;
      if (p.sound) {
        await new Promise((done) => {
          audio = new Audio(p.sound);
          audio.onended = audio.onerror = audio.onpause = done;
          audio.play().catch(done);
        });
      } else {
        const voice = voiceFor(lang);
        if (!voice) { all = false; continue; }
        await new Promise((done) => {
          const u = new SpeechSynthesisUtterance(p.text);
          u.voice = voice; u.lang = voice.lang; u.rate = 0.85;
          u.onend = u.onerror = done;
          synth.speak(u);
        });
      }
    }
    return all;
  }

  // ----- recording, at most 15 seconds -----
  let recorder = null;
  const readBlob = (blob) => new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
  async function record(onDone) {
    hush();
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const chunks = [];
    const rec = new MediaRecorder(stream, { audioBitsPerSecond: 32000 });
    recorder = rec;
    const limit = setTimeout(stopRecording, 15000);
    rec.ondataavailable = (e) => chunks.push(e.data);
    rec.onstop = async () => {
      clearTimeout(limit);
      stream.getTracks().forEach((t) => t.stop());
      if (recorder === rec) recorder = null;
      onDone(await readBlob(new Blob(chunks, { type: rec.mimeType })));
    };
    rec.start();
  }
  function stopRecording() { if (recorder && recorder.state !== 'inactive') recorder.stop(); }

  // ----- photos are made small, which also removes the place and date stored inside them -----
  async function smallPhoto(file) {
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      const k = Math.min(1, 640 / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.naturalWidth * k));
      c.height = Math.max(1, Math.round(img.naturalHeight * k));
      const g = c.getContext('2d');
      g.fillStyle = '#fff';
      g.fillRect(0, 0, c.width, c.height);
      g.drawImage(img, 0, 0, c.width, c.height);
      return c.toDataURL('image/jpeg', 0.8);
    } finally { URL.revokeObjectURL(url); }
  }

  // ----- files: the phone's share sheet if it takes files, otherwise a download. Phones accept .txt, not .json.
  async function sendFile(text, fileName) {
    const file = new File([text], fileName, { type: 'text/plain' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file);
    a.download = fileName;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  }

  root.Device = { load, save, voiceFor, say, hush, record, stopRecording, smallPhoto, sendFile, synth };
})(window);
