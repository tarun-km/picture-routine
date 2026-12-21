// Pure routine logic: no DOM, no storage. Used by the app and by the tests.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.PictureRoutineModel = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function parseTime(hhmm) {
    const m = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm || ''));
    if (!m) return null;
    const h = Number(m[1]);
    const min = Number(m[2]);
    if (h > 23 || min > 59) return null;
    return h * 60 + min;
  }

  function newId(prefix) {
    return prefix + '-' + Math.random().toString(36).slice(2, 9);
  }

  // A block is one part of the day: a title, a start time, a picture and optional steps.
  function makeBlock(fields) {
    return {
      id: fields.id || newId('b'),
      title: String(fields.title || '').trim(),
      start: fields.start,
      image: fields.image || null, // data URL from the caregiver's own photo, or null
      minutes: fields.minutes ? Math.max(1, Math.min(240, Number(fields.minutes) || 0)) : null, // optional timer
      steps: (fields.steps || []).map(function (s) {
        return { id: s.id || newId('s'), text: String(s.text || '').trim(), done: !!s.done };
      }),
      changed: fields.changed || null // { note: string, image: string|null } when the plan changed
    };
  }

  function validateBlock(block) {
    const errors = [];
    if (!block.title) errors.push('title');
    if (parseTime(block.start) === null) errors.push('start');
    return errors;
  }

  // Blocks sorted by start time (stable for equal times).
  function sortBlocks(blocks) {
    return blocks
      .map(function (b, i) { return { b: b, i: i, t: parseTime(b.start) == null ? 0 : parseTime(b.start) }; })
      .sort(function (x, y) { return x.t - y.t || x.i - y.i; })
      .map(function (x) { return x.b; });
  }

  // Now / next / later split for a given time of day (minutes since midnight).
  // "now" is the last block that has started; before the first block, "now" is null.
  function nowNextLater(blocks, minutesNow) {
    const sorted = sortBlocks(blocks);
    let idx = -1;
    for (let i = 0; i < sorted.length; i++) {
      if (parseTime(sorted[i].start) <= minutesNow) idx = i;
    }
    return {
      now: idx >= 0 ? sorted[idx] : null,
      next: sorted[idx + 1] || null,
      later: sorted.slice(idx + 2)
    };
  }

  function toggleStep(block, stepId) {
    return Object.assign({}, block, {
      steps: block.steps.map(function (s) {
        return s.id === stepId ? Object.assign({}, s, { done: !s.done }) : s;
      })
    });
  }

  function stepProgress(block) {
    const total = block.steps.length;
    const done = block.steps.filter(function (s) { return s.done; }).length;
    return { done: done, total: total, complete: total > 0 && done === total };
  }

  function markChanged(block, note, image) {
    return Object.assign({}, block, {
      changed: { note: String(note || '').trim(), image: image || null }
    });
  }

  function clearChanged(block) {
    return Object.assign({}, block, { changed: null });
  }

  function addBlock(routine, block) {
    return Object.assign({}, routine, { blocks: sortBlocks(routine.blocks.concat([block])) });
  }

  function removeBlock(routine, blockId) {
    return Object.assign({}, routine, {
      blocks: routine.blocks.filter(function (b) { return b.id !== blockId; })
    });
  }

  function replaceBlock(routine, updated) {
    return Object.assign({}, routine, {
      blocks: sortBlocks(routine.blocks.map(function (b) { return b.id === updated.id ? updated : b; }))
    });
  }

  // Seconds left on a countdown that started at startedAtMs. Never negative.
  function timerRemaining(totalSeconds, startedAtMs, nowMs) {
    const elapsed = Math.floor((nowMs - startedAtMs) / 1000);
    return Math.max(0, totalSeconds - elapsed);
  }

  return {
    parseTime: parseTime,
    makeBlock: makeBlock,
    validateBlock: validateBlock,
    sortBlocks: sortBlocks,
    nowNextLater: nowNextLater,
    toggleStep: toggleStep,
    stepProgress: stepProgress,
    markChanged: markChanged,
    clearChanged: clearChanged,
    addBlock: addBlock,
    removeBlock: removeBlock,
    replaceBlock: replaceBlock,
    timerRemaining: timerRemaining
  };
});
