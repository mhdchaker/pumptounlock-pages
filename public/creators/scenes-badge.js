/* Scene: earning a badge. The celebration an Elite member gets for Warrior
   (50 push-ups in one day), the one with Share: BadgeEarnedScreen in
   lib/view/journey/journey_celebrations.dart. The layout is Figma "Milestones 7,
   Badge earned" (2624:5587) and its German twin "Meilensteine 7, Abzeichen
   geschafft" (2692:15341). The motion is the app's code, which matches the board
   "Celebration key frames, rank reveal" (2630:6792). The badge never spins or
   flips: only its scale, its opacity and its colour move. */
(function () {
  'use strict';
  const G = window.GUIDE;
  const { clamp, lerp, el, img, txt } = G.util;
  const { phone, captions, touch, statusBar } = G.parts;

  // ── Words: the app's own strings (en.dart, de.dart), keys in comments ──────
  const W = {
    en: {
      youreA: 'You’re a @name', // journey_youre_a
      inOneDay: '@count push-ups in one day.', // journey_in_one_day
      next: 'Next: @step', // journey_next
      cardTitle: '@name, @count a day', // journey_card_title
      badge: { warrior: 'Warrior', knight: 'Knight' }, // journey_badge_*
      keepClimbing: 'Keep climbing', // journey_keep_climbing
      share: 'Share', // journey_share
      turnOff: 'Turn off celebrations', // journey_turn_off_celebrations
      cap1: "Reach a badge's number in one day and it's yours.",
      cap2: 'Tap Share to show it to your friends.',
    },
    de: {
      youreA: 'Neues Abzeichen: @name',
      inOneDay: '@count Liegestütze an einem Tag.',
      next: 'Als Nächstes: @step',
      cardTitle: '@name, @count am Tag',
      badge: { warrior: 'Krieger', knight: 'Ritter' },
      keepClimbing: 'Weiter klettern',
      share: 'Teilen',
      turnOff: 'Feiern ausschalten',
      cap1: 'Schaffst du die Zahl eines Abzeichens an einem Tag, gehört es dir.',
      cap2: 'Mit „Teilen“ zeigst du es deinen Freunden.',
    },
  };
  const fill = (s, p) => s.replace(/@(\w+)/g, (_, k) => p[k]);

  // Measured in headless Chrome on this Mac against Figma's text widths: Chrome
  // draws the system font about +0.37 px a letter wider at 34 px and 0.43,
  // 0.23 and 0.08 px narrower at 17, 15 and 13 px, which looks like Apple's
  // tracking for each size. The app (Flutter) and Figma draw SF Pro without
  // it, so it is taken out again here and the words get Figma's widths.
  // Emptying TRACK turns this off.
  const TRACK = { 13: 0.08, 15: 0.23, 17: 0.43, 34: -0.37 };
  const tx = (size, weight, color, lh, ls = 0) => txt(size, weight, color, lh, +(ls + (TRACK[size] || 0)).toFixed(2));

  // ── Flutter's curves (animation/curves.dart), solved the way Cubic solves
  //    them: bisection on x to within 0.001. The result is not clamped, so
  //    easeOutBack overshoots as it does in the app. ───────────────────────────
  function cubic(a, b, c, d) {
    const f = (p, q, m) => 3 * p * (1 - m) * (1 - m) * m + 3 * q * (1 - m) * m * m + m * m * m;
    return (t) => {
      if (t <= 0) return 0;
      if (t >= 1) return 1;
      let lo = 0, hi = 1;
      for (let i = 0; i < 64; i++) {
        const m = (lo + hi) / 2, x = f(a, c, m);
        if (Math.abs(t - x) < 0.001) return f(b, d, m);
        if (x < t) lo = m; else hi = m;
      }
      return f(b, d, (lo + hi) / 2);
    };
  }
  const C = {
    linear: (x) => x,
    easeIn: cubic(0.42, 0, 1, 1),
    easeOut: cubic(0, 0, 0.58, 1),
    easeInOut: cubic(0.42, 0, 0.58, 1),
    easeOutBack: cubic(0.175, 0.885, 0.32, 1.275),
  };
  // _seg in journey_celebrations.dart: progress of t through a..b on a curve.
  const seg = (t, a, b, curve = C.linear) => curve(clamp((t - a) / (b - a)));

  // ── _stepConfetti: the app's 19 pieces, with the start offsets and drift of
  //    Figma's key frames. The list is fixed, so every frame is the same on
  //    every run. Strips: box left, top, width, height (the turned strip's
  //    bounds); strip width, height; colour; angle (rad, clockwise); start x, y
  //    (the offset at the burst, from behind the badge); drift x; turn over the
  //    fall (rad). ─────────────────────────────────────────────────────────────
  const D25 = (-25 * Math.PI) / 180, D30 = (-30 * Math.PI) / 180;
  const STRIPS = [
    [160, 128.62, 13.167, 16.069, 8, 14, '#4F86FF', D25, 32.5, 131, -12, 3.49],
    [96, 318.62, 13.167, 16.069, 8, 14, '#9268FF', D25, 96.5, -59, 12, 3.49],
    [352, 354.62, 13.167, 16.069, 8, 14, '#34D1BF', D25, -159.5, -95, 0, 3.49],
    [318, 158.62, 13.167, 16.069, 8, 14, '#34D1BF', D25, -125.5, 101, -12, 3.49],
    [27, 230, 13.928, 16.124, 8, 14, '#4F86FF', -D30, 158.5, 33, -12, -3.84],
    [60, 186, 14.128, 16.471, 8, 14.4, '#FFB340', D30, 132.5, 72.8, 0, 3.49],
    [300, 336, 14.128, 16.471, 8, 14.4, '#FF5E62', D30, -107.5, -77.2, 0, -3.84],
    [48, 285, 17.66, 20.588, 10, 18, '#9268FF', D30, 143.5, -29, 0, 3.49],
    [338, 286, 14.128, 16.471, 8, 14.4, '#34D1BF', D30, -145.5, -27.2, 12, -3.84],
  ];
  // Dots: left, top, size; Figma's own dot; start x, y; drift x.
  const DOTS = [
    [300, 280, 5, 'red_5', -106, -12.5, 0],
    [288, 120, 6, 'violet_6', -94.5, 147, -12],
    [36, 340, 8, 'amber_8', 156.5, -74, 12],
    [78, 144, 5, 'amber_5', 116, 123.5, 0],
    [360, 245, 8, 'red_8', -167.5, 21, 12],
    [322, 210, 10, 'blue_10', -130.5, 55, 12],
    [90, 370, 6, 'teal_6', 103.5, -103, -12],
    [140, 160, 6, 'violet_6', 53.5, 107, 12],
    [250, 150, 6, 'amber_6', -56.5, 117, -12],
    [200, 135, 5, 'red_5', -6, 132.5, -12],
  ];

  G.scenes = G.scenes || {};
  G.scenes.badge = {
    dur: 8.0,
    build(stage, lang, opts = {}) {
      const L = W[lang] || W.en;
      const P = phone(stage, opts.x ?? 113.4, opts.y ?? 226, opts.scale ?? 0.795);
      const scr = P.screen;
      // The badge just earned and the step after it, from the badge ladder
      // (journey_models.dart): Warrior at 50, then Knight at 75, 12 steps.
      const LAD = G.ladder.LADDER;
      const k = LAD.findIndex(([, key]) => key === 'warrior');
      const [value, key] = LAD[k], [nextValue, nextKey] = LAD[k + 1];

      // Lavender to background (celebrationBackground).
      el('div', 'position:absolute;inset:0;background:linear-gradient(180deg,#EAE2FF 0%,#F8F9FB 55%,#F8F9FB 100%)', scr);

      // Confetti, behind the badge, so it bursts from behind it.
      const pieces = [];
      for (const [x, y, bw, bh, w, h, color, angle, sx, sy, drift, spin] of STRIPS) {
        const d = el('div', `position:absolute;left:${x + (bw - w) / 2}px;top:${y + (bh - h) / 2}px;width:${w}px;height:${h}px;border-radius:2px;background:${color};opacity:0`, scr);
        pieces.push({ d, angle, sx, sy, drift, spin });
      }
      for (const [x, y, s, file, sx, sy, drift] of DOTS) {
        const d = img(scr, `badge/confetti_dot_${file}.svg`, x, y, s, s, 'opacity:0');
        pieces.push({ d, angle: 0, sx, sy, drift, spin: 0 });
      }

      // The badge: the rank tile at 168 pt with no white edge, silver (a grey
      // saturation layer and a 42 % white wash) turning to full colour.
      const tile = el('div', 'position:absolute;left:112.5px;top:185px;width:168px;height:168px;opacity:0;isolation:isolate;filter:drop-shadow(0 6px 8px rgba(17,24,39,.12))', scr);
      const face = el('div', 'position:absolute;inset:0;border-radius:42px;overflow:hidden', tile);
      img(face, `app/rank_${key}.svg`, 0, 0, 168, 168);
      const grey = el('div', 'position:absolute;inset:0;background:#808080;mix-blend-mode:saturation', face);
      const wash = el('div', 'position:absolute;inset:0;background:rgba(255,255,255,.42)', face);

      // Title, line and the Next card: one column, so a title on two lines (the
      // German one) moves the card down, as in Figma.
      const content = el('div', 'position:absolute;left:24px;top:390px;width:345px;display:flex;flex-direction:column;align-items:center;gap:10px;opacity:0', scr);
      el('div', `width:345px;text-align:center;${tx(34, 700, '#1F2937', 41)}white-space:normal`, content, fill(L.youreA, { name: L.badge[key] }));
      el('div', `width:300px;text-align:center;${tx(17, 400, '#6B7280', 20)}white-space:normal`, content, fill(L.inOneDay, { count: value }));
      el('div', 'width:1px;height:10px;flex:none', content);
      const card = el('div', 'width:345px;box-sizing:border-box;padding:16px 18px;border-radius:22px;background:#fff;display:flex;flex-direction:column;gap:8px;filter:drop-shadow(0 4px 7px rgba(31,41,56,.07))', content);
      el('div', tx(15, 590, '#1F2937', 18), card, fill(L.next, { step: fill(L.cardTitle, { name: L.badge[nextKey], count: nextValue }) }));
      // Climb strip: every step of the climb, the one just earned bigger, the
      // peak's star at the end (_ClimbStrip).
      const strip = el('div', 'position:relative;width:309px;height:18px;flex:none', card);
      const n = LAD.length, x0 = 9, x1 = 300, gap = (x1 - x0) / (n - 1);
      el('div', `position:absolute;left:${x0}px;top:8px;width:${x1 - x0}px;height:2px;border-radius:1px;background:#E5E7EB`, strip);
      el('div', `position:absolute;left:${x0}px;top:8px;width:${(k * gap).toFixed(3)}px;height:2px;border-radius:1px;background:linear-gradient(90deg,#9268FF,#4F7AFF)`, strip);
      for (let i = 0; i < n; i++) {
        if (i === k) img(strip, 'badge/strip_step_just.svg', x0 + i * gap - 17, -8, 34, 34);
        else if (i === n - 1) img(strip, 'badge/peak_star.svg', x1 - 7, 2, 14, 14);
        else img(strip, `badge/strip_step_${i < k ? 'done' : 'next'}.svg`, x0 + i * gap - 5, 4, 10, 10);
      }

      statusBar(scr);
      // Close: the white round button, 8 pt under the status bar.
      const close = el('div', 'position:absolute;left:24px;top:67px;width:40px;height:40px;border-radius:20px;background:#fff;filter:drop-shadow(0 4px 7px rgba(31,41,56,.07))', scr);
      img(close, 'badge/close.svg', 11, 11, 18, 18);

      // Actions, from the bottom (34 pt above the screen's edge).
      const actions = el('div', 'position:absolute;left:24px;bottom:34px;width:345px;display:flex;flex-direction:column;align-items:center;gap:12px;opacity:0', scr);
      el('div', `width:345px;height:54px;border-radius:999px;background:#7448F0;display:flex;align-items:center;justify-content:center;${tx(17, 590, '#fff', 20, -0.2)}`, actions, L.keepClimbing);
      el('div', `width:345px;height:57px;box-sizing:border-box;border-radius:999px;background:#fff;border:1.5px solid #D3C5FD;display:flex;align-items:center;justify-content:center;${tx(17, 590, '#9268FF', 20)}`, actions, L.share);
      el('div', tx(13, 400, '#6B7280', 16), actions, L.turnOff);
      el('div', 'position:absolute;left:130px;top:839px;width:134px;height:5px;border-radius:3px;background:#1F2937', scr);

      P.island();
      const tap = touch(scr);
      const capR = opts.captions === false ? () => {} : captions(stage, [
        { t0: 0.15, t1: 5.2, text: L.cap1 },
        { t0: 5.3, t1: null, text: L.cap2 },
      ]);

      // Times (seconds). The celebration plays once, 3.4 s from T0
      // (BadgeEarnedScreen._total); at(ms) places a moment on that timeline.
      const T0 = 0.3, TOTAL = 3.4, TAP = 5.6;
      const at = (ms) => ms / (TOTAL * 1000);
      // Share's centre: 34 + 16 + 12 + 57 / 2 pt above the bottom.
      const shareX = 196.5, shareY = 761.5;

      return (t) => {
        capR(t);
        const u = clamp((t - T0) / TOTAL);

        // The badge drops in silver at 90 %, holds, turns to full colour while
        // it grows to 108 %, and settles back to 100 % (_reveal).
        const muted = 1 - seg(u, at(450), at(850), C.easeInOut);
        let scale;
        if (u < at(200)) scale = lerp(0.9, 1, seg(u, 0, at(200), C.easeOut));
        else if (u < at(450)) scale = 1;
        else if (u < at(750)) scale = lerp(1, 1.08, seg(u, at(450), at(750), C.easeOut));
        else scale = lerp(1.08, 1, seg(u, at(750), at(1050), C.easeOutBack));
        tile.style.opacity = seg(u, 0, at(200), C.easeOut).toFixed(3);
        tile.style.transform = `scale(${scale.toFixed(4)})`;
        grey.style.opacity = muted.toFixed(3);
        wash.style.opacity = muted.toFixed(3);

        // Confetti bursts at 780 ms, then drifts and falls 70 pt and fades
        // (_confetti).
        const b0 = at(780), b1 = at(1280);
        const burst = seg(u, b0, b1, C.easeOut);
        const fallX = seg(u, b1, 0.97, C.easeInOut);
        const fallY = seg(u, b1, 0.97, C.easeIn);
        const op = u < b0 ? 0 : u < b0 + 0.021 ? seg(u, b0, b0 + 0.021, C.easeOut) : 1 - seg(u, 0.735, 0.97, C.easeIn);
        const turn = seg(u, b0, 0.97, C.easeOut);
        for (const p of pieces) {
          const x = lerp(p.sx, 0, burst) + p.drift * fallX;
          const y = lerp(p.sy, 0, burst) + 70 * fallY;
          p.d.style.opacity = clamp(op).toFixed(3);
          p.d.style.transform = `translate(${x.toFixed(2)}px,${y.toFixed(2)}px) rotate(${(p.angle + p.spin * turn).toFixed(4)}rad)`;
        }

        // Title, line and card fade up 8 pt from 900 ms, the buttons from
        // 1,100 ms (_fadeUp).
        const pc = seg(u, at(900), at(1250), C.easeOut);
        content.style.opacity = pc.toFixed(3);
        content.style.transform = `translateY(${(8 * (1 - pc)).toFixed(2)}px)`;
        const pa = seg(u, at(1100), at(1450), C.easeOut);
        actions.style.opacity = pa.toFixed(3);
        actions.style.transform = `translateY(${(8 * (1 - pa)).toFixed(2)}px)`;

        // A tap on Share. The button has no pressed look in the app.
        tap(t, TAP, TAP + 0.18, shareX, shareY);
      };
    },
  };
})();
