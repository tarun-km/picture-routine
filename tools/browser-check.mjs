// Drives the real app in headless Chrome: user flows, offline, layout, and the README screenshots.
// Run: npm run check:browser [part]      Parts run up to six at a time, each with its own browser and data.
// CHROME=path if Chrome is not found. AXE=path/to/axe.min.js adds the axe rules.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { cpus, tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { serve } from './serve.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
// Layout parts are language-textsize, for example hi-3.
const PARTS = ['flows', 'shots', ...['en', 'hi', 'ta', 'te', 'bn', 'mr'].flatMap((l) => [`${l}-1`, `${l}-3`])];
const part = process.argv[2];
if (!PARTS.includes(part)) {
  const queue = [...PARTS];
  let failed = false;
  const worker = async () => {
    for (let name = queue.shift(); name; name = queue.shift()) {
      const code = await new Promise((done) => {
        spawn(process.execPath, [...process.execArgv, fileURLToPath(import.meta.url), name], { stdio: ['ignore', 'inherit', 'inherit'] }).on('exit', done);
      });
      if (code) failed = true;
    }
  };
  await Promise.all(Array.from({ length: Math.max(2, Math.min(6, Math.floor(cpus().length / 2))) }, worker));
  process.exit(failed ? 1 : 0);
}
const chrome = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/usr/bin/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find((p) => p && existsSync(p));
if (!chrome) throw new Error('Chrome not found. Set CHROME.');
const axe = process.env.AXE && readFileSync(process.env.AXE, 'utf8');
const server = await serve(0);
const base = `http://127.0.0.1:${server.address().port}/`;
const profile = mkdtempSync(join(tmpdir(), 'pr-'));
const proc = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--lang=en-IN',
  '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required', '--mute-audio', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const portFile = join(profile, 'DevToolsActivePort');
for (let i = 0; i < 100 && !existsSync(portFile); i++) await sleep(100);
await sleep(300);
const port = readFileSync(portFile, 'utf8').split('\n')[0];
const page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((x) => x.type === 'page');
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r) => { ws.onopen = r; });
let seq = 0;
const waiting = new Map();
const problems = [];
ws.onmessage = (m) => {
  const d = JSON.parse(m.data);
  if (d.id) { const w = waiting.get(d.id); waiting.delete(d.id); if (d.error) w.reject(new Error(d.error.message)); else w.resolve(d.result); }
  if (d.method === 'Runtime.exceptionThrown') problems.push(d.params.exceptionDetails.exception?.description ?? d.params.exceptionDetails.text);
  if (d.method === 'Log.entryAdded' && d.params.entry.level === 'error') problems.push(`${d.params.entry.text} ${d.params.entry.url ?? ''}`);
};
const cdp = (method, params = {}) => new Promise((resolve, reject) => { const id = ++seq; waiting.set(id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params })); });
const js = async (expression) => {
  const r = await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true });
  if (r.exceptionDetails) throw new Error(`${r.exceptionDetails.exception?.description} in ${expression.slice(0, 120)}`);
  return r.result.value;
};
const size = (width, height = 844) => cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 700 });
const go = async (hash) => { await js(`location.hash=${JSON.stringify(hash)}`); await sleep(90); };
const ready = async () => {
  for (let i = 0; i < 150; i++) { if (await js('!!document.querySelector("main h1")').catch(() => false)) return sleep(150); await sleep(100); }
  throw new Error('the app did not start');
};
const open = async (at, hash = '', from = base) => { await cdp('Page.navigate', { url: 'about:blank' }); await cdp('Page.navigate', { url: `${from}?at=${at}${hash}` }); await ready(); };
const text = (sel = 'main') => js(`document.querySelector(${JSON.stringify(sel)}).innerText`);
const click = async (sel) => { await js(`{const e=document.querySelector(${JSON.stringify(sel)}); if(!e) throw new Error('missing '+${JSON.stringify(sel)}); e.click()}`); await sleep(120); };
const type = async (sel, value) => { await js(`{const e=document.querySelector(${JSON.stringify(sel)}); e.focus(); e.value=${JSON.stringify(value)}; e.dispatchEvent(new Event('input',{bubbles:true}))}`); await sleep(350); };
const act = (name) => click(`main [data-act="${name}"]`);
const count = (sel) => js(`document.querySelectorAll(${JSON.stringify(sel)}).length`);
const step = async (name, fn) => { await fn(); console.log(`ok  [${part}] ${name}`); };

try {
  for (const d of ['Page', 'Runtime', 'Log', 'Network']) await cdp(`${d}.enable`);
  await size(390);
  await open('16:05');

  if (part === 'flows') {
  await step('first run: example day, tea is now, walk has changed', async () => {
    assert.match(await text('.hero'), /Now\s+Make tea\s+35 minutes left/);
    assert.match(await text('.alert'), /Walk in the park[\s\S]*Instead: Play a game at home[\s\S]*It is raining/);
    assert.match(await text('.nextcard'), /Play a game at home/);
    await act('seen');
    assert.equal(await count('.alert'), 0);
  });

  await step('one step at a time: done, back, timer, finish', async () => {
    await click('.hero a.main');
    assert.match(await text(), /Step 1 of 5[\s\S]*Take out a cup/);
    assert.equal(await js('document.activeElement.id'), '');
    await act('done');
    assert.equal(await js('document.activeElement.id'), 'step');
    await act('done');
    await act('prev');
    assert.match(await text('#step'), /Ask someone to help/);
    await act('done');
    await act('done');
    assert.match(await text('#step'), /Wait for it to cool/);
    await act('timer');
    await sleep(2300);
    assert.match(await text('#left'), /^4:5\d$/);
    await open('16:05', '#/do/demo_tea');
    assert.match(await text('#step'), /Wait for it to cool/, 'ticks and place survive closing the app');
    assert.match(await text('#left'), /^4:5\d$/, 'timer survives closing the app');
    await act('done');
    await act('done');
    assert.match(await text(), /Finished[\s\S]*Next[\s\S]*Play a game/);
    await go('#/');
    assert.match(await text('.hero'), /Free time/);
    assert.equal(await count('.tick'), 1);
  });

  await step('five-minute warning, and nothing stuck at night', async () => {
    await open('16:56');
    assert.match(await text('.soon'), /In 4 minutes: Play a game/);
    await open('23:30');
    assert.match(await text('.hero'), /Nothing more today/);
  });

  await step('time over: the timer says so once', async () => {
    await open('16:05', '#/do/demo_wash');
    await click('[data-tick=demo_wash_0]');
    await click('[data-tick=demo_wash_1]');
    assert.match(await text('#step'), /Brush your teeth/);
    await js('window.realNow=Date.now; 0');
    await act('timer');
    await js('Date.now=()=>window.realNow()+121000; 0');
    await sleep(1200);
    assert.equal(await text('#left'), '0:00');
    assert.equal(await js('document.querySelector("#live").textContent'), 'Time is over');
  });

  await step('caregiver: late day, then a change for tomorrow', async () => {
    await open('16:45');
    await go('#/setup');
    await go('#/plan');
    await click('[data-by="30"]');
    await go('#/');
    assert.match(await text('.alert'), /New time[\s\S]*5:30|5:30/);
    assert.match(await text('.nextcard'), /Play a game at home[\s\S]*5:30/);
    await go('#/change/demo_out');
    await click('[name=day][value="1"]');
    await click('[name=type][value=replaced]');
    await act('change-save');
    assert.equal(await js('document.activeElement.id'), 'c-title', 'name is required');
    await type('#c-title', 'Visit <b>Ajji</b>');
    await click('[name=c-pic][value=people]');
    await click('[name=reason][value=closed]');
    await act('change-save');
    await go('#/');
    assert.match(await text('a[href="#/tomorrow"]'), /changed/);
    await go('#/tomorrow');
    assert.match(await text('.alert'), /Day centre[\s\S]*Instead: Visit <b>Ajji<\/b>[\s\S]*The place is closed/);
    await go('#/change/demo_out');
    await click('[name=day][value="1"]');
    assert.equal(await js('document.querySelector("#c-title").value'), 'Visit <b>Ajji</b>');
    await act('change-del');
    await go('#/tomorrow');
    assert.equal(await count('.alert'), 0);
  });

  await step('caregiver: new activity with photo, voice, steps and days', async () => {
    await go('#/add');
    await click('.choice:last-child');
    await act('edit-done');
    assert.match(await text('#toast'), /Write a name/);
    const id = (await js('location.hash')).split('/')[2];
    await type(`#f-title-${id}`, 'Water the plants');
    await type(`#f-time-${id}`, '18:30');
    await act('step-add');
    assert.match(await js('document.activeElement.id'), /^f-title-/);
    await type('ol [data-in=title]', 'Fill the can');
    await click('[data-day-of][value="0"]');
    await js(`(async()=>{const c=document.createElement('canvas');c.width=2000;c.height=1000;c.getContext('2d').fillRect(0,0,900,900);const b=await new Promise(r=>c.toBlob(r));const d=new DataTransfer();d.items.add(new File([b],'x.png',{type:'image/png'}));const i=document.querySelector('#pick-photo');i.click=()=>{};document.querySelector('[data-act=photo]').dispatchEvent(new MouseEvent('click',{bubbles:true}));i.files=d.files;i.dispatchEvent(new Event('change'));})()`);
    await sleep(600);
    assert.equal(await js('document.querySelector(".tile img").naturalWidth'), 640);
    await act('rec');
    await sleep(900);
    await act('rec-stop');
    await sleep(500);
    assert.equal(await count('[data-act=play]'), 1);
    await act('edit-done');
    assert.match(await text(), /Water the plants[\s\S]*6:30 pm[\s\S]*Mon, Tue/);
    await open('16:45', `#/edit/${id}`);
    assert.equal(await count('.tile img'), 1, 'photo survives closing the app');
    assert.equal(await count('[data-act=play]'), 1, 'voice survives closing the app');
    assert.equal(await js(`document.querySelector('ol [data-in=title]').value`), 'Fill the can');
  });

  await step('send a plan, clear, and open it again; a wrong file is refused', async () => {
    const pick = (body) => js(`{const d=new DataTransfer();d.items.add(new File([${body}],'p.txt'));const i=document.querySelector('#pick-plan');i.files=d.files;i.dispatchEvent(new Event('change'))}`);
    await go('#/plan');
    await js(`navigator.canShare=()=>true;navigator.share=async({files})=>{window.sent=await files[0].text();window.sentName=files[0].name};0`);
    await act('send');
    await sleep(200);
    assert.equal(await js('window.sentName'), 'picture-routine-plan.txt');
    for (let i = 0; i < 12; i++) {
      await js(`location.hash=document.querySelector('.planrow a').getAttribute('href')`); await sleep(80);
      await act('block-del'); await click('#ask-yes');
    }
    assert.match(await text(), /Nothing planned/);
    await pick(`'{"hello":1}'`);
    await sleep(200);
    assert.match(await text('#toast'), /not a Picture Routine plan/);
    await pick('window.sent');
    await sleep(300);
    await click('#ask-yes');
    await sleep(300);
    assert.equal(await count('.planrow'), 12);
    assert.equal(await count('.planrow img'), 1);
  });

  await step('no voice for a language: the app says so', async () => {
    await js('speechSynthesis.getVoices=()=>[{lang:"ta-IN",localService:false}];0');
    await go('#/settings');
    await click('[name=lang][value=ta]');
    assert.match(await text('#voice-state'), /குரல் இல்லை/, 'an online-only voice does not count');
    assert.equal(await js('document.documentElement.lang'), 'ta');
    await click('[name=lang][value=en]');
  });

  await step('opening index.html as a file works too', async () => {
    await open('16:05', '', new URL('../index.html', import.meta.url).href);
    assert.match(await text('.hero'), /Make tea/);
    await open('16:45');
  });

  await step('works with no network', async () => {
    await js('navigator.serviceWorker.ready.then(()=>1)');
    await cdp('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
    server.closeAllConnections(); await new Promise((r) => server.close(r));
    problems.length = 0;
    await open('18:45');
    assert.match(await text('.hero'), /Water the plants|Play a game|Music/);
    problems.length = 0; // refused refreshes are expected here
    await cdp('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
    await new Promise((r) => server.listen(Number(new URL(base).port), '127.0.0.1', r));
  });

  }

  const SCREENS = ['#/', '#/do/demo_tea', '#/tomorrow', '#/setup', '#/plan', '#/add', '#/edit/demo_tea', '#/change/demo_walk', '#/settings', '#/print'];
  const MAINS = 'main a, main button, .opt, .days label, .pics label, .field input, summary, label.row-item';
  const [lang, s] = part.split('-');
  if (s) for (const width of [320, 1200]) {
    await step(`layout ${lang}, text size ${s}, ${width}px`, async () => {
      await size(width);
      await go('#/settings');
      await click(`[name=lang][value=${lang}]`);
      await click(`[name=size][value="${s}"]`);
      const bad = [];
      const add = (h, what, list) => { if (list.length) bad.push(`${h} ${what}: ${list.slice(0, 4).join('\n    ')}`); };
      for (const h of SCREENS) {
        await go(h);
        await js('document.querySelectorAll("details").forEach(d=>d.open=true)');
        add(h, 'too wide', await js('document.documentElement.scrollWidth > innerWidth ? ["yes"] : []'));
        add(h, 'small targets', await js(`[...document.querySelectorAll('${MAINS}')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&(r.height<47.5||r.width<47.5)}).map(e=>e.outerHTML.slice(0,90))`));
        add(h, 'cut-off text', await js(`[...document.querySelectorAll('main *')].filter(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+1&&!e.matches('.sr,.sr *,.ring,input')).map(e=>e.scrollWidth-e.clientWidth+'px '+e.outerHTML.slice(0,90))`));
        add(h, 'broken text', (await text()).match(/undefined|null|NaN|\{[nmtx]\}|\b[rs]_[a-z]+/g) ?? []);
        if (axe) {
          await js(`if(!window.axe){${axe}};0`);
          add(h, 'axe', await js(`axe.run({runOnly:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa','best-practice']}).then(r=>r.violations.map(v=>v.id+': '+v.nodes.slice(0,2).map(n=>n.target+' '+(n.any[0]?.message??'')).join(' | ')))`));
        }
      }
      assert.ok(!bad.length, bad.join('\n  '));
    });
  }

  if (part === 'shots') await step('screenshots', async () => {
    await cdp('Emulation.setScrollbarsHidden', { hidden: true });
    const set = async (lang, s = 1) => { await go('#/settings'); await click(`[name=lang][value=${lang}]`); await click(`[name=size][value="${s}"]`); };
    const shot = async (name, hash, width = 390, height = 844) => {
      await size(width, height);
      await go(hash);
      await js('document.querySelector("#toast").hidden=true; scrollTo(0,0)');
      await sleep(150);
      const { data } = await cdp('Page.captureScreenshot', { format: 'png' });
      writeFileSync(join(root, 'docs/screenshots', `${name}.png`), Buffer.from(data, 'base64'));
    };
    await set('en');
    await shot('change', '#/');
    await act('seen');
    await shot('today', '#/');
    await shot('today-wide', '#/', 1200, 860);
    await go('#/do/demo_tea');
    for (let i = 0; i < 3; i++) await act('done');
    await act('timer');
    await sleep(2300);
    await size(390);
    await sleep(150);
    await cdp('Page.captureScreenshot', { format: 'png' }).then(({ data }) => writeFileSync(join(root, 'docs/screenshots/step.png'), Buffer.from(data, 'base64')));
    await shot('plan', '#/plan', 1200, 900);
    await shot('edit', '#/edit/demo_tea');
    await shot('add', '#/add');
    await go('#/change/demo_music');
    await shot('change-form', '#/change/demo_music');
    await shot('settings', '#/settings');
    await shot('print', '#/print', 800, 900);
    const pdf = Buffer.from((await cdp('Page.printToPDF', { paperWidth: 8.27, paperHeight: 11.69 })).data, 'base64');
    assert.ok(pdf.length > 10000);
    if (process.env.PDF) writeFileSync(process.env.PDF, pdf);
    await set('ta');
    await shot('today-tamil', '#/');
    await set('hi', 3);
    await shot('today-hindi-largest', '#/');
  });
  assert.deepEqual(problems, [], 'browser errors');
  console.log(`Passed: ${part}`);
} catch (e) {
  console.error(`FAILED [${part}]`, e.message, e.actual ?? '', problems);
  process.exitCode = 1;
} finally {
  try { await cdp('Browser.close'); } catch { proc.kill(); }
  server.closeAllConnections();
  server.close();
  await sleep(800);
  try { rmSync(profile, { recursive: true, force: true }); } catch { /* Chrome may still hold it */ }
  process.exit();
}
