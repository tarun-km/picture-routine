const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../src/model.js');
const S = require('../src/strings.js');
const R = require('../src/routines.js');
const { P, CHOICES } = require('../src/pictures.js');

const MON = new Date(2026, 11, 28); // a Monday
const block = (id, time, extra = {}) => ({ id, key: null, title: id, pic: 'dot', photo: null, sound: null, time, len: 30, days: [...M.ALL_DAYS], steps: [], ...extra });
const steps = (...ids) => ids.map((id) => ({ id, title: id, pic: 'dot', mins: null }));
const plan = () => [block('tea', '16:00'), block('wash', '07:00', { steps: steps('a', 'b') }), block('eat', '07:30')];
const names = (list) => list.map((b) => b.id);

test('times: only real HH:MM is accepted', () => {
  assert.equal(M.parseTime('07:30'), 450);
  for (const bad of ['24:00', '7.30', '', null, '12:60']) assert.equal(M.parseTime(bad), null);
  assert.equal(M.toHHMM(425), '07:05');
});

test('the day list is in time order and only has that weekday', () => {
  const p = [...plan(), block('sunday', '06:00', { days: [0] })];
  assert.deepEqual(names(M.dayList(p, {}, MON)), ['wash', 'eat', 'tea']);
  assert.equal(M.dayList(p, {}, M.addDays(MON, 6))[0].id, 'sunday');
});

test('now ends when the time is over, so an old activity is not shown all night', () => {
  const list = M.dayList(plan(), {}, MON);
  assert.equal(M.split(list, 6 * 60).now, null);
  assert.equal(M.split(list, 7 * 60).now.id, 'wash');
  assert.equal(M.split(list, 7 * 60 + 30).now.id, 'eat');
  const gap = M.split(list, 10 * 60);
  assert.equal(gap.now, null);
  assert.equal(gap.next.id, 'tea');
  assert.deepEqual(names(gap.earlier), ['wash', 'eat']);
  const night = M.split(list, 23 * 60);
  assert.equal(night.now, null);
  assert.equal(night.next, null);
});

test('now ends early when every step is done', () => {
  const list = M.dayList(plan(), {}, MON);
  assert.equal(M.split(list, 425, { wash: ['a'] }).now.id, 'wash');
  const s = M.split(list, 425, { wash: ['a', 'b'] });
  assert.equal(s.now, null);
  assert.equal(s.next.id, 'eat');
});

test('every item of the day is in exactly one group', () => {
  const changes = M.setChange({}, MON, 'eat', { type: 'cancelled', reason: 'other' });
  const list = M.dayList(plan(), changes, MON);
  for (let m = 0; m < 1440; m += 7) {
    const s = M.split(list, m);
    assert.deepEqual(names([s.now, s.next, ...s.later, ...s.earlier].filter(Boolean)).sort(), ['eat', 'tea', 'wash']);
  }
});

test('progress: an activity without steps counts as one step', () => {
  assert.deepEqual(M.progress(block('x', '10:00'), []), { done: 0, total: 1, complete: false, nextIndex: 0 });
  assert.equal(M.progress(block('x', '10:00'), ['x']).complete, true);
  assert.equal(M.progress(plan()[1], ['a']).nextIndex, 1);
  assert.equal(M.progress(plan()[1], ['b']).nextIndex, 0);
});

test('a cancelled activity stays visible but is never now or next', () => {
  const changes = M.setChange({}, MON, 'eat', { type: 'cancelled', reason: 'unwell' });
  const s = M.split(M.dayList(plan(), changes, MON), 420);
  assert.equal(s.next.id, 'tea');
  assert.equal(s.later[0].id, 'eat');
  assert.equal(s.later[0].cancelled, true);
});

test('a replaced activity keeps the old one for the before-and-after picture', () => {
  const changes = M.setChange({}, MON, 'wash', { type: 'replaced', title: 'Game', pic: 'game', reason: 'rain' });
  const b = M.dayList(plan(), changes, MON)[0];
  assert.deepEqual([b.title, b.planned.title, b.steps.length, b.change.seen], ['Game', 'wash', 0, false]);
});

test('a change is only for its own date and can be removed', () => {
  const changes = M.setChange({}, MON, 'tea', { type: 'moved', time: '06:00', reason: 'late' });
  assert.equal(M.dayList(plan(), changes, MON)[0].id, 'tea');
  assert.equal(M.dayList(plan(), changes, M.addDays(MON, 1))[2].id, 'tea');
  assert.equal(M.dayList(plan(), M.setChange(changes, MON, 'tea', null), MON)[2].id, 'tea');
});

test('running late moves only what has not started, twice if asked, and keeps other changes', () => {
  let c = M.setChange({}, MON, 'tea', { type: 'replaced', title: 'Juice', pic: 'glass', reason: 'closed' });
  c = M.runLate(plan(), c, MON, 425, 15);
  c = M.runLate(plan(), c, MON, 425, 10);
  const list = M.dayList(plan(), c, MON);
  assert.deepEqual(list.map((b) => b.time), ['07:00', '07:55', '16:25']);
  assert.equal(list[2].title, 'Juice');
  assert.equal(list[2].change.reason, 'closed');
  assert.equal(list[1].change.reason, 'late');
});

test('running late refuses to go past midnight or to move nothing', () => {
  assert.equal(M.runLate([block('x', '23:30')], {}, MON, 600, 30), null);
  assert.equal(M.runLate(plan(), {}, MON, 1000, 10), null);
});

test('the warning comes only in the last five minutes', () => {
  const next = block('x', '10:00');
  assert.deepEqual([594, 595, 599, 600].map((m) => M.warning(next, m)), [null, 5, 1, null]);
  assert.equal(M.warning(null, 0), null);
});

test('ticks from past days are dropped', () => {
  assert.deepEqual(Object.keys(M.prune({ '2026-12-27': {}, '2026-12-28': {}, '2026-12-29': {} }, MON)), ['2026-12-28', '2026-12-29']);
});

test('a plan file survives sending and opening', () => {
  const p = R.demoPlan();
  p[0].photo = 'data:image/jpeg;base64,AAAA';
  p[0].steps[0].sound = 'data:audio/webm;codecs=opus;base64,AAAA';
  p[1].title = '<b>"நாஷ்டா"</b>';
  const got = M.readFile(M.writeFile(p, 'x')).plan;
  const strip = (list) => list.map(({ id, steps: st, ...b }) => ({ ...b, steps: st.map(({ id: _, ...s }) => s) }));
  assert.deepEqual(strip(got), strip(p));
  const ids = got.flatMap((b) => [b.id, ...b.steps.map((s) => s.id)]);
  assert.equal(new Set(ids).size, ids.length);
});

test('a broken or hostile file cannot get in', () => {
  for (const bad of ['', '{', 'null', '[]', '{"app":"other"}', '{"app":"picture-routine","plan":[]}', '{"app":"picture-routine","plan":[null,3,{"title":"x"}]}']) {
    assert.equal(M.readFile(bad), null, bad);
  }
  const got = M.readFile(JSON.stringify({ app: 'picture-routine', plan: [{
    id: '"><img>', title: 'x', time: '9:00', pic: '"><script>', photo: 'https://evil.example/x.png', sound: 'javascript:1', days: [9], len: 1e9,
    steps: [{ title: 's', mins: -4, photo: 'data:image/svg+xml;base64,AAAA' }, null],
  }] })).plan[0];
  assert.match(got.id, /^x[a-z0-9]+$/);
  assert.deepEqual([got.pic, got.photo, got.sound, got.days.length, got.len, got.time], ['dot', null, null, 7, 30, '09:00']);
  assert.deepEqual([got.steps.length, got.steps[0].mins, got.steps[0].photo], [1, null, null]);
});

test('timer never goes below zero', () => {
  assert.equal(M.secondsLeft(61000, 1000), 60);
  assert.equal(M.secondsLeft(1000, 9000), 0);
});

test('every language has every text, with the same placeholders', () => {
  const holes = (s) => (s.match(/\{[a-z]\}/g) || []).sort().join();
  for (const [lang, table] of Object.entries(S.TEXT)) {
    for (const [key, en] of Object.entries(S.TEXT.en)) {
      assert.ok(table[key] && table[key].trim(), `${lang} ${key}`);
      assert.equal(holes(table[key]), holes(en), `${lang} ${key}`);
      assert.ok(!table[key].includes('|'), `${lang} ${key}`);
    }
  }
  assert.equal(S.t('hi', 'mins', { n: 5 }), '5 मिनट');
});

test('every text and picture that the code names exists', () => {
  const fs = require('node:fs');
  const app = fs.readFileSync(require.resolve('../src/app.js'), 'utf8');
  for (const m of app.matchAll(/\b[tT]\('([A-Za-z_0-9]+)'/g)) assert.ok(S.TEXT.en[m[1]], m[1]);
  for (const m of app.matchAll(/\b(?:btn|link)\('[^']+', '([a-z]+)', '([A-Za-z]+)'/g)) { assert.ok(P[m[1]], m[1]); assert.ok(S.TEXT.en[m[2]], m[2]); }
  for (const r of M.REASONS) assert.ok(S.TEXT.en[`rs_${r}`]);
  for (const c of CHOICES) assert.ok(P[c], c);
  for (const [k, pic, time, , st] of Object.values(R.R)) {
    assert.ok(S.TEXT.en[k] && P[pic] && M.parseTime(time) !== null, k);
    for (const [sk, sp] of st) assert.ok(S.TEXT.en[sk] && P[sp], sk);
  }
});
