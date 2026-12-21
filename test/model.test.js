// Run with: node --test test/
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../src/model.js');
const I = require('../src/i18n.js');

const block = (title, start, steps) => M.makeBlock({ title, start, steps: (steps || []).map((s) => ({ text: s })) });

test('parseTime accepts HH:MM and rejects bad input', () => {
  assert.equal(M.parseTime('07:30'), 450);
  assert.equal(M.parseTime('7:05'), 425);
  assert.equal(M.parseTime('24:00'), null);
  assert.equal(M.parseTime('7.30'), null);
  assert.equal(M.parseTime(''), null);
});

test('makeBlock trims text and clamps timer minutes', () => {
  const b = M.makeBlock({ title: '  Breakfast ', start: '07:30', minutes: 999 });
  assert.equal(b.title, 'Breakfast');
  assert.equal(b.minutes, 240);
  assert.equal(M.makeBlock({ title: 'x', start: '07:30' }).minutes, null);
});

test('validateBlock reports a missing title and a bad time', () => {
  assert.deepEqual(M.validateBlock(M.makeBlock({ title: '', start: 'nope' })), ['title', 'start']);
  assert.deepEqual(M.validateBlock(block('Tea', '16:00')), []);
});

test('sortBlocks orders by start time and keeps equal times in order', () => {
  const sorted = M.sortBlocks([block('C', '09:00'), block('A', '07:00'), block('B', '07:00')]);
  assert.deepEqual(sorted.map((b) => b.title), ['A', 'B', 'C']);
});

test('nowNextLater: before the first block nothing is now', () => {
  const blocks = [block('Wash', '07:00'), block('Eat', '07:30'), block('Dress', '08:15')];
  const s = M.nowNextLater(blocks, 6 * 60);
  assert.equal(s.now, null);
  assert.equal(s.next.title, 'Wash');
  assert.equal(s.later.length, 2);
});

test('nowNextLater: during a block, now/next/later move on', () => {
  const blocks = [block('Wash', '07:00'), block('Eat', '07:30'), block('Dress', '08:15'), block('Leave', '08:45')];
  const s = M.nowNextLater(blocks, 7 * 60 + 40);
  assert.equal(s.now.title, 'Eat');
  assert.equal(s.next.title, 'Dress');
  assert.deepEqual(s.later.map((b) => b.title), ['Leave']);
});

test('nowNextLater: after the last block, nothing is next', () => {
  const s = M.nowNextLater([block('Wash', '07:00')], 23 * 60);
  assert.equal(s.now.title, 'Wash');
  assert.equal(s.next, null);
  assert.deepEqual(s.later, []);
});

test('toggleStep flips one step without changing the original', () => {
  const b = block('Brush', '07:00', ['Get brush', 'Add paste']);
  const id = b.steps[0].id;
  const once = M.toggleStep(b, id);
  assert.equal(once.steps[0].done, true);
  assert.equal(b.steps[0].done, false);
  assert.equal(M.toggleStep(once, id).steps[0].done, false);
});

test('stepProgress counts done steps and knows when complete', () => {
  let b = block('Brush', '07:00', ['a', 'b']);
  assert.deepEqual(M.stepProgress(b), { done: 0, total: 2, complete: false });
  b = M.toggleStep(M.toggleStep(b, b.steps[0].id), b.steps[1].id);
  assert.deepEqual(M.stepProgress(b), { done: 2, total: 2, complete: true });
  assert.equal(M.stepProgress(block('Empty', '07:00')).complete, false);
});

test('markChanged and clearChanged', () => {
  const b = block('Bath', '18:00');
  const c = M.markChanged(b, '  Bath moved to 19:00  ', null);
  assert.equal(c.changed.note, 'Bath moved to 19:00');
  assert.equal(M.clearChanged(c).changed, null);
});

test('add, remove and replace blocks keep the routine sorted', () => {
  let r = { name: 'Day', blocks: [block('Eat', '07:30')] };
  r = M.addBlock(r, block('Wash', '07:00'));
  assert.deepEqual(r.blocks.map((b) => b.title), ['Wash', 'Eat']);
  r = M.replaceBlock(r, Object.assign({}, r.blocks[0], { start: '09:00' }));
  assert.deepEqual(r.blocks.map((b) => b.title), ['Eat', 'Wash']);
  r = M.removeBlock(r, r.blocks[0].id);
  assert.deepEqual(r.blocks.map((b) => b.title), ['Wash']);
});

test('timerRemaining counts down and never goes negative', () => {
  assert.equal(M.timerRemaining(300, 1000, 1000), 300);
  assert.equal(M.timerRemaining(300, 1000, 61000), 240);
  assert.equal(M.timerRemaining(300, 1000, 9999999), 0);
});

test('every language has every English key', () => {
  const keys = Object.keys(I.LANGS.en);
  for (const code of Object.keys(I.LANGS)) {
    for (const k of keys) {
      assert.ok(I.LANGS[code][k] !== undefined && I.LANGS[code][k] !== '', `${code} is missing ${k}`);
    }
  }
});

test('t falls back to English for an unknown language or key', () => {
  assert.equal(I.t('xx', 'start'), I.LANGS.en.start);
  assert.equal(I.t('hi', 'start'), I.LANGS.hi.start);
});
