// Routine logic with no page and no storage, so it can be tested on its own.
// plan block: {id, key|title, pic, photo, sound, time, len, days, steps:[{id, key|title, pic, photo, sound, mins}]}
// change (for one date and one block): {type:'cancelled'|'moved'|'replaced', time, key|title, pic, photo, reason, seen}
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Model = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const DAY = 24 * 60;
  const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];
  const REASONS = ['rain', 'unwell', 'closed', 'late', 'visitor', 'other'];
  const LIMITS = { blocks: 60, steps: 30, text: 80, media: 1500000 };

  const newId = () => 'x' + Math.random().toString(36).slice(2, 10);
  const pad = (n) => String(n).padStart(2, '0');
  const dateKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const minutesOf = (d) => d.getHours() * 60 + d.getMinutes();
  const toHHMM = (m) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;

  function parseTime(s) {
    const m = /^(\d{1,2}):(\d{2})$/.exec(String(s || ''));
    if (!m || +m[1] > 23 || +m[2] > 59) return null;
    return +m[1] * 60 + +m[2];
  }

  // The plan for one date, with that date's changes applied, in time order.
  function dayList(plan, changes, date) {
    const forDay = (changes || {})[dateKey(date)] || {};
    return plan
      .filter((b) => b.days.includes(date.getDay()))
      .map((b) => {
        const c = forDay[b.id];
        const item = { ...b, change: c || null, planned: b, cancelled: !!c && c.type === 'cancelled' };
        if (!c) return item;
        if (c.time) item.time = c.time;
        if (c.type === 'replaced') {
          Object.assign(item, { key: c.key, title: c.title, pic: c.pic, photo: c.photo, sound: null, steps: [] });
        }
        return item;
      })
      .map((b, i) => ({ b, i }))
      .sort((x, y) => parseTime(x.b.time) - parseTime(y.b.time) || x.i - y.i)
      .map((x) => x.b);
  }

  // A block without steps is done as one step: itself.
  const stepsOf = (item) => (item.steps.length ? item.steps : [{ ...item, mins: null, steps: undefined }]);
  function progress(item, doneIds) {
    const ids = new Set(doneIds || []);
    const steps = stepsOf(item);
    const done = steps.filter((s) => ids.has(s.id)).length;
    return { done, total: steps.length, complete: done === steps.length, nextIndex: steps.findIndex((s) => !ids.has(s.id)) };
  }

  // Split a day into now, next, later and earlier. "Now" ends when it is finished, when its time is over,
  // or when the next thing begins. Cancelled things are never now or next.
  function split(list, minutes, done) {
    const active = list.filter((b) => !b.cancelled);
    const started = active.filter((b) => parseTime(b.time) <= minutes);
    const last = started[started.length - 1];
    const running = last && minutes < parseTime(last.time) + last.len;
    const now = running && !progress(last, (done || {})[last.id]).complete ? last : null;
    const next = active.find((b) => parseTime(b.time) > minutes) || null;
    return {
      now, next,
      later: list.filter((b) => parseTime(b.time) > minutes && b !== next),
      earlier: list.filter((b) => parseTime(b.time) <= minutes && b !== now),
    };
  }

  // Minutes until the next thing, but only when it is close enough to warn about.
  function warning(next, minutes, within = 5) {
    const left = next ? parseTime(next.time) - minutes : -1;
    return left > 0 && left <= within ? left : null;
  }

  // Move everything that has not started yet. Returns null if something would land after midnight.
  function runLate(plan, changes, date, minutes, by) {
    const key = dateKey(date);
    const forDay = { ...((changes || {})[key] || {}) };
    const items = dayList(plan, changes, date).filter((b) => !b.cancelled && parseTime(b.time) > minutes);
    if (!items.length || items.some((b) => parseTime(b.time) + by >= DAY)) return null;
    for (const b of items) {
      const old = forDay[b.id];
      forDay[b.id] = {
        ...(old || { type: 'moved' }), time: toHHMM(parseTime(b.time) + by), reason: old ? old.reason : 'late', seen: false,
      };
    }
    return { ...changes, [key]: forDay };
  }

  function setChange(changes, date, blockId, change) {
    const key = dateKey(date);
    const forDay = { ...((changes || {})[key] || {}) };
    if (change) forDay[blockId] = { ...change, seen: false };
    else delete forDay[blockId];
    return { ...changes, [key]: forDay };
  }

  // Ticks and changes from past days are dropped, so every day starts fresh.
  function prune(byDate, today) {
    const key = dateKey(today);
    return Object.fromEntries(Object.entries(byDate || {}).filter(([k]) => k >= key));
  }

  // ----- opening a plan file from someone else: keep only what we understand -----
  const text = (v) => (typeof v === 'string' ? v.trim().slice(0, LIMITS.text) : '');
  const media = (v, kind) => {
    const ok = kind === 'image' ? /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/ : /^data:audio\/[a-z0-9.+-]+(;codecs="?[a-z0-9.,]+"?)?;base64,[A-Za-z0-9+/=]+$/i;
    return typeof v === 'string' && v.length <= LIMITS.media && ok.test(v) ? v : null;
  };
  const word = (v) => (typeof v === 'string' && /^[a-zA-Z0-9_]{1,30}$/.test(v) ? v : null);
  const whole = (v, min, max, other) => (Number.isFinite(+v) && +v >= min && +v <= max ? Math.round(+v) : other);

  function cleanItem(x) {
    return {
      id: newId(), key: word(x.key), title: text(x.title), pic: word(x.pic) || 'dot',
      photo: media(x.photo, 'image'), sound: media(x.sound, 'audio'),
    };
  }
  function cleanPlan(raw) {
    if (!Array.isArray(raw)) return null;
    const plan = [];
    for (const b of raw.slice(0, LIMITS.blocks)) {
      if (!b || typeof b !== 'object' || parseTime(b.time) === null) continue;
      const item = cleanItem(b);
      if (!item.key && !item.title) continue;
      const days = Array.isArray(b.days) ? ALL_DAYS.filter((d) => b.days.includes(d)) : ALL_DAYS;
      plan.push({
        ...item, time: toHHMM(parseTime(b.time)), len: whole(b.len, 1, 720, 30), days: days.length ? days : ALL_DAYS,
        steps: (Array.isArray(b.steps) ? b.steps : []).slice(0, LIMITS.steps)
          .filter((s) => s && typeof s === 'object')
          .map((s) => ({ ...cleanItem(s), mins: s.mins ? whole(s.mins, 1, 120, null) : null }))
          .filter((s) => s.key || s.title),
      });
    }
    return plan.length ? plan : null;
  }
  function writeFile(plan, name) {
    return JSON.stringify({ app: 'picture-routine', version: 1, name, plan });
  }
  function readFile(str) {
    let data;
    try { data = JSON.parse(str); } catch { return null; }
    if (!data || data.app !== 'picture-routine') return null;
    const plan = cleanPlan(data.plan);
    return plan && { plan, name: text(data.name) };
  }

  const secondsLeft = (endAt, nowMs) => Math.max(0, Math.ceil((endAt - nowMs) / 1000));

  return {
    ALL_DAYS, REASONS, LIMITS, newId, dateKey, addDays, minutesOf, toHHMM, parseTime, dayList, stepsOf, progress, split,
    warning, runLate, setChange, prune, cleanPlan, writeFile, readFile, secondsLeft,
  };
});
