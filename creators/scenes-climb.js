/* Scene "climb": a scroll up the whole Journey, from Base camp to the peak.
   The map is Figma "Milestones 2, Full climb, 12 badges (scroll view)"
   (2624:5324, 393 x 2300), rebuilt as one tall layer. It scrolls under the
   layers the app keeps in place: the status bar, the header with the sky fade
   behind it, and the tab bar. The header and the status bar change colour
   where the app changes them (journey_tab.dart: white on the night sky, ink
   on the day sky). Like the other scenes it is a pure function of t. Needs
   scenes.js first. */
(function () {
  'use strict';
  const G = window.GUIDE;
  const { el, img, txt, seg, asset, FONT } = G.util;
  const { phone, captions, milestone, stepLabel, tabBar } = G.parts;

  const MAP_H = 2300;
  const SCREEN_H = 852;
  const BOTTOM = MAP_H - SCREEN_H; // scroll offset with Base camp in view

  // Timeline (seconds): hold at Base camp, scroll to the peak, hold.
  const T_UP = 0.8;
  const T_TOP = 6.6;

  // ── Words: the app's own strings (en.dart, de.dart, formats.dart) ──────────
  const W = {
    en: {
      // No-break spaces keep each number on the line of its noun.
      cap: 'The Journey has 12 badges, from 10 to 1,000 push-ups a day.',
      badge: { rookie: 'Rookie', squire: 'Squire', fighter: 'Fighter', warrior: 'Warrior', knight: 'Knight', centurion: 'Centurion', gladiator: 'Gladiator', champion: 'Champion', spartan: 'Spartan', legend: 'Legend', titan: 'Titan', emperor: 'Emperor' },
      stage: { base: 'Base camp', ridge: 'The ridge', clouds: 'Above the clouds', stars: 'Among the stars' },
      // journey_done_on 'Earned @date', formatShortDate: "Oct 29".
      earned: (day) => `Earned Oct ${day}`,
      thousands: ',',
    },
    de: {
      cap: 'Der Aufstieg hat 12 Abzeichen, von 10 bis 1.000 Liegestütze am Tag.',
      badge: { rookie: 'Neuling', squire: 'Knappe', fighter: 'Kämpfer', warrior: 'Krieger', knight: 'Ritter', centurion: 'Zenturio', gladiator: 'Gladiator', champion: 'Champion', spartan: 'Spartaner', legend: 'Legende', titan: 'Titan', emperor: 'Kaiser' },
      stage: { base: 'Basislager', ridge: 'Der Grat', clouds: 'Über den Wolken', stars: 'Zwischen den Sternen' },
      // journey_done_on 'Geschafft am @date', formatShortDate: "29. Okt.".
      earned: (day) => `Geschafft am ${day}. Okt.`,
      thousands: '.',
    },
  };
  // formatCount: "1,000" / "1.000".
  const count = (n, sep) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, sep);

  /* The app's scroll curve, Curves.easeInOut = cubic-bezier(0.42, 0, 0.58, 1). */
  function cubicBezier(x1, y1, x2, y2) {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
    const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    const X = (u) => ((ax * u + bx) * u + cx) * u;
    const Y = (u) => ((ay * u + by) * u + cy) * u;
    return (x) => {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      let lo = 0, hi = 1, u = x;
      for (let i = 0; i < 48; i++) {
        if (X(u) < x) lo = u; else hi = u;
        u = (lo + hi) / 2;
      }
      return Y(u);
    };
  }
  const scrollCurve = cubicBezier(0.42, 0, 0.58, 1);

  // ── The map, at Figma points (frame 2624:5324) ─────────────────────────────
  // Stars: left, top, size.
  const STARS = [
    [359.1, 329.82, 1.5], [207.76, 360.28, 3.323], [297.71, 630.23, 3.388], [266.38, 394.42, 3.542],
    [21.02, 629.77, 3.245], [314.89, 203.36, 3.806], [354.52, 599.25, 3.808], [354.25, 392.91, 3.78],
    [129.58, 225.96, 3.593], [115, 822.32, 2.571], [342.36, 154.55, 3.323], [284.43, 430.3, 2.902],
    [21.4, 387.75, 3.772], [360.5, 501.29, 3.161], [66, 366, 2.514], [336.35, 576.67, 2.331],
    [264.56, 765.89, 3.766], [201.33, 493.76, 3.086], [154.72, 648.26, 3.849], [179.73, 361.26, 2.967],
    [342.25, 194.42, 3.487], [330.65, 226.71, 1.694], [85.8, 590.6, 3.991], [274.24, 214.72, 2.643],
    [347.32, 782.77, 3.711], [193.41, 117.97, 3.403], [0.62, 578.8, 1.69], [319.85, 632.52, 3.353],
    [28, 452, 3.705], [190.81, 112.26, 1.796], [359.63, 125.96, 3.092], [377.81, 539.61, 1.97],
    [86.88, 268.79, 2.166], [300.08, 642.53, 1.631], [12.77, 193.83, 2.745], [268.27, 788.7, 1.827],
    [335.93, 864.48, 3.708], [163.64, 298.64, 3.412], [284.34, 288.41, 3.706], [260.92, 377.09, 3.717],
    [302.66, 661.15, 3.337], [121.57, 858.97, 1.997], [340.15, 807.92, 3.081], [52.8, 488.06, 3.113],
    [368.85, 476.37, 3.429], [64.78, 613.59, 2.617],
  ];
  // Clouds (the band on the stage 3 boundary), then the wisps on the night sky.
  const CLOUDS = [
    ['cloud_0', -50, 1023, 196, 84], ['cloud_1', 90, 1053, 168, 72], ['cloud_2', 240, 1018, 189, 81],
    ['cloud_3', -20, 1098, 154, 66], ['cloud_4', 180, 1113, 161, 69], ['cloud_5', 300, 1083, 126, 54],
    ['cloud_6', 40, 1143, 112, 48], ['cloud_7', 270, 1163, 105, 45],
    ['wisp_0', -30, 443, 98, 42], ['wisp_1', 280, 603, 84, 36], ['wisp_2', 200, 853, 77, 33],
  ];
  /* Badges top to bottom, in the frame's layer order, with their labels and
     the stage label that follows them. Labels stand 12 pt beside the tile:
     right of it from `edge` (its left edge), or left of it up to `edge`
     (alignEnd). */
  const BADGES = [
    { rank: 'emperor', v: 1000, x: 164, y: 201, state: 'locked', dark: true, label: { edge: 240, top: 223 }, stage: 'stars' },
    { rank: 'titan', v: 750, x: 98, y: 351, state: 'locked', dark: true, label: { edge: 174, top: 373 } },
    { rank: 'legend', v: 500, x: 238, y: 511, state: 'locked', dark: true, label: { alignEnd: true, edge: 226, top: 533 } },
    { rank: 'spartan', v: 300, x: 88, y: 671, state: 'locked', label: { edge: 164, top: 693 } },
    { rank: 'champion', v: 200, x: 230, y: 831, state: 'locked', label: { alignEnd: true, edge: 218, top: 853 }, stage: 'clouds' },
    { rank: 'gladiator', v: 150, x: 98, y: 991, state: 'locked', label: { edge: 174, top: 1013 } },
    { rank: 'warrior', v: 50, x: 224, y: 1459, state: 'next', card: true },
    { rank: 'knight', v: 75, x: 86, y: 1311, state: 'locked', label: { edge: 162, top: 1333 } },
    { rank: 'centurion', v: 100, x: 238, y: 1151, state: 'locked', label: { alignEnd: true, edge: 226, top: 1173 }, stage: 'ridge' },
    { rank: 'fighter', v: 30, x: 98, y: 1631, state: 'done', flag: true, earned: 29, label: { edge: 174, top: 1644 } },
    { rank: 'squire', v: 20, x: 258, y: 1791, state: 'done', earned: 22, label: { alignEnd: true, edge: 246, top: 1804 } },
    { rank: 'rookie', v: 10, x: 164, y: 1951, state: 'done', earned: 18, label: { edge: 240, top: 1964 }, stage: 'base' },
  ];

  /* Figma "Stage": a pill that hugs its text, at the outer edge of its row
     (24 pt in) or centred on the trailhead. */
  function stagePill(parent, text, place) {
    const night = place.night;
    const pos = place.align === 'right' ? `right:${393 - place.x}px;`
      : place.align === 'center' ? `left:${place.x}px;transform:translateX(-50%);`
      : `left:${place.x}px;`;
    return el('div', `position:absolute;${pos}top:${place.top}px;padding:6px 12px;border-radius:999px;` +
      `background:${night ? '#918EDB' : 'rgba(255,255,255,.8)'};border:1px solid ${night ? 'rgba(255,255,255,.3)' : '#fff'};` +
      txt(11, 700, night ? 'rgba(255,255,255,.9)' : '#5C48C8', 14), parent, text);
  }
  const STAGE_PLACE = {
    stars: { align: 'right', x: 369, top: 597, night: true },
    clouds: { align: 'left', x: 24, top: 1077 },
    ridge: { align: 'right', x: 369, top: 1565 },
    base: { align: 'center', x: 196, top: 2054 },
  };

  function buildMap(scr, lang) {
    const L = G.strings[lang], Wl = W[lang];
    const map = el('div', `position:absolute;left:0;top:0;width:393px;height:${MAP_H}px;` +
      'background:linear-gradient(180deg,#17153F 0%,#2E2675 20%,#3E35A0 27%,#C2D3FF 30.5%,#CDDBFF 36%,#D6E2FF 50%,#ECE7FF 57%,#F1ECFF 80%,#FBF3EF 100%)', scr);
    STARS.forEach(([x, y, d], i) => img(map, `climb/star_${String(i).padStart(2, '0')}.svg`, x, y, d, d));
    img(map, 'climb/moon.svg', 318, 128.9, 39.8955, 39.0996);
    img(map, 'climb/peaks_above_clouds.svg', 0, 943, 393, 170);
    img(map, 'journey/ridge_far.svg', 0, 1084, 393, 420);
    img(map, 'journey/ridge_near.svg', 0, 1324, 393, 300);
    // The trails' strokes overflow their boxes (Figma insets).
    const t1 = el('div', 'position:absolute;left:130.01px;top:1575.72px;width:161.005px;height:494.07px', map);
    el('img', 'position:absolute;top:-0.61%;left:-1.86%;width:103.72%;height:101.22%;display:block', t1).src = asset('climb/trail_climbed.svg');
    const t2 = el('div', 'position:absolute;left:118.08px;top:234.56px;width:152.022px;height:1340.93px', map);
    el('img', 'position:absolute;top:-0.22%;left:-1.97%;width:103.93%;height:100.44%;display:block', t2).src = asset('climb/trail_ahead.svg');
    // Today: the dot and the count beside it (42 push-ups).
    img(map, 'journey/today_dot.svg', 188.55, 1551.93, 44, 44);
    const bubble = el('div', 'position:absolute;left:129.55px;top:1551.93px;display:flex;align-items:center;filter:drop-shadow(0 2px 3px rgba(0,0,0,.14))', map);
    const pill = el('div', 'background:#fff;border-radius:13px;padding:4px 8.25px 4px 9.75px;display:flex;align-items:center;gap:5px;margin-right:-1px', bubble);
    el('img', 'width:16px;height:8px;display:block', pill).src = asset('journey/dumbbell.svg');
    el('div', txt(15, 590, '#1F2937', 18), pill, '42');
    el('img', 'width:6px;height:10px;display:block', bubble).src = asset('journey/tail.svg');
    for (const [name, x, y, w, h] of CLOUDS) img(map, `climb/${name}.svg`, x, y, w, h);
    // Badges, labels, stage labels and the current card.
    for (const b of BADGES) {
      milestone(map, b.rank, b.state, b.x, b.y, count(b.v, Wl.thousands), { flag: !!b.flag });
      if (b.card) {
        // Figma "Journey / Current Card", left of the badge you are working towards.
        const card = el('div', 'position:absolute;left:24px;top:1428px;padding:12px 14px;border-radius:18px;background:#fff;display:flex;flex-direction:column;gap:8px;filter:drop-shadow(0 4px 7px rgba(31,41,55,.07))', map);
        const copy = el('div', 'display:flex;flex-direction:column;gap:1px', card);
        el('div', txt(17, 590, '#1F2937', 22, -0.2), copy, Wl.badge.warrior);
        el('div', txt(13, 400, '#6B7280', 18, -0.1), copy, L.moreToday);
        el('div', `background:#7448F0;border-radius:999px;padding:7px 14px;text-align:center;${txt(13, 590, '#fff', 18)}`, card, L.doPushUps);
      } else {
        const done = b.state === 'done';
        const lab = stepLabel(map, Wl.badge[b.rank], done ? Wl.earned(b.earned) : null, { ...b.label, done });
        // Steps ahead on the night sky: a light title.
        if (b.dark) lab.box.firstChild.style.color = 'rgba(255,255,255,.92)';
      }
      if (b.stage) stagePill(map, Wl.stage[b.stage], STAGE_PLACE[b.stage]);
    }
    return map;
  }

  // The sky gradient's stops on the map (the frame's, the same as the app's
  // JourneyGeometry.skyStops for a map 2300 pt tall).
  const SKY = [[0, '#17153F'], [460, '#2E2675'], [621, '#3E35A0'], [701.5, '#C2D3FF'], [828, '#CDDBFF'],
    [1150, '#D6E2FF'], [1311, '#ECE7FF'], [1840, '#F1ECFF'], [MAP_H, '#FBF3EF']];
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  /* The sky's colour at map height y, as "r,g,b" (journey_tab.dart _skyAt). */
  function skyAt(y) {
    const v = Math.min(MAP_H, Math.max(0, y));
    for (let i = 1; i < SKY.length; i++) {
      if (v <= SKY[i][0]) {
        const [y0, c0] = SKY[i - 1], [y1, c1] = SKY[i];
        const f = y1 === y0 ? 1 : (v - y0) / (y1 - y0);
        const a = rgb(c0), b = rgb(c1);
        return a.map((c, k) => (c + (b[k] - c) * f).toFixed(1)).join(',');
      }
    }
    return rgb(SKY[SKY.length - 1][1]).join(',');
  }

  /* The fixed layers: the sky fade behind the header, the status bar (Figma
     "iOS / Status Bar"), the header and the tab bar. The status bar and the
     header have a light and a dark look, as the app switches them. */
  function buildChrome(scr, L) {
    // journey_tab.dart: a soft fade of the sky behind the pinned header, so
    // the map scrolling under it doesn't collide with the title. It is the
    // status bar plus 96 pt tall and takes the sky's colours at the top of
    // the screen.
    const fade = el('div', 'position:absolute;left:0;top:0;width:393px;height:155px', scr);
    // The same status bar as the other scenes ("Status Bar / iPhone"), so the
    // time doesn't jump between scenes: ink on the day sky, white at night.
    const time = el('div', `position:absolute;left:24px;top:19.5px;${txt(15, 590, '#fff', 20)}`, scr, '9:41');
    void FONT;
    // Two copies with fixed styles, so each frame draws the same pixels
    // whatever was drawn before it.
    const indLight = img(scr, 'journey/system_indicators.svg', 291, 20.5, 78, 18, 'filter:brightness(0) invert(1)');
    const indDark = img(scr, 'journey/system_indicators.svg', 291, 20.5, 78, 18);
    const title = el('div', `position:absolute;left:24px;top:62px;${txt(28, 700, '#fff', 34, -0.3)}`, scr, L.journey);
    const step = el('div', `position:absolute;left:24px;top:98px;${txt(13, 400, '#fff', 18, -0.1)}`, scr, L.stepOf);
    tabBar(scr, L, 1);
    let shown = null;
    return (top) => {
      fade.style.background = `linear-gradient(180deg,rgb(${skyAt(top)}) 0%,rgb(${skyAt(top + 80)}) 72%,rgba(${skyAt(top + 120)},0) 100%)`;
      // The header sits on the night sky until the day starts (~660).
      const onDark = top + 120 < 660;
      if (onDark === shown) return;
      shown = onDark;
      // The night sky: white, as the frame draws it. The day sky: the app's
      // ink and grey (kInk, kGray), and the dark status bar in the Figma
      // file's ink #1F2937 (the frame's white indicators, toned down to the
      // same lightness).
      time.style.color = onDark ? '#fff' : '#1F2937';
      indLight.style.display = onDark ? 'block' : 'none';
      indDark.style.display = onDark ? 'none' : 'block';
      title.style.color = onDark ? '#fff' : '#1F2937';
      step.style.color = onDark ? 'rgba(255,255,255,.7)' : '#6B7280';
    };
  }

  G.scenes = G.scenes || {};
  G.scenes.climb = {
    dur: 8.0,
    build(stage, lang, opts = {}) {
      const L = G.strings[lang];
      const P = phone(stage, opts.x ?? 113.4, opts.y ?? 226, opts.scale ?? 0.795);
      const map = buildMap(P.screen, lang);
      const setChrome = buildChrome(P.screen, L);
      P.island();
      const capR = opts.captions === false ? () => {} : captions(stage, [{ t0: 0.15, t1: null, text: W[lang].cap }]);
      return (t) => {
        capR(t);
        // Map y at the top edge of the screen: Base camp in view, then the peak.
        const top = BOTTOM * (1 - scrollCurve(seg(t, T_UP, T_TOP)));
        map.style.transform = `translateY(${(-top).toFixed(3)}px)`;
        setChrome(top);
      };
    },
  };
})();
