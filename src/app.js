// Picture Routine: a small, offline, dependency-free player and caregiver editor.
// Everything user-written is put into the page with textContent (never innerHTML).
(function () {
  'use strict';

  const M = window.PictureRoutineModel;
  const I = window.PictureRoutineI18n;
  const STORE_KEY = 'picture-routine.v1';
  const MAX_PHOTO_PX = 320;
  const MAX_PHOTO_CHARS = 350000; // keeps localStorage well under its limit

  const view = document.getElementById('view');
  const langSelect = document.getElementById('lang');
  const toastEl = document.getElementById('toast');

  let state = load();
  let screen = { name: 'home' };   // home | step | edit
  let timerHandle = null;

  function demoRoutine(lang) {
    const demo = {
      en: [['Wake up and wash', '07:00', ['Get out of bed', 'Brush teeth', 'Wash face']],
           ['Breakfast', '07:30', ['Sit at the table', 'Eat idli or toast', 'Drink water']],
           ['Get dressed', '08:15', ['Take out clothes', 'Put on shirt', 'Put on trousers']],
           ['Leave for school', '08:45', ['Pick up the bag', 'Lock the door']]],
      hi: [['उठना और मुँह धोना', '07:00', ['बिस्तर से उठें', 'दाँत साफ़ करें', 'चेहरा धोएँ']],
           ['नाश्ता', '07:30', ['मेज़ पर बैठें', 'इडली या टोस्ट खाएँ', 'पानी पिएँ']],
           ['कपड़े पहनना', '08:15', ['कपड़े निकालें', 'कमीज़ पहनें', 'पैंट पहनें']],
           ['स्कूल के लिए निकलना', '08:45', ['बैग उठाएँ', 'दरवाज़ा बंद करें']]],
      ta: [['எழுந்து முகம் கழுவு', '07:00', ['படுக்கையில் இருந்து எழு', 'பல் துலக்கு', 'முகம் கழுவு']],
           ['காலை உணவு', '07:30', ['மேசையில் உட்கார்', 'இட்லி அல்லது டோஸ்ட் சாப்பிடு', 'தண்ணீர் குடி']],
           ['உடை அணிதல்', '08:15', ['உடைகளை எடு', 'சட்டை அணி', 'பேன்ட் அணி']],
           ['பள்ளிக்குக் கிளம்பு', '08:45', ['பையை எடு', 'கதவைப் பூட்டு']]],
      te: [['లేచి ముఖం కడుక్కో', '07:00', ['మంచం దిగు', 'పళ్ళు తోముకో', 'ముఖం కడుక్కో']],
           ['అల్పాహారం', '07:30', ['టేబుల్ దగ్గర కూర్చో', 'ఇడ్లీ లేదా టోస్ట్ తిను', 'నీళ్ళు తాగు']],
           ['బట్టలు వేసుకోవడం', '08:15', ['బట్టలు తీసుకో', 'చొక్కా వేసుకో', 'ప్యాంటు వేసుకో']],
           ['బడికి బయలుదేరు', '08:45', ['బ్యాగు తీసుకో', 'తలుపు వేసుకో']]],
      bn: [['ঘুম থেকে উঠে মুখ ধোয়া', '07:00', ['বিছানা থেকে ওঠো', 'দাঁত মাজো', 'মুখ ধোও']],
           ['প্রাতঃরাশ', '07:30', ['টেবিলে বসো', 'ইডলি বা টোস্ট খাও', 'জল খাও']],
           ['জামাকাপড় পরা', '08:15', ['জামাকাপড় বের করো', 'শার্ট পরো', 'প্যান্ট পরো']],
           ['স্কুলে যাওয়া', '08:45', ['ব্যাগ নাও', 'দরজা বন্ধ করো']]],
      mr: [['उठून तोंड धुणे', '07:00', ['अंथरुणातून उठा', 'दात घासा', 'चेहरा धुवा']],
           ['नाश्ता', '07:30', ['टेबलावर बसा', 'इडली किंवा टोस्ट खा', 'पाणी प्या']],
           ['कपडे घालणे', '08:15', ['कपडे काढा', 'शर्ट घाला', 'पँट घाला']],
           ['शाळेसाठी निघणे', '08:45', ['दप्तर उचला', 'दार बंद करा']]]
    };
    const rows = demo[lang] || demo.en;
    return {
      name: I.t(lang, 'demoName'),
      blocks: rows.map(function (r) {
        return M.makeBlock({ title: r[0], start: r[1], steps: r[2].map(function (s) { return { text: s }; }) });
      })
    };
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.routine && Array.isArray(parsed.routine.blocks)) return parsed;
      }
    } catch (e) { /* corrupt storage: fall back to demo */ }
    return { lang: detectLang(), routine: demoRoutine(detectLang()) };
  }

  function detectLang() {
    const nav = (navigator.language || 'en').slice(0, 2);
    return I.LANGS[nav] ? nav : 'en';
  }

  function save() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(state));
    } catch (e) {
      toast('Storage is full. Remove a photo.');
    }
  }

  function T(key) { return I.t(state.lang, key); }

  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toast._h);
    toast._h = setTimeout(function () { toastEl.hidden = true; }, 3000);
  }

  function el(tag, attrs, children) {
    const node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (attrs[k] === null || attrs[k] === undefined) return;
        if (k === 'class') node.className = attrs[k];
        else if (k === 'on') Object.keys(attrs.on).forEach(function (ev) { node.addEventListener(ev, attrs.on[ev]); });
        else if (k === 'text') node.textContent = attrs[k];
        else node.setAttribute(k, attrs[k]);
      });
    }
    (children || []).forEach(function (c) { if (c) node.appendChild(c); });
    return node;
  }

  function picture(block, size) {
    if (block.image) {
      return el('img', { class: 'pic ' + (size || ''), src: block.image, alt: '' });
    }
    return el('div', { class: 'pic placeholder ' + (size || ''), 'aria-hidden': 'true', text: (block.title || '?').charAt(0) });
  }

  function speak(text) {
    if (!('speechSynthesis' in window)) { toast('Voice is not available on this device.'); return; }
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = I.get(state.lang).speech;
    u.rate = 0.9;
    window.speechSynthesis.speak(u);
  }

  function setScreen(s) { screen = s; render(); }

  function commit(routine) {
    state.routine = routine;
    save();
    render();
  }

  function nowMinutes() {
    const d = new Date();
    return d.getHours() * 60 + d.getMinutes();
  }

  // ---------- Home: now / next / later ----------
  function homeView() {
    const split = M.nowNextLater(state.routine.blocks, nowMinutes());
    const wrap = el('section', { class: 'home', 'aria-label': T('appTitle') });

    const changed = state.routine.blocks.filter(function (b) { return b.changed; });
    if (changed.length) {
      wrap.appendChild(el('div', { class: 'changed-banner', role: 'alert' }, [
        el('strong', { text: T('changed') + ': ' }),
        el('span', { text: T('changedNote') }),
        el('ul', null, changed.map(function (b) {
          return el('li', { class: 'changed-item' }, [
            b.changed.image ? el('img', { class: 'pic small', src: b.changed.image, alt: '' }) : null,
            el('span', { text: b.title + ' — ' + b.changed.note })
          ]);
        }))
      ]));
    }

    wrap.appendChild(card(T('now'), split.now, 'now'));
    wrap.appendChild(card(T('next'), split.next, 'next'));

    const laterWrap = el('div', { class: 'later' }, [el('h2', { text: T('later') })]);
    if (!split.later.length) laterWrap.appendChild(el('p', { class: 'muted', text: T('none') }));
    split.later.forEach(function (b) { laterWrap.appendChild(miniCard(b)); });
    wrap.appendChild(laterWrap);

    if (!split.now) wrap.appendChild(el('p', { class: 'muted', text: T('nothingNow') }));
    return wrap;
  }

  function card(label, block, kind) {
    const box = el('div', { class: 'slot slot-' + kind }, [el('h2', { text: label })]);
    if (!block) {
      box.appendChild(el('p', { class: 'muted', text: T('none') }));
      return box;
    }
    const p = M.stepProgress(block);
    const btn = el('button', {
      type: 'button', class: 'big-card', 'aria-label': block.title + ' ' + block.start,
      on: { click: function () { setScreen({ name: 'step', id: block.id }); } }
    }, [
      picture(block, 'large'),
      el('span', { class: 'card-title', text: block.title }),
      el('span', { class: 'card-time', text: block.start }),
      block.steps.length ? el('span', { class: 'card-progress', text: p.done + ' / ' + p.total + ' ' + T('stepsDone') }) : null
    ]);
    box.appendChild(btn);
    box.appendChild(el('button', {
      type: 'button', class: 'btn speak', 'aria-label': T('speak') + ': ' + block.title,
      on: { click: function () { speak(block.title + '. ' + block.steps.map(function (s) { return s.text; }).join('. ')); } }
    }, [el('span', { text: T('speak') })]));
    return box;
  }

  function miniCard(block) {
    return el('button', {
      type: 'button', class: 'mini-card',
      on: { click: function () { setScreen({ name: 'step', id: block.id }); } }
    }, [picture(block, 'small'), el('span', { text: block.start + '  ' + block.title })]);
  }

  // ---------- Step card ----------
  function stepView(id) {
    const block = state.routine.blocks.find(function (b) { return b.id === id; });
    if (!block) { setScreen({ name: 'home' }); return el('div'); }
    const wrap = el('section', { class: 'step-view' });
    wrap.appendChild(el('button', { type: 'button', class: 'btn', text: '← ' + T('back'), on: { click: function () { setScreen({ name: 'home' }); } } }));
    wrap.appendChild(el('div', { class: 'step-head' }, [picture(block, 'large'), el('h2', { text: block.title + '  ' + block.start })]));

    if (block.changed) {
      wrap.appendChild(el('div', { class: 'changed-banner', role: 'alert' }, [
        el('strong', { text: T('changed') + ': ' }), el('span', { text: block.changed.note })
      ]));
    }

    const list = el('ol', { class: 'steps' });
    block.steps.forEach(function (s) {
      list.appendChild(el('li', null, [el('label', { class: 'step' + (s.done ? ' done' : '') }, [
        el('input', {
          type: 'checkbox', checked: s.done ? 'checked' : null,
          on: { change: function () { commit(replaceBlockIn(M.toggleStep(block, s.id))); } }
        }),
        el('span', { text: s.text })
      ])]));
    });
    wrap.appendChild(list);

    const prog = M.stepProgress(block);
    if (prog.complete) wrap.appendChild(el('p', { class: 'success', role: 'status', text: T('allDone') }));

    if (block.minutes) wrap.appendChild(timerBox(block));

    wrap.appendChild(el('button', { type: 'button', class: 'btn speak', on: { click: function () { speak(block.steps.map(function (s) { return s.text; }).join('. ')); } } }, [el('span', { text: T('speak') })]));

    wrap.appendChild(changeBox(block));
    return wrap;
  }

  function timerBox(block) {
    const out = el('p', { class: 'timer', 'aria-live': 'off', text: block.minutes + ' ' + T('minutes') });
    const start = el('button', {
      type: 'button', class: 'btn', text: T('startTimer'),
      on: { click: function () {
        clearInterval(timerHandle);
        const startedAt = Date.now();
        timerHandle = setInterval(function () {
          const left = M.timerRemaining(block.minutes * 60, startedAt, Date.now());
          if (left <= 0) {
            clearInterval(timerHandle);
            out.textContent = T('timeUp');
            speak(T('timeUp'));
          } else {
            out.textContent = Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0');
          }
        }, 1000);
      } }
    });
    return el('div', { class: 'timer-box' }, [out, start]);
  }

  function changeBox(block) {
    if (block.changed) {
      return el('button', { type: 'button', class: 'btn', text: T('clearChanged'),
        on: { click: function () { commit(replaceBlockIn(M.clearChanged(block))); } } });
    }
    const note = el('input', { type: 'text', id: 'change-note', maxlength: '80', 'aria-label': T('changeNote') });
    const photo = el('input', { type: 'file', accept: 'image/*', id: 'change-photo', 'aria-label': T('addPhoto') });
    let img = null;
    photo.addEventListener('change', function () {
      readPhoto(photo.files[0], function (data) { img = data; });
    });
    return el('details', { class: 'change' }, [
      el('summary', { text: T('markChanged') }),
      el('label', null, [el('span', { text: T('changeNote') }), note]),
      el('label', null, [el('span', { text: T('addPhoto') }), photo]),
      el('button', { type: 'button', class: 'btn', text: T('markChanged'), on: { click: function () {
        if (!note.value.trim()) { toast(T('changeNote')); return; }
        commit(replaceBlockIn(M.markChanged(block, note.value, img)));
      } } })
    ]);
  }

  function replaceBlockIn(updated) {
    return M.replaceBlock(state.routine, updated);
  }

  // Downscale a photo so it stays small enough to keep on the device.
  function readPhoto(file, done) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function () {
      const img = new Image();
      img.onload = function () {
        const scale = Math.min(1, MAX_PHOTO_PX / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * scale);
        c.height = Math.round(img.height * scale);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        const data = c.toDataURL('image/jpeg', 0.8);
        if (data.length > MAX_PHOTO_CHARS) { toast(T('tooBig')); return; }
        done(data);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  // ---------- Caregiver editor ----------
  function editView() {
    const wrap = el('section', { class: 'editor' });
    wrap.appendChild(el('button', { type: 'button', class: 'btn', text: '← ' + T('done'), on: { click: function () { setScreen({ name: 'home' }); } } }));

    const nameInput = el('input', { type: 'text', value: state.routine.name, maxlength: '60', 'aria-label': T('routineName') });
    nameInput.addEventListener('change', function () { commit(Object.assign({}, state.routine, { name: nameInput.value.trim() || state.routine.name })); });
    wrap.appendChild(el('label', null, [el('span', { text: T('routineName') }), nameInput]));

    state.routine.blocks.forEach(function (b) { wrap.appendChild(blockEditor(b)); });

    wrap.appendChild(addBlockForm());
    return wrap;
  }

  function blockEditor(block) {
    const title = el('input', { type: 'text', value: block.title, maxlength: '60', 'aria-label': T('blockTitle') });
    const start = el('input', { type: 'text', value: block.start, maxlength: '5', 'aria-label': T('blockTime'), placeholder: 'HH:MM' });
    const minutes = el('input', { type: 'number', min: '1', max: '240', value: block.minutes || '', 'aria-label': T('timer') + ' (' + T('minutes') + ')' });
    const save = function () {
      const updated = M.makeBlock({ id: block.id, title: title.value, start: start.value, image: block.image,
        minutes: minutes.value || null, steps: block.steps, changed: block.changed });
      const err = M.validateBlock(updated);
      if (err.indexOf('title') >= 0) { toast(T('needTitle')); return; }
      if (err.indexOf('start') >= 0) { toast(T('invalidTime')); return; }
      commit(M.replaceBlock(state.routine, updated));
    };
    [title, start, minutes].forEach(function (i) { i.addEventListener('change', save); });

    const photo = el('input', { type: 'file', accept: 'image/*', 'aria-label': T('addPhoto') });
    photo.addEventListener('change', function () {
      readPhoto(photo.files[0], function (data) {
        commit(M.replaceBlock(state.routine, Object.assign({}, block, { image: data })));
      });
    });

    const stepInputs = block.steps.map(function (s, i) {
      const txt = el('input', { type: 'text', value: s.text, maxlength: '120', 'aria-label': T('stepText') + ' ' + (i + 1) });
      txt.addEventListener('change', function () {
        const steps = block.steps.map(function (x) { return x.id === s.id ? Object.assign({}, x, { text: txt.value.trim() }) : x; });
        commit(M.replaceBlock(state.routine, Object.assign({}, block, { steps: steps })));
      });
      return el('li', null, [txt, el('button', { type: 'button', class: 'btn small-btn', text: T('remove'),
        on: { click: function () {
          commit(M.replaceBlock(state.routine, Object.assign({}, block, { steps: block.steps.filter(function (x) { return x.id !== s.id; }) })));
        } } })]);
    });

    const newStep = el('input', { type: 'text', maxlength: '120', 'aria-label': T('addStep') });
    const addStep = el('button', { type: 'button', class: 'btn', text: T('addStep'), on: { click: function () {
      if (!newStep.value.trim()) return;
      const fresh = { id: 's-' + Math.random().toString(36).slice(2, 9), text: newStep.value.trim(), done: false };
      commit(M.replaceBlock(state.routine, Object.assign({}, block, { steps: block.steps.concat([fresh]) })));
    } } });

    return el('fieldset', { class: 'block-edit' }, [
      el('legend', { text: block.title || '—' }),
      picture(block, 'small'),
      el('label', null, [el('span', { text: T('picture') }), photo]),
      el('label', null, [el('span', { text: T('blockTitle') }), title]),
      el('label', null, [el('span', { text: T('blockTime') }), start]),
      el('label', null, [el('span', { text: T('timer') }), minutes]),
      el('ol', { class: 'edit-steps' }, stepInputs),
      el('label', null, [el('span', { text: T('stepText') }), newStep]),
      addStep,
      el('button', { type: 'button', class: 'btn danger', text: T('removeBlock'), on: { click: function () {
        commit(M.removeBlock(state.routine, block.id));
      } } })
    ]);
  }

  function addBlockForm() {
    const title = el('input', { type: 'text', maxlength: '60', 'aria-label': T('blockTitle') });
    const start = el('input', { type: 'text', maxlength: '5', placeholder: 'HH:MM', 'aria-label': T('blockTime') });
    return el('fieldset', { class: 'block-edit' }, [
      el('legend', { text: T('addBlock') }),
      el('label', null, [el('span', { text: T('blockTitle') }), title]),
      el('label', null, [el('span', { text: T('blockTime') }), start]),
      el('button', { type: 'button', class: 'btn', text: T('addBlock'), on: { click: function () {
        const b = M.makeBlock({ title: title.value, start: start.value });
        const err = M.validateBlock(b);
        if (err.indexOf('title') >= 0) { toast(T('needTitle')); return; }
        if (err.indexOf('start') >= 0) { toast(T('invalidTime')); return; }
        commit(M.addBlock(state.routine, b));
      } } })
    ]);
  }

  // ---------- Print view ----------
  function printSheet() {
    const sheet = el('section', { class: 'print-sheet', 'aria-hidden': 'true' }, [
      el('h1', { text: state.routine.name })
    ]);
    const table = el('table', null, [el('tbody', null, M.sortBlocks(state.routine.blocks).map(function (b) {
      return el('tr', null, [
        el('td', { text: b.start }),
        el('td', { text: b.title }),
        el('td', { text: b.steps.map(function (s) { return s.text; }).join(' · ') })
      ]);
    }))]);
    sheet.appendChild(table);
    document.body.appendChild(sheet);
    window.print();
    setTimeout(function () { sheet.remove(); }, 500);
  }

  // ---------- Wiring ----------
  function render() {
    document.documentElement.lang = state.lang;
    document.getElementById('app-title').textContent = T('appTitle');
    document.getElementById('lang-label').textContent = T('language');
    document.getElementById('btn-edit').textContent = T('edit');
    document.getElementById('btn-print').textContent = T('print');
    document.title = T('appTitle');
    view.replaceChildren(
      screen.name === 'step' ? stepView(screen.id)
        : screen.name === 'edit' ? editView()
        : homeView()
    );
  }

  function fillLanguages() {
    langSelect.replaceChildren.apply(langSelect, Object.keys(I.LANGS).map(function (code) {
      const o = document.createElement('option');
      o.value = code;
      o.textContent = I.LANGS[code].name;
      if (code === state.lang) o.selected = true;
      return o;
    }));
  }

  langSelect.addEventListener('change', function () {
    state.lang = langSelect.value;
    save();
    render();
  });
  document.getElementById('btn-edit').addEventListener('click', function () {
    setScreen({ name: screen.name === 'edit' ? 'home' : 'edit' });
  });
  document.getElementById('btn-print').addEventListener('click', printSheet);

  // Re-check "now" every minute so the schedule moves on by itself.
  setInterval(function () { if (screen.name === 'home') render(); }, 60000);

  fillLanguages();
  render();

  // Expose tiny hooks for tests and debugging only.
  window.PictureRoutine = { state: function () { return state; } };
})();
