// Simple line drawings made for this project (MIT). 48 x 48, drawn with the current text colour.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Pictures = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const P = {
    dot: '<circle cx="24" cy="24" r="9"/>',
    sun: '<circle cx="24" cy="24" r="8"/><path d="M24 6v5M24 37v5M6 24h5M37 24h5M11 11l4 4M33 33l4 4M37 11l-4 4M15 33l-4 4"/>',
    moon: '<path d="M38 29A16 16 0 1 1 20 9a13 13 0 0 0 18 20z"/>',
    bed: '<path d="M6 12v26M6 32h36v6M42 32v-5a6 6 0 0 0-6-6H20v11"/><circle cx="13" cy="25" r="4"/>',
    toilet: '<path d="M13 6h10v14H13zM11 20h26c0 8-5 12-11 12h-4c-6 0-9-4-9-12M19 32l-2 10h15l-2-10"/>',
    brush: '<path d="M6 30h36v5H6zM8 30V20h14v10M12 20v10M17 20v10"/><path d="M8 14c4-4 9 2 13-2"/>',
    tap: '<path d="M8 14h20a8 8 0 0 1 8 8v3h-8v-3H8zM18 14V8M12 8h12"/><path d="M32 31c-3 4-4 6-4 8a4 4 0 0 0 8 0c0-2-1-4-4-8z"/>',
    face: '<circle cx="24" cy="25" r="15"/><path d="M18 22v2M30 22v2M18 31c4 3 8 3 12 0M10 20c6 0 11-3 13-9 3 6 8 9 15 9"/>',
    bucket: '<path d="M9 18h30l-4 24H13zM9 18a15 12 0 0 1 30 0M15 26c3-3 6 3 9 0s6 3 9 0"/>',
    soap: '<rect x="7" y="25" width="34" height="15" rx="7"/><path d="M16 32h16"/><circle cx="17" cy="15" r="4"/><circle cx="28" cy="11" r="3"/><circle cx="32" cy="18" r="2"/>',
    towel: '<path d="M6 10h36M12 10v30h24V10M12 32h24M12 36h24"/>',
    shirt: '<path d="M17 7L5 14l4 9 5-2v21h20V21l5 2 4-9-12-7c-2 5-12 5-14 0z"/>',
    shoes: '<path d="M6 18v16h36v-3c0-5-8-5-13-9l-5-6c-4 5-10 6-18 2zM6 30h36M26 22l-3 3M30 25l-3 3"/>',
    comb: '<path d="M6 14h36v8H6zM9 22v13M15 22v13M21 22v13M27 22v13M33 22v13M39 22v13"/>',
    plate: '<circle cx="25" cy="24" r="12"/><circle cx="25" cy="24" r="6"/><path d="M5 8v8a3 3 0 0 0 6 0V8M8 8v32M43 8c-4 4-4 12 0 16v16"/>',
    glass: '<path d="M12 7h24l-3 35H15zM13 20h22"/>',
    cup: '<path d="M8 18h26v12a10 10 0 0 1-10 10h-6A10 10 0 0 1 8 30zM34 21h3a5 5 0 0 1 0 11h-3M16 6c-3 3 3 4 0 7M25 6c-3 3 3 4 0 7"/>',
    pan: '<path d="M6 17h26v13a8 8 0 0 1-8 8H14a8 8 0 0 1-8-8zM32 21h12M4 43h30M14 11V7M23 11V7"/>',
    sink: '<path d="M5 25h38l-3 15H8zM30 25V12a5 5 0 0 0-10 0v3"/><path d="M20 19v2"/>',
    bag: '<path d="M10 42V20a14 14 0 0 1 28 0v22zM18 8V6a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v2M16 28h16v14M16 28v14M20 17h8"/>',
    lock: '<rect x="9" y="21" width="30" height="21" rx="4"/><path d="M15 21v-6a9 9 0 0 1 18 0v6M24 29v6"/>',
    door: '<path d="M11 42V6h26v36M5 42h38"/><path d="M30 24v2"/>',
    bus: '<rect x="6" y="9" width="36" height="26" rx="5"/><path d="M6 23h36M18 9v14M30 9v14M11 29h3M34 29h3"/><circle cx="15" cy="38" r="4"/><circle cx="33" cy="38" r="4"/>',
    school: '<path d="M24 6l18 12v24H6V18zM19 42V31h10v11M12 24h4M32 24h4"/><circle cx="24" cy="20" r="3"/>',
    book: '<path d="M24 12c-5-4-12-4-18-2v28c6-2 13-2 18 2 5-4 12-4 18-2V10c-6-2-13-2-18 2zM24 12v28"/>',
    home: '<path d="M5 24L24 7l19 17M10 20v22h28V20M20 42V30h8v12"/>',
    tree: '<path d="M24 44V26M24 34l7-6M24 6c-9 0-15 6-15 13 0 6 5 10 11 10h8c6 0 11-4 11-10 0-7-6-13-15-13z"/>',
    walk: '<circle cx="27" cy="8" r="4"/><path d="M26 16l-3 13 8 6 2 9M23 29l-4 7-6 6M26 17l-9 4-3 7M27 19l5 6 6 1"/>',
    music: '<path d="M17 36V11l22-5v25"/><circle cx="12" cy="36" r="5"/><circle cx="34" cy="31" r="5"/>',
    tv: '<rect x="5" y="9" width="38" height="25" rx="3"/><path d="M16 42h16M24 34v8"/>',
    broom: '<path d="M37 5L25 21M19 18l12 9M19 18c-3 8-7 12-13 14l16 11c5-4 8-9 9-16M14 34l4-5M20 38l4-5"/>',
    shop: '<path d="M4 8h6l5 23h22l5-16H12"/><circle cx="18" cy="38" r="3"/><circle cx="34" cy="38" r="3"/>',
    phone: '<rect x="13" y="4" width="22" height="40" rx="5"/><path d="M21 38h6"/>',
    people: '<circle cx="16" cy="15" r="6"/><circle cx="34" cy="17" r="5"/><path d="M5 40c0-9 4-14 11-14s11 5 11 14M31 27c8-1 12 4 12 12"/>',
    clinic: '<rect x="7" y="9" width="34" height="33" rx="5"/><path d="M24 17v17M15.500 25.500h17"/>',
    game: '<rect x="5" y="15" width="38" height="20" rx="10"/><path d="M15 21v8M11 25h8M31 22v1M35 28v1"/>',
    light: '<path d="M18 33c0-5-6-8-6-16a12 12 0 0 1 24 0c0 8-6 11-6 16zM18 39h12M21 44h6"/>',
    rain: '<path d="M14 29a9 9 0 1 1 2-18 11 11 0 0 1 20 5 7 7 0 0 1-1 13zM15 35l-2 6M25 35l-2 6M35 35l-2 6"/>',
    // controls
    speak: '<path d="M7 18v12h8l11 9V9L15 18zM32 17c4 4 4 10 0 14M37 11c8 7 8 19 0 26"/>',
    check: '<path d="M8 25l11 11 21-24"/>',
    back: '<path d="M29 9L14 24l15 15"/>',
    go: '<path d="M19 9l15 15-15 15"/>',
    edit: '<path d="M8 40l3-10L32 9l7 7-21 21zM28 13l7 7"/>',
    change: '<path d="M8 17h30l-8-9M40 31H10l8 9"/>',
    clock: '<circle cx="24" cy="24" r="18"/><path d="M24 13v11l8 5"/>',
    no: '<circle cx="24" cy="24" r="18"/><path d="M12 12l24 24"/>',
    mic: '<rect x="17" y="5" width="14" height="23" rx="7"/><path d="M10 22a14 14 0 0 0 28 0M24 36v7"/>',
    stop: '<rect x="12" y="12" width="24" height="24" rx="4"/>',
    photo: '<rect x="5" y="12" width="38" height="28" rx="5"/><circle cx="24" cy="26" r="8"/><path d="M16 12l3-5h10l3 5"/>',
    plus: '<path d="M24 8v32M8 24h32"/>',
    trash: '<path d="M8 13h32M18 13V7h12v6M12 13l2 29h20l2-29M20 21v13M28 21v13"/>',
    up: '<path d="M9 30l15-15 15 15"/>',
    down: '<path d="M9 18l15 15 15-15"/>',
    print: '<path d="M13 17V6h22v11M13 35H6V17h36v18h-7M13 28h22v14H13z"/>',
    send: '<path d="M24 31V6M14 15L24 6l10 9M9 26v16h30V26"/>',
    open: '<path d="M24 6v25M14 22l10 9 10-9M9 30v12h30V30"/>',
    settings: '<path d="M6 14h22M36 14h6M6 34h6M20 34h22"/><circle cx="32" cy="14" r="4"/><circle cx="16" cy="34" r="4"/>',
  };
  // Pictures a caregiver can choose for a step or activity.
  const CHOICES = ['sun', 'bed', 'toilet', 'brush', 'tap', 'face', 'bucket', 'soap', 'towel', 'shirt', 'comb', 'shoes', 'plate',
    'glass', 'cup', 'pan', 'sink', 'bag', 'lock', 'door', 'bus', 'school', 'book', 'home', 'tree', 'walk', 'music', 'tv', 'game',
    'broom', 'shop', 'phone', 'people', 'clinic', 'light', 'rain', 'moon', 'dot'];
  const svg = (name) => `<svg class="i" viewBox="0 0 48 48" aria-hidden="true" focusable="false">${P[name] || P.dot}</svg>`;
  return { P, CHOICES, svg };
});
