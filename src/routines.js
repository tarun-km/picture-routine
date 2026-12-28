// Ready-made routines and the example day. Words come from strings.js by key, so they follow the chosen language.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Routines = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  // name: [title key, picture, usual time, length in minutes, [[step key, picture, timer minutes]]]
  const R = {
    wash: ['r_wash', 'sun', '07:00', 30, [['s_getup', 'bed'], ['s_toilet', 'toilet'], ['s_brush', 'brush', 2], ['s_face', 'face']]],
    breakfast: ['r_breakfast', 'plate', '07:30', 45, [['s_hands', 'tap'], ['s_eat', 'plate'], ['s_water', 'glass'], ['s_sink', 'sink']]],
    bath: ['r_bath', 'bucket', '08:15', 40, [['s_fill', 'bucket'], ['s_soap', 'soap'], ['s_rinse', 'tap'], ['s_dry', 'towel'], ['s_clothes', 'shirt'], ['s_comb', 'comb']]],
    out: ['r_out', 'bus', '09:00', 210, [['s_bag', 'bag'], ['s_shoes', 'shoes'], ['s_lock', 'lock'], ['s_bus', 'bus']]],
    school: ['r_school', 'school', '08:30', 300, [['s_bag', 'bag'], ['s_shoes', 'shoes'], ['s_bus', 'bus']]],
    lunch: ['r_lunch', 'plate', '13:00', 45, [['s_hands', 'tap'], ['s_eat', 'plate'], ['s_sink', 'sink']]],
    rest: ['r_rest', 'bed', '14:00', 90, []],
    tea: ['r_tea', 'cup', '16:00', 40, [['s_cup', 'cup'], ['s_stove', 'people'], ['s_pour', 'pan'], ['s_cool', 'clock', 5], ['s_drink', 'cup']]],
    walk: ['r_walk', 'tree', '17:00', 45, [['s_shoes', 'shoes'], ['s_walk', 'walk'], ['s_home', 'home']]],
    music: ['r_music', 'music', '18:00', 60, []],
    clean: ['r_clean', 'broom', '10:00', 30, [['s_sweep', 'broom'], ['s_tidy', 'home']]],
    dinner: ['r_dinner', 'plate', '19:30', 60, [['s_hands', 'tap'], ['s_eat', 'plate'], ['s_sink', 'sink']]],
    night: ['r_night', 'moon', '21:00', 60, [['s_brush', 'brush', 2], ['s_nightclothes', 'shirt'], ['s_lights', 'light'], ['s_bed', 'bed']]],
  };
  const DEMO = ['wash', 'breakfast', 'bath', 'out', 'lunch', 'rest', 'tea', 'walk', 'music', 'dinner', 'night'];
  const item = (id, key, pic) => ({ id, key, title: '', pic, photo: null, sound: null });
  function make(name, prefix) {
    const [key, pic, time, len, steps] = R[name];
    return {
      ...item(prefix, key, pic), time, len, days: [0, 1, 2, 3, 4, 5, 6],
      steps: steps.map(([k, p, mins], i) => ({ ...item(`${prefix}_${i}`, k, p), mins: mins || null })),
    };
  }
  const demoPlan = () => DEMO.map((n) => make(n, `demo_${n}`));
  // Example change: the evening walk is swapped because of rain.
  const demoChange = () => ({ type: 'replaced', key: 'r_game', title: '', pic: 'game', photo: null, time: null, reason: 'rain', seen: false });
  return { R, make, demoPlan, demoChange };
});
