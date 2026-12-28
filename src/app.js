// Screens and actions. All words come from strings.js; all day logic from model.js.
(function () {
  'use strict';
  const { svg, CHOICES } = Pictures;
  const main = document.getElementById('main');
  const $ = (sel, from) => (from || document).querySelector(sel);

  // For demos and tests, ?at=16:05 pretends that is the time now.
  const at = Model.parseTime(new URLSearchParams(location.search).get('at'));
  const offset = at === null ? 0 : (at - Model.minutesOf(new Date())) * 60000;
  const now = () => new Date(Date.now() + offset);

  let state;
  const ui = { at: null, atFor: null, change: null, recording: null, warned: null, timeUp: false };

  // ----- small helpers -----
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const t = (key, vars) => Strings.t(state.lang, key, vars);
  const T = (key, vars) => esc(t(key, vars));
  const name = (x) => x.title || (x.key ? t(x.key) : t('own'));
  const locale = () => `${state.lang}-IN-u-nu-latn`;
  const clock = (hhmm) => {
    const m = Model.parseTime(hhmm);
    return new Intl.DateTimeFormat(locale(), { hour: 'numeric', minute: '2-digit', hour12: true }).format(new Date(2026, 0, 4, Math.floor(m / 60), m % 60));
  };
  const longDate = (d) => new Intl.DateTimeFormat(locale(), { weekday: 'long', day: 'numeric', month: 'long' }).format(d);
  const dayName = (i, style = 'short') => new Intl.DateTimeFormat(locale(), { weekday: style }).format(new Date(2026, 0, 4 + i));
  const listOn = (date) => Model.dayList(state.plan, state.changes, date);
  const doneOn = (date) => state.done[Model.dateKey(date)] || {};
  const tile = (x, cls = '') => `<span class="tile ${cls}">${x.photo ? `<img src="${esc(x.photo)}" alt="">` : svg(x.pic)}</span>`;
  const btn = (act, icon, key, cls = '', data = '', vars) => `<button type="button" class="btn ${cls}" data-act="${act}" ${data}>${icon ? svg(icon) : ''}<span>${T(key, vars)}</span></button>`;
  const iconBtn = (act, icon, label, data = '') => `<button type="button" class="round" data-act="${act}" ${data} aria-label="${esc(label)}">${svg(icon)}</button>`;
  const link = (href, icon, key, cls = '') => `<a class="btn ${cls}" href="${href}">${svg(icon)}<span>${T(key)}</span></a>`;
  const head = (title, back) => `<header class="top"><a class="round" href="${back}" aria-label="${T('back')}">${svg('back')}</a><h1 tabindex="-1">${title}</h1></header>`;
  const ring = (part) => `<svg class="ring" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="55"/><circle class="part" cx="60" cy="60" r="55" pathLength="100" stroke-dasharray="${Math.max(0, Math.min(100, part * 100))} 100"/></svg>`;

  function toast(text) {
    const el = $('#toast');
    el.textContent = text;
    el.hidden = false;
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => { el.hidden = true; }, 5000);
  }
  function ask(text, yesKey) {
    const box = $('#ask');
    $('#ask-text').textContent = text;
    $('#ask-no').textContent = t('cancel');
    $('#ask-yes').textContent = t(yesKey);
    box.showModal();
    return new Promise((resolve) => {
      const end = (v) => { box.close(); resolve(v); };
      $('#ask-no').onclick = () => end(false);
      $('#ask-yes').onclick = () => end(true);
      box.oncancel = () => resolve(false);
    });
  }
  let saving = Promise.resolve();
  function save() {
    const copy = structuredClone(state);
    saving = saving.then(() => Device.save(copy)).catch(() => toast(t('noSave')));
    return saving;
  }
  async function say(parts) {
    if (!(await Device.say(parts, state.lang))) toast(t('noVoice'));
  }
  const part = (x) => ({ text: name(x), sound: x.sound });

  // ----- changes, in words and pictures -----
  function changeWords(b, tomorrow) {
    const c = b.change;
    const words = c.type === 'cancelled' ? t(tomorrow ? 'notTomorrow' : 'notToday')
      : c.type === 'replaced' ? `${t('instead')}: ${name(b)}` : `${t('newTime')}: ${clock(b.time)}`;
    const alsoTime = c.type === 'replaced' && c.time ? `${t('newTime')}: ${clock(b.time)}` : '';
    return { words, alsoTime, why: t(`rs_${c.reason}`) };
  }
  const unseen = (date) => listOn(date).filter((b) => b.change && b.change.seen !== Model.dateKey(now()));
  function alertCard(date, tomorrow) {
    const items = unseen(date);
    if (!items.length) return '';
    const reasons = [...new Set(items.map((b) => b.change.reason))];
    return `<section class="card alert" aria-labelledby="alert-h">
      <div class="line"><h2 id="alert-h">${svg('change')} ${T('changed')}</h2>${iconBtn('say-change', 'speak', t('listen'), `data-day="${tomorrow ? 1 : 0}"`)}</div>
      <ul class="plain">${items.map((b) => {
        const w = changeWords(b, tomorrow);
        const gone = b.change.type !== 'moved';
        return `<li class="swap"><div class="${gone ? 'gone' : ''}">${tile(b.planned, 'mid')}<span>${esc(name(b.planned))}</span></div>
          <span class="arrow">${svg(b.cancelled ? 'no' : 'go')}</span>
          <div>${b.change.type === 'replaced' ? tile(b, 'mid') : ''}<strong>${esc(w.words)}</strong>${w.alsoTime ? `<span>${esc(w.alsoTime)}</span>` : ''}${reasons.length > 1 ? `<span>${esc(w.why)}</span>` : ''}</div></li>`;
      }).join('')}</ul>
      ${reasons.length === 1 ? `<p class="why">${T(`rs_${reasons[0]}`)}</p>` : ''}
      ${btn('seen', 'check', 'okSeen', 'main wide', `data-day="${tomorrow ? 1 : 0}"`)}</section>`;
  }

  // ----- the person's screens -----
  function row(b, opts = {}) {
    const p = Model.progress(b, doneOn(now())[b.id]);
    const w = b.change && changeWords(b, opts.tomorrow);
    const inside = `${tile(b, 'small')}<span class="grow"><strong>${esc(name(b))}</strong><small>${esc(clock(b.time))}${w ? ` · ${esc(b.cancelled ? w.words : t('changed'))}` : ''}</small></span>`;
    if (b.cancelled || opts.tomorrow) return `<li><div class="row-item ${b.cancelled ? 'gone' : ''}">${inside}${b.cancelled ? svg('no') : ''}</div></li>`;
    const mark = !opts.tomorrow && p.complete ? `<span class="tick">${svg('check')}<span class="sr">${T('done')}</span></span>` : svg('go');
    return `<li><a class="row-item" href="#/do/${b.id}">${inside}${mark}</a></li>`;
  }
  const group = (key, items, opts) => (items.length ? `<section><h2>${T(key)}</h2><ul class="plain list">${items.map((b) => row(b, opts)).join('')}</ul></section>` : '');

  function home() {
    const d = now();
    const mins = Model.minutesOf(d);
    const list = listOn(d);
    const s = Model.split(list, mins, doneOn(d));
    const soon = Model.warning(s.next, mins);
    const n = s.now;
    const left = n ? Model.parseTime(n.time) + n.len - mins : 0;
    const p = n && Model.progress(n, doneOn(d)[n.id]);
    const tomorrowNews = unseen(Model.addDays(d, 1)).length > 0;
    return `<header class="top"><h1 tabindex="-1">${esc(longDate(d))}<small>${esc(clock(Model.toHHMM(mins)))}</small></h1>${link('#/setup', 'settings', 'caregiver', 'quiet')}</header>
      ${alertCard(d, false)}
      ${soon ? `<p class="soon">${svg('clock')} ${T('soon', { n: soon, x: name(s.next) })}</p>` : ''}
      <div class="two"><div>
        <section class="hero" aria-labelledby="now-h"><h2 id="now-h" class="pill">${T('now')}</h2>
          ${n ? `<div class="circle">${ring(left / n.len)}${tile(n, 'big')}</div><p class="title">${esc(name(n))}</p><p class="sub">${T('minLeft', { n: left })}</p>
            <div class="acts">${iconBtn('say', 'speak', `${t('listen')}: ${name(n)}`, `data-id="${n.id}"`)}<a class="btn main" href="#/do/${n.id}">${svg('go')}<span>${T(p.done ? 'continue' : 'start')}</span></a></div>`
    : `<div class="circle">${tile({ pic: list.length ? 'sun' : 'dot' }, 'big')}</div><p class="title">${T(!list.length ? 'nothing' : s.next ? 'free' : 'dayDone')}</p>`}
        </section>
        ${s.next ? `<section class="card nextcard" aria-labelledby="next-h"><h2 id="next-h">${T('next')}</h2><ul class="plain">${row(s.next)}</ul></section>` : ''}
      </div><div>
        ${group('later', s.later)}${group('earlier', s.earlier)}
        <a class="btn wide" href="#/tomorrow">${svg('sun')}<span>${T('tomorrow')}</span>${tomorrowNews ? `<span class="pill warn">${T('changed')}</span>` : ''}</a>
      </div></div>`;
  }

  function tomorrow() {
    const d = Model.addDays(now(), 1);
    const list = listOn(d);
    return `${head(`${T('tomorrow')}<small>${esc(longDate(d))}</small>`, '#/')}${alertCard(d, true)}
      ${list.length ? `<ul class="plain list">${list.map((b) => row(b, { tomorrow: true })).join('')}</ul>` : `<p>${T('nothing')}</p>`}`;
  }

  function timerBox(s) {
    if (!s.mins) return '';
    const on = state.timer && state.timer.step === s.id;
    if (!on) return btn('timer', 'clock', 'timerStart', '', `data-id="${s.id}" data-mins="${s.mins}"`, { n: s.mins });
    return `<div class="timer" role="timer"><div class="circle tiny">${ring(1)}<span id="left"></span></div>${btn('timer-stop', 'stop', 'timerStop')}</div>`;
  }
  function doIt(id) {
    const d = now();
    const b = listOn(d).find((x) => x.id === id);
    if (!b || b.cancelled) return null;
    const ids = doneOn(d)[id] || [];
    const p = Model.progress(b, ids);
    const steps = Model.stepsOf(b);
    if (ui.atFor !== id) { ui.atFor = id; ui.at = p.nextIndex; }
    if (ui.at < 0) {
      const next = Model.split(listOn(d), Model.minutesOf(d), doneOn(d)).next;
      return `${head(esc(name(b)), '#/')}<section class="hero done"><div class="circle">${ring(1)}<span class="tile big lime">${svg('check')}</span></div><p class="title">${T('finished')}</p></section>
        ${next ? `<section class="card"><h2>${T('next')}</h2><ul class="plain">${row(next)}</ul></section>` : ''}
        <a class="btn main wide" href="#/">${svg('home')}<span>${T('today')}</span></a>${allSteps(b, steps, ids)}`;
    }
    const s = steps[ui.at];
    return `${head(esc(name(b)), '#/')}
      <section class="player"><p class="count">${steps.length > 1 ? T('stepOf', { n: ui.at + 1, m: steps.length }) : ''}</p>
        <div class="dots" aria-hidden="true">${steps.map((x, i) => `<i class="${ids.includes(x.id) ? 'on' : ''} ${i === ui.at ? 'here' : ''}"></i>`).join('')}</div>
        ${tile(s, 'huge')}
        <h2 class="title" id="step" tabindex="-1">${esc(name(s))}</h2>
        <div class="acts">${iconBtn('say-step', 'speak', t('listen'))}${timerBox(s)}</div>
        <div class="bar">${ui.at > 0 ? btn('prev', 'back', 'back') : ''}${btn('done', 'check', 'done', 'main', `data-id="${s.id}"`)}</div></section>
      ${steps.length > 1 ? allSteps(b, steps, ids) : ''}`;
  }
  const allSteps = (b, steps, ids) => `<details class="card"><summary>${T('allSteps')}</summary><ul class="plain list">${steps.map((s) => `
    <li><label class="row-item"><input type="checkbox" data-tick="${s.id}" ${ids.includes(s.id) ? 'checked' : ''}>${tile(s, 'small')}<span class="grow">${esc(name(s))}</span></label></li>`).join('')}</ul></details>`;

  // ----- the caregiver's screens -----
  const gate = () => `${head(T('gateTitle'), '#/')}<p class="lead">${T('gateText')}</p><div class="stack">${link('#/plan', 'go', 'continue', 'main wide')}${link('#/', 'back', 'back', 'wide')}</div>`;

  function plan() {
    const today = Model.dateKey(now());
    const key2 = Model.dateKey(Model.addDays(now(), 1));
    const blocks = [...state.plan].sort((a, b) => Model.parseTime(a.time) - Model.parseTime(b.time));
    const flag = (b) => [[today, 'today'], [key2, 'tomorrow']].filter(([k]) => (state.changes[k] || {})[b.id]).map(([, w]) => `<span class="pill warn">${T(w)}: ${T('changed')}</span>`).join('');
    return `${head(T('plan'), '#/')}
      ${state.example ? `<section class="card note"><p>${T('example')}</p>${btn('clear', 'trash', 'clearAll')}</section>` : ''}
      <div class="stack">${link('#/add', 'plus', 'add', 'main wide')}</div>
      <div class="two"><div>${blocks.length ? `<ul class="plain list">${blocks.map((b) => `<li class="card planrow">
        <div class="line">${tile(b, 'small')}<span class="grow"><strong>${esc(name(b))}</strong><small>${esc(clock(b.time))} · ${T('mins', { n: b.len })}${b.days.length < 7 ? ` · ${esc(b.days.map((i) => dayName(i)).join(', '))}` : ''}</small>${flag(b)}</span></div>
        <div class="row"><a class="btn" href="#/edit/${b.id}" aria-label="${T('edit')}: ${esc(name(b))}">${svg('edit')}<span>${T('edit')}</span></a><a class="btn" href="#/change/${b.id}" aria-label="${T('change')}: ${esc(name(b))}">${svg('change')}<span>${T('change')}</span></a></div></li>`).join('')}</ul>` : `<p>${T('nothing')}</p>`}</div>
      <div><section class="card"><h2>${T('lateTitle')}</h2><p>${T('lateHelp')}</p><div class="row">${[10, 15, 30, 60].map((m) => `<button type="button" class="btn" data-act="late" data-by="${m}">+${T('mins', { n: m })}</button>`).join('')}</div></section>
        <section class="card"><h2>${T('shareTitle')}</h2><p>${T('shareHelp')}</p><div class="row">${btn('send', 'send', 'send')}${btn('open', 'open', 'open')}${link('#/print', 'print', 'print')}</div></section>
        ${link('#/settings', 'settings', 'settings', 'wide')}</div></div>`;
  }

  const add = () => `${head(T('add'), '#/plan')}<p>${T('addHelp')}</p><div class="choices">
    ${Object.entries(Routines.R).map(([k, r]) => `<button type="button" class="choice" data-act="add" data-name="${k}">${tile({ pic: r[1] }, 'mid')}<span>${T(r[0])}</span></button>`).join('')}
    <button type="button" class="choice" data-act="add">${tile({ pic: 'plus' }, 'mid')}<span>${T('own')}</span></button></div>`;

  const picGrid = (group, chosen, attr) => `<fieldset class="pics"><legend>${T('picture')}</legend>${CHOICES.map((p, i) => `<label><input type="radio" name="${group}" value="${p}" ${attr} ${p === chosen ? 'checked' : ''} aria-label="${T('picture')} ${i + 1}">${svg(p)}</label>`).join('')}</fieldset>`;
  function media(x) {
    const id = `data-id="${x.id}"`;
    return `<div class="row">${btn('photo', 'photo', 'photo', '', id)}${x.photo ? btn('photo-del', 'trash', 'photoRemove', '', id) : ''}
      ${ui.recording === x.id ? btn('rec-stop', 'stop', 'recordStop', 'main', id) : btn('rec', 'mic', 'record', '', id)}
      ${x.sound ? btn('play', 'speak', 'listen', '', id) + btn('sound-del', 'trash', 'soundRemove', '', id) : ''}</div>
      ${picGrid(`pic-${x.id}`, x.photo ? '' : x.pic, `data-in="pic" ${id}`)}`;
  }
  const field = (x, key, prop, attrs, value) => `<label class="field"><span>${T(key)}</span><input id="f-${prop}-${x.id}" data-in="${prop}" data-id="${x.id}" ${attrs} value="${esc(value)}"></label>`;

  function edit(id) {
    const b = state.plan.find((x) => x.id === id);
    if (!b) return null;
    const max = `maxlength="${Model.LIMITS.text}" autocomplete="off"`;
    return `${head(T('edit'), '#/plan')}
      <section class="card"><div class="line">${tile(b, 'mid')}<div class="grow">${field(b, 'name', 'title', max, b.title || b.key ? name(b) : '')}</div></div>
        <div class="row">${field(b, 'time', 'time', 'type="time" required', b.time)}${field(b, 'length', 'len', 'type="number" inputmode="numeric" min="1" max="720"', b.len)}</div>
        <fieldset class="days"><legend>${T('days')}</legend>${Model.ALL_DAYS.map((i) => `<label><input type="checkbox" data-day-of="${b.id}" value="${i}" ${b.days.includes(i) ? 'checked' : ''} aria-label="${esc(dayName(i, 'long'))}"><span aria-hidden="true">${esc(dayName(i))}</span></label>`).join('')}</fieldset>
        <details data-open="m-${b.id}"><summary>${T('picture')} · ${T('voice')}</summary>${media(b)}</details></section>
      <h2>${T('steps')}</h2>
      <ol class="plain list">${b.steps.map((s, i) => `<li class="card"><div class="line">${tile(s, 'small')}<label class="field grow"><span>${T('step', { n: i + 1 })}</span><input id="f-title-${s.id}" data-in="title" data-id="${s.id}" ${max} value="${esc(s.title || s.key ? name(s) : '')}"></label></div>
        <details data-open="m-${s.id}"><summary>${T('picture')} · ${T('voice')} · ${T('timer')}</summary>${media(s)}${field(s, 'timer', 'mins', 'type="number" inputmode="numeric" min="1" max="120"', s.mins || '')}</details>
        <div class="row">${i ? iconBtn('up', 'up', `${t('up')}: ${name(s)}`, `data-id="${s.id}"`) : ''}${i < b.steps.length - 1 ? iconBtn('down', 'down', `${t('down')}: ${name(s)}`, `data-id="${s.id}"`) : ''}${iconBtn('step-del', 'trash', `${t('remove')}: ${name(s)}`, `data-id="${s.id}"`)}</div></li>`).join('')}</ol>
      <div class="stack">${b.steps.length < Model.LIMITS.steps ? btn('step-add', 'plus', 'addStep', 'wide') : ''}${btn('edit-done', 'check', 'done', 'main wide')}${btn('block-del', 'trash', 'remove', 'wide')}</div>`;
  }

  function change(id) {
    const b = state.plan.find((x) => x.id === id);
    if (!b) return null;
    if (!ui.change || ui.change.id !== id) loadChange(b, 0);
    const c = ui.change;
    const date = Model.addDays(now(), c.day);
    const radio = (group, value, label, checked) => `<label class="opt"><input type="radio" name="${group}" value="${value}" ${checked ? 'checked' : ''}><span>${label}</span></label>`;
    const planned = b.days.includes(date.getDay());
    return `${head(`${T('change')}<small>${esc(name(b))}</small>`, '#/plan')}
      <section class="card"><fieldset><legend>${T('whichDay')}</legend>${radio('day', 0, T('today'), !c.day)}${radio('day', 1, T('tomorrow'), c.day === 1)}</fieldset>
      ${planned ? `<fieldset><legend>${T('what')}</legend>${['cancelled', 'moved', 'replaced'].map((x) => radio('type', x, T(`ch_${x}`), c.type === x)).join('')}</fieldset>
        ${c.type === 'moved' ? `<label class="field"><span>${T('newTime')}</span><input type="time" id="c-time" data-c="time" value="${esc(c.time)}"></label>` : ''}
        ${c.type === 'replaced' ? `<label class="field"><span>${T('name')}</span><input id="c-title" data-c="title" maxlength="${Model.LIMITS.text}" autocomplete="off" value="${esc(c.title)}"></label>${picGrid('c-pic', c.pic, '')}` : ''}
        <fieldset><legend>${T('why')}</legend>${Model.REASONS.map((r) => radio('reason', r, T(`rs_${r}`), c.reason === r)).join('')}</fieldset>` : `<p>${T('notThatDay')}</p>`}</section>
      <div class="stack">${planned ? btn('change-save', 'check', 'save', 'main wide') : ''}${c.exists ? btn('change-del', 'trash', 'undoChange', 'wide') : ''}</div>`;
  }
  function loadChange(b, day) {
    const old = (state.changes[Model.dateKey(Model.addDays(now(), day))] || {})[b.id];
    ui.change = {
      id: b.id, day, exists: !!old, type: old ? old.type : 'cancelled', time: (old && old.time) || b.time,
      title: old && old.type === 'replaced' ? name(old) : '', was: old, pic: (old && old.pic) || 'home', reason: old ? old.reason : 'other',
    };
  }

  function settings() {
    const radio = (group, value, label, checked, lang) => `<label class="opt"><input type="radio" name="${group}" value="${value}" ${checked ? 'checked' : ''}><span ${lang ? `lang="${lang}"` : ''}>${label}</span></label>`;
    return `${head(T('settings'), '#/plan')}
      <section class="card"><fieldset><legend>${T('language')}</legend>${Object.entries(Strings.LANGS).map(([k, v]) => radio('lang', k, v, state.lang === k, k)).join('')}</fieldset>${state.lang === 'en' ? '' : `<p>${T('draft')}</p>`}</section>
      <section class="card"><fieldset><legend>${T('textSize')}</legend>${[1, 2, 3].map((s) => radio('size', s, T(`size${s}`), state.size === s)).join('')}</fieldset></section>
      <section class="card"><h2>${T('voice')}</h2><label class="opt"><input type="checkbox" id="auto" ${state.autoSpeak ? 'checked' : ''}><span>${T('autoSpeak')}</span></label><p id="voice-state">${T(Device.voiceFor(state.lang) ? 'voiceOk' : 'noVoice')}</p></section>
      <p class="card note">${T('limits')}</p>`;
  }

  function printPage() {
    const blocks = [...state.plan].sort((a, b) => Model.parseTime(a.time) - Model.parseTime(b.time));
    return `${head(T('plan'), '#/plan')}<p class="noprint">${btn('print', 'print', 'print', 'main wide')}</p>
      <ul class="plain sheet">${blocks.map((b) => `<li><div class="line">${tile(b, 'mid')}<div><strong>${esc(clock(b.time))}</strong><h2>${esc(name(b))}</h2>${b.days.length < 7 ? `<small>${esc(b.days.map((i) => dayName(i)).join(', '))}</small>` : ''}</div><span class="box"></span></div>
        ${b.steps.length ? `<ol class="plain mini">${b.steps.map((s) => `<li>${tile(s, 'small')}<span>${esc(name(s))}</span></li>`).join('')}</ol>` : ''}</li>`).join('')}</ul>`;
  }

  // ----- showing a screen -----
  const SCREENS = { '': home, tomorrow, do: doIt, setup: gate, plan, add, edit, change, settings, print: printPage };
  const route = () => location.hash.replace(/^#\/?/, '').split('/');
  let shown = null;
  function render() {
    const [screen, id] = route();
    const html = Object.hasOwn(SCREENS, screen) ? SCREENS[screen](id) : null;
    if (html === null) { location.replace('#/'); return; }
    const same = shown === location.hash;
    const el = document.activeElement;
    const keep = same && main.contains(el) && el !== main ? focusKey(el) : null;
    const opened = same ? [...main.querySelectorAll('details[open]')].map((x) => x.dataset.open || 'steps') : [];
    document.documentElement.lang = state.lang;
    document.documentElement.dataset.size = state.size;
    main.className = `screen-${screen || 'home'}`;
    main.innerHTML = html;
    main.querySelectorAll('details').forEach((x) => { x.open = opened.includes(x.dataset.open || 'steps'); });
    document.title = `${$('h1').firstChild.textContent.trim()} · ${t('app')}`;
    if (keep) { const again = $(keep, main); if (again) again.focus({ preventScroll: true }); else $('h1').focus({ preventScroll: true }); }
    if (!same) { if (shown !== null) $('h1').focus({ preventScroll: true }); scrollTo(0, 0); }
    shown = location.hash;
    tick();
  }
  function focusKey(el) {
    if (el.id) return `#${CSS.escape(el.id)}`;
    if (el.name) return `[name="${CSS.escape(el.name)}"][value="${CSS.escape(el.value)}"]`;
    if (el.dataset.act) return ['act', 'id', 'by', 'day', 'name'].filter((k) => el.dataset[k]).map((k) => `[data-${k}="${CSS.escape(el.dataset[k])}"]`).join('');
    if (el.dataset.tick) return `[data-tick="${CSS.escape(el.dataset.tick)}"]`;
    if (el.dataset.dayOf) return `[data-day-of][value="${CSS.escape(el.value)}"]`;
    if (el.tagName === 'A') return `a[href="${CSS.escape(el.getAttribute('href'))}"]`;
    return el.tagName === 'H1' ? 'h1' : el.tagName === 'SUMMARY' ? 'summary' : 'h1';
  }
  function showStep() {
    render();
    const h = $('#step');
    if (h) h.focus({ preventScroll: true }); else $('h1').focus({ preventScroll: true });
    scrollTo(0, 0);
    if (state.autoSpeak) sayStep();
  }
  function current() {
    const b = listOn(now()).find((x) => x.id === route()[1]);
    return b && { b, s: Model.stepsOf(b)[ui.at] };
  }
  function sayStep() {
    const c = current();
    if (c) say(c.s ? [part(c.s)] : [{ text: t('finished') }]);
  }

  // Runs every second. The page is redrawn only when the minute changes on the person's own screens.
  let minute = null;
  function tick() {
    const timer = state.timer;
    if (timer) {
      const left = Model.secondsLeft(timer.endAt, Date.now());
      const el = $('#left');
      if (el) {
        el.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
        $('.timer .part').setAttribute('stroke-dasharray', `${(left / (timer.mins * 60)) * 100} 100`);
      }
      if (!left && !timer.told) {
        timer.told = true;
        save();
        $('#live').textContent = t('timeUp');
        toast(t('timeUp'));
        if (state.autoSpeak) say([{ text: t('timeUp') }]);
      }
    }
    const d = now();
    const m = Model.minutesOf(d);
    if (m === minute) return;
    const first = minute === null;
    minute = m;
    if (first) return;
    const day = Model.dateKey(d);
    if (state.today !== day) newDay();
    const next = Model.split(listOn(d), m, doneOn(d)).next;
    const soon = Model.warning(next, m);
    if (soon && ui.warned !== `${day}${next.id}`) {
      ui.warned = `${day}${next.id}`;
      const words = t('soon', { n: soon, x: name(next) });
      if (['', 'do'].includes(route()[0])) {
        $('#live').textContent = words;
        if (route()[0] === 'do') toast(words);
        if (state.autoSpeak) say([{ text: words }]);
      }
    }
    if (['', 'tomorrow'].includes(route()[0])) render();
  }
  function newDay() {
    state.today = Model.dateKey(now());
    state.done = Model.prune(state.done, now());
    state.changes = Model.prune(state.changes, now());
    ui.atFor = null;
    save();
  }

  // ----- actions -----
  const findItem = (id) => state.plan.flatMap((b) => [b, ...b.steps]).find((x) => x.id === id);
  function setDone(blockId, stepId, on) {
    const key = Model.dateKey(now());
    const day = state.done[key] || (state.done[key] = {});
    const ids = new Set(day[blockId] || []);
    if (on) ids.add(stepId); else ids.delete(stepId);
    day[blockId] = [...ids];
    if (state.timer && state.timer.step === stepId) state.timer = null;
    save();
  }
  function applyChange(b, day, value) {
    const date = Model.addDays(now(), day);
    state.changes = Model.setChange(state.changes, date, b.id, value);
    const done = state.done[Model.dateKey(date)];
    if (done) delete done[b.id];
    save();
  }
  function moveStep(id, by) {
    const steps = state.plan.find((b) => b.id === route()[1]).steps;
    const i = steps.findIndex((s) => s.id === id);
    steps.splice(i + by, 0, steps.splice(i, 1)[0]);
    save();
    render();
  }
  const edited = () => { state.example = false; save(); };

  const ACTIONS = {
    say: (d) => { const b = listOn(now()).find((x) => x.id === d.id); say([{ text: t('now') }, part(b)]); },
    'say-step': sayStep,
    'say-change': (d) => {
      const items = unseen(Model.addDays(now(), +d.day));
      say([{ text: t('changed') }, ...items.flatMap((b) => {
        const w = changeWords(b, d.day === '1');
        return [part(b.planned), { text: `${w.words}. ${w.alsoTime}` }, { text: w.why }];
      })]);
    },
    seen: (d) => {
      const date = Model.addDays(now(), +d.day);
      for (const b of unseen(date)) state.changes[Model.dateKey(date)][b.id].seen = Model.dateKey(now());
      save();
      render();
    },
    done: (d) => {
      const { b } = current();
      setDone(b.id, d.id, true);
      const ids = doneOn(now())[b.id];
      const steps = Model.stepsOf(b);
      const after = steps.findIndex((s, i) => i > ui.at && !ids.includes(s.id));
      ui.at = after >= 0 ? after : Model.progress(b, ids).nextIndex;
      showStep();
    },
    prev: () => { ui.at--; showStep(); },
    timer: (d) => { state.timer = { step: d.id, mins: +d.mins, endAt: Date.now() + d.mins * 60000 }; save(); render(); },
    'timer-stop': () => { state.timer = null; save(); render(); },
    clear: async () => {
      if (!(await ask(t('clearAsk'), 'clearAll'))) return;
      Object.assign(state, { plan: [], changes: {}, done: {}, example: false, timer: null });
      save();
      render();
    },
    add: (d) => {
      const id = Model.newId();
      const b = d.name ? Routines.make(d.name, id) : {
        id, key: null, title: '', pic: 'dot', photo: null, sound: null, time: Model.toHHMM(Model.minutesOf(now())), len: 30, days: [...Model.ALL_DAYS], steps: [],
      };
      if (state.plan.length >= Model.LIMITS.blocks) return;
      state.plan.push(b);
      edited();
      location.hash = `#/edit/${id}`;
    },
    'step-add': () => {
      const id = Model.newId();
      state.plan.find((b) => b.id === route()[1]).steps.push({ id, key: null, title: '', pic: 'dot', photo: null, sound: null, mins: null });
      edited();
      render();
      $(`#f-title-${id}`).focus();
    },
    'step-del': async (d) => {
      const b = state.plan.find((x) => x.id === route()[1]);
      const s = findItem(d.id);
      if ((s.title || s.key) && !(await ask(t('removeAsk', { x: name(s) }), 'remove'))) return;
      b.steps = b.steps.filter((x) => x !== s);
      edited();
      render();
    },
    up: (d) => moveStep(d.id, -1),
    down: (d) => moveStep(d.id, 1),
    'edit-done': () => {
      const b = state.plan.find((x) => x.id === route()[1]);
      const empty = [b, ...b.steps].find((x) => !x.title && !x.key);
      if (empty) { toast(t('needName')); $(`#f-title-${empty.id}`).focus(); return; }
      if (Model.parseTime($(`#f-time-${b.id}`).value) === null) { toast(t('needTime')); $(`#f-time-${b.id}`).focus(); return; }
      toast(t('saved'));
      location.hash = '#/plan';
    },
    'block-del': async () => {
      const b = findItem(route()[1]);
      if (!(await ask(t('removeAsk', { x: name(b) }), 'remove'))) return;
      state.plan = state.plan.filter((x) => x !== b);
      for (const day of [...Object.values(state.changes), ...Object.values(state.done)]) delete day[b.id];
      edited();
      location.hash = '#/plan';
    },
    photo: (d) => { ui.photoFor = d.id; $('#pick-photo').click(); },
    'photo-del': (d) => { findItem(d.id).photo = null; edited(); render(); },
    rec: async (d) => {
      try {
        await Device.record((sound) => {
          const x = findItem(d.id);
          if (x && sound.length <= Model.LIMITS.media) { x.sound = sound; edited(); }
          ui.recording = null;
          render();
        });
        ui.recording = d.id;
        render();
      } catch { toast(t('micNo')); }
    },
    'rec-stop': () => Device.stopRecording(),
    play: (d) => say([part(findItem(d.id))]),
    'sound-del': (d) => { findItem(d.id).sound = null; edited(); render(); },
    late: (d) => {
      const moved = Model.runLate(state.plan, state.changes, now(), Model.minutesOf(now()), +d.by);
      if (!moved) { toast(t('lateNo')); return; }
      state.changes = moved;
      save();
      render();
      toast(t('lateDone', { n: d.by }));
    },
    send: () => Device.sendFile(Model.writeFile(state.plan, t('plan')), 'picture-routine-plan.txt'),
    open: () => $('#pick-plan').click(),
    print: () => print(),
    'change-save': () => {
      const c = ui.change;
      const b = findItem(c.id);
      if (c.type === 'moved' && Model.parseTime(c.time) === null) { toast(t('needTime')); $('#c-time').focus(); return; }
      if (c.type === 'replaced' && !c.title.trim()) { toast(t('needName')); $('#c-title').focus(); return; }
      const value = { type: c.type, reason: c.reason, time: null };
      if (c.type === 'moved') value.time = c.time;
      if (c.type === 'replaced') {
        // Keep the translated word if the name was not touched.
        const kept = c.was && c.was.type === 'replaced' && name(c.was) === c.title.trim();
        Object.assign(value, { key: kept ? c.was.key : null, title: kept ? c.was.title : c.title.trim(), pic: c.pic, photo: null, time: (c.was && c.was.time) || null });
      }
      applyChange(b, c.day, value);
      ui.change = null;
      toast(t('saved'));
      location.hash = '#/plan';
    },
    'change-del': () => { applyChange(findItem(ui.change.id), ui.change.day, null); ui.change = null; location.hash = '#/plan'; },
  };

  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (el) ACTIONS[el.dataset.act](el.dataset);
  });

  // Typing saves by itself and does not redraw the page.
  main.addEventListener('input', (e) => {
    const el = e.target;
    if (el.dataset.c) { ui.change[el.dataset.c] = el.value; return; }
    const x = el.dataset.in && findItem(el.dataset.id);
    if (!x || el.dataset.in === 'pic') return;
    const v = el.value.trim();
    if (el.dataset.in === 'title') { if (v) x.title = v; else { x.title = ''; x.key = null; } }
    if (el.dataset.in === 'time' && Model.parseTime(v) !== null) x.time = v;
    if (el.dataset.in === 'len' && +v >= 1 && +v <= 720) x.len = Math.round(+v);
    if (el.dataset.in === 'mins') x.mins = +v >= 1 && +v <= 120 ? Math.round(+v) : null;
    clearTimeout(ui.typing);
    ui.typing = setTimeout(edited, 300);
  });
  main.addEventListener('change', (e) => {
    const el = e.target;
    if (el.dataset.in === 'pic') { const x = findItem(el.dataset.id); x.pic = el.value; x.photo = null; edited(); render(); return; }
    if (el.dataset.tick) {
      const { b } = current();
      setDone(b.id, el.dataset.tick, el.checked);
      ui.at = Model.progress(b, doneOn(now())[b.id]).nextIndex;
      render();
      return;
    }
    if (el.dataset.dayOf) {
      const b = findItem(el.dataset.dayOf);
      const days = Model.ALL_DAYS.filter((i) => (i === +el.value ? el.checked : b.days.includes(i)));
      if (days.length) b.days = days; else { el.checked = true; toast(t('needDay')); }
      edited();
      return;
    }
    if (el.id === 'auto') { state.autoSpeak = el.checked; save(); return; }
    if (el.name === 'lang') { state.lang = el.value; Device.hush(); save(); render(); return; }
    if (el.name === 'size') { state.size = +el.value; save(); render(); return; }
    if (el.name === 'day') { loadChange(findItem(ui.change.id), +el.value); render(); return; }
    if (el.name === 'type') { ui.change.type = el.value; render(); return; }
    if (el.name === 'reason') ui.change.reason = el.value;
    if (el.name === 'c-pic') ui.change.pic = el.value;
  });

  $('#pick-photo').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    const x = findItem(ui.photoFor);
    if (!file || !x) return;
    try { x.photo = await Device.smallPhoto(file); edited(); render(); } catch { toast(t('photoBad')); }
  });
  $('#pick-plan').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    const got = file.size < 60e6 ? Model.readFile(await file.text()) : null;
    if (!got) { toast(t('openBad')); return; }
    if (!(await ask(t('openAsk'), 'open'))) return;
    Object.assign(state, { plan: got.plan, changes: {}, done: {}, example: false, timer: null });
    await save();
    render();
    toast(t('opened'));
  });

  addEventListener('hashchange', () => {
    if (!state) return; // still loading; the first render uses the new address
    Device.hush();
    Device.stopRecording();
    ui.atFor = null;
    ui.change = null;
    render();
    if (route()[0] === 'do' && state.autoSpeak) sayStep();
  });
  if (Device.synth) Device.synth.addEventListener('voiceschanged', () => { if (state && route()[0] === 'settings') render(); });

  // ----- start -----
  function fresh() {
    const lang = (navigator.languages || []).map((l) => l.slice(0, 2)).find((l) => Strings.LANGS[l]) || 'en';
    const today = Model.dateKey(now());
    return {
      v: 1, lang, size: 1, autoSpeak: false, example: true, today, plan: Routines.demoPlan(),
      changes: { [today]: { demo_walk: Routines.demoChange() } }, done: {}, timer: null,
    };
  }
  (async () => {
    let old = null;
    let failed = false;
    try { old = await Device.load(); } catch { failed = true; }
    state = old && old.v === 1 ? old : fresh();
    if (state.today !== Model.dateKey(now())) newDay(); else if (!old && !failed) save();
    render();
    if (failed) toast(t('noSave'));
    setInterval(tick, 1000);
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
  })();
})();
