/* Scenes for the creator guide: each scene is a pure function of time t, so the
   same code plays live on the page and is captured frame by frame into the video.
   Screen layouts, colours and type come from the Figma Screens page (file
   PaxpLzhqitOEvM12tbOWkV) and the app code; artwork comes from assets/. */
(function () {
  'use strict';
  const G = (window.GUIDE = window.GUIDE || {});
  G.base = G.base || '';

  // ── Helpers ────────────────────────────────────────────────────────────────
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const seg = (t, a, b) => clamp((t - a) / (b - a));
  const lerp = (a, b, x) => a + (b - a) * x;
  const ease = {
    out: (x) => 1 - Math.pow(1 - x, 3),
    in: (x) => x * x * x,
    inOut: (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),
    back: (x) => 1 + 2.2 * Math.pow(x - 1, 3) + 1.2 * Math.pow(x - 1, 2),
  };
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, x) => {
    const p = hex(a), q = hex(b);
    return `rgb(${p.map((v, i) => Math.round(lerp(v, q[i], x))).join(',')})`;
  };
  function el(tag, css, parent, html) {
    const e = document.createElement(tag);
    if (css) e.style.cssText = css;
    if (html != null) e.innerHTML = html;
    if (parent) parent.appendChild(e);
    return e;
  }
  const asset = (p) => G.base + 'assets/' + p;
  function img(parent, src, x, y, w, h, extra = '') {
    const i = el('img', `position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;display:block;${extra}`, parent);
    i.src = asset(src);
    i.alt = '';
    return i;
  }
  const FONT = 'system-ui,-apple-system,"SF Pro Text","Helvetica Neue",Arial,sans-serif';
  const txt = (size, weight, color, lh, ls = 0) =>
    `font-family:${FONT};font-size:${size}px;font-weight:${weight};color:${color};line-height:${lh}px;letter-spacing:${ls}px;white-space:nowrap;`;
  G.util = { clamp, seg, lerp, ease, mix, el, img, asset, txt, FONT };

  // ── Words, taken from the app's own strings (en.dart, de.dart) ──────────────
  const S = {
    en: {
      tabs: ['Home', 'Journey', 'Insights', 'Settings'],
      journey: 'Journey', stepOf: 'Step 4 of 12', ridge: 'The ridge',
      badge: { fighter: 'Fighter', warrior: 'Warrior', knight: 'Knight', centurion: 'Centurion' },
      yourGoal: 'Your daily goal', moreToday: '8 more today', doPushUps: 'Do push-ups',
      earnedOn: 'Earned Oct 29',
      steps: (n) => (n === 1 ? '1 step to your goal' : `${n} steps to your goal`),
      question: 'How many push-ups do you want to do a day?', unit: 'push-ups a day',
      minutes: (n) => `${n} min of scrolling`, save: 'Save goal', notNow: 'Not now',
      cap: {
        flag1: 'The flag marks your daily goal.',
        flag2: 'Tap the flag and turn the dial to change it.',
        flag3: 'Save, and the flag moves to the new badge.',
      },
    },
    de: {
      tabs: ['Start', 'Aufstieg', 'Statistik', 'Einstellungen'],
      journey: 'Aufstieg', stepOf: 'Schritt 4 von 12', ridge: 'Der Grat',
      badge: { fighter: 'Kämpfer', warrior: 'Krieger', knight: 'Ritter', centurion: 'Zenturio' },
      yourGoal: 'Dein Tagesziel', moreToday: 'Noch 8 heute', doPushUps: 'Liegestütze',
      earnedOn: 'Geschafft am 29. Okt.',
      steps: (n) => (n === 1 ? 'Noch 1 Schritt bis zu deinem Ziel' : `Noch ${n} Schritte bis zu deinem Ziel`),
      question: 'Wie viele Liegestütze willst du am Tag machen?', unit: 'Liegestütze am Tag',
      minutes: (n) => `${n} Min. Scrollzeit`, save: 'Ziel speichern', notNow: 'Jetzt nicht',
      cap: {
        flag1: 'Die Flagge zeigt dein Tagesziel.',
        flag2: 'Tippe auf die Flagge und dreh am Rad, um es zu ändern.',
        flag3: 'Speichern, und die Flagge steht beim neuen Abzeichen.',
      },
    },
  };
  G.strings = S;

  // ── The badge ladder and the goal dial's numbers (journey_models.dart,
  //    daily_goal.dart) ─────────────────────────────────────────────────────────
  const LADDER = [
    [10, 'rookie'], [20, 'squire'], [30, 'fighter'], [50, 'warrior'], [75, 'knight'], [100, 'centurion'],
    [150, 'gladiator'], [200, 'champion'], [300, 'spartan'], [500, 'legend'], [750, 'titan'], [1000, 'emperor'],
  ];
  const stepAt = (v) => (v < 30 ? 1 : v < 150 ? 5 : 10);
  const DIAL_VALUES = [];
  for (let v = 10; v <= 1000; v += stepAt(v)) DIAL_VALUES.push(v);
  function angleOf(v) {
    if (v <= LADDER[0][0]) return 0;
    for (let i = 1; i < LADDER.length; i++) {
      const hi = LADDER[i][0];
      if (v <= hi) { const lo = LADDER[i - 1][0]; return (i - 1 + (v - lo) / (hi - lo)) * 12; }
    }
    return 132;
  }
  const DIAL_ANGLES = DIAL_VALUES.map(angleOf);
  function valueAt(deg) {
    let best = 0;
    for (let i = 1; i < DIAL_ANGLES.length; i++) if (Math.abs(DIAL_ANGLES[i] - deg) < Math.abs(DIAL_ANGLES[best] - deg)) best = i;
    return DIAL_VALUES[best];
  }
  function badgeAt(v) { let b = LADDER[0][1]; for (const [n, k] of LADDER) if (v >= n) b = k; return b; }
  const goalMinutes = (goal, perUnlock = 2, minutes = 1) => Math.floor(goal / perUnlock) * minutes;
  G.ladder = { LADDER, angleOf, valueAt, badgeAt, goalMinutes };

  // ── Stage pieces: phone, captions, touches ──────────────────────────────────
  function phone(stage, x, y, scale) {
    const W = 393, H = 852, B = 9;
    const wrap = el('div', `position:absolute;left:${x}px;top:${y}px;width:${W * scale + 2 * B}px;height:${H * scale + 2 * B}px;border-radius:${55 * scale + B}px;background:#0f0f13;box-shadow:0 22px 44px rgba(17,24,39,.14),0 3px 8px rgba(17,24,39,.08);`, stage);
    wrap.className = 'phone';
    const clip = el('div', `position:absolute;left:${B}px;top:${B}px;width:${W * scale}px;height:${H * scale}px;border-radius:${55 * scale}px;overflow:hidden;background:#fff;isolation:isolate;`, wrap);
    const screen = el('div', `position:absolute;left:0;top:0;width:${W}px;height:${H}px;transform:scale(${scale});transform-origin:0 0;overflow:hidden;`, clip);
    return { wrap, clip, screen, scale, island: () => el('div', 'position:absolute;left:133.5px;top:11px;width:126px;height:37px;border-radius:19px;background:#000;z-index:50', screen) };
  }
  /* Video captions: [{t0, t1, text}] → shown one at a time at the top of the stage. */
  function captions(stage, list) {
    const box = el('div', 'position:absolute;left:30px;right:30px;top:58px;height:150px;display:grid;align-items:center;justify-items:center;text-align:center', stage);
    const items = list.map((c) => {
      // Words with a hyphen ("push-ups") never break at it.
      const html = c.text.replace(/(\S*\w-\w\S*)/g, '<span style="white-space:nowrap">$1</span>');
      const d = el('div', `grid-area:1/1;max-width:470px;${txt(31, 700, '#1F2937', 37, -0.5)}white-space:normal;text-wrap:balance;opacity:0`, box, html);
      return { ...c, d };
    });
    return (t) => {
      for (const c of items) {
        const a = ease.out(seg(t, c.t0, c.t0 + 0.4));
        const b = c.t1 == null ? 0 : ease.in(seg(t, c.t1 - 0.25, c.t1));
        c.d.style.opacity = (a * (1 - b)).toFixed(3);
        c.d.style.transform = `translateY(${((1 - a) * 12 - b * 6).toFixed(2)}px)`;
      }
    };
  }
  /* A touch, as screen recordings show it: a grey disc that presses and lifts. */
  function touch(screen) {
    const d = el('div', 'position:absolute;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;background:rgba(17,24,39,.24);box-shadow:0 0 0 2px rgba(255,255,255,.75);opacity:0;z-index:60;pointer-events:none', screen);
    return (t, t0, t1, x0, y0, x1 = x0, y1 = y0) => {
      const a = ease.out(seg(t, t0, t0 + 0.12));
      const b = ease.in(seg(t, t1, t1 + 0.2));
      const m = ease.inOut(seg(t, t0 + 0.12, t1));
      d.style.left = lerp(x0, x1, m).toFixed(2) + 'px';
      d.style.top = lerp(y0, y1, m).toFixed(2) + 'px';
      d.style.opacity = (a * (1 - b)).toFixed(3);
      d.style.transform = `scale(${(1.25 - 0.25 * a - 0.12 * b).toFixed(3)})`;
    };
  }
  G.parts = { phone, captions, touch };

  // ── App pieces ─────────────────────────────────────────────────────────────
  function statusBar(scr) {
    el('div', `position:absolute;left:24px;top:19.5px;${txt(15, 590, '#1F2937', 20)}`, scr, '9:41');
    img(scr, 'journey/system_indicators.svg', 291, 20.5, 78, 18);
  }
  function tabBar(scr, L, active) {
    const bar = el('div', 'position:absolute;left:10.5px;top:756px;width:372px;height:66px;box-sizing:border-box;padding:6px;display:flex;gap:2px;border-radius:999px;background:rgba(255,255,255,.62);border:1px solid rgba(255,255,255,.9);backdrop-filter:blur(18px) saturate(1.4);-webkit-backdrop-filter:blur(18px) saturate(1.4);filter:drop-shadow(0 10px 15px rgba(31,41,56,.14))', scr);
    const icons = ['home', 'mountain', 'chart', 'settings'];
    L.tabs.forEach((name, i) => {
      const on = i === active;
      const tab = el('div', `width:88px;height:52px;flex:none;border-radius:999px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;${on ? 'background:rgba(146,104,255,.14);' : ''}`, bar);
      const ic = el('img', 'width:24px;height:24px;display:block', tab);
      ic.src = asset(`journey/${icons[i]}.svg`);
      el('div', txt(11, on ? 590 : 510, on ? '#5C38CC' : '#6B7280', 13), tab, name);
    });
    el('div', 'position:absolute;left:129.5px;top:839px;width:134px;height:5px;border-radius:3px;background:#000', scr);
  }
  /* Figma "Journey / Milestone": state 'done' | 'next' | 'locked'. */
  function milestone(parent, rank, state, x, y, num, opts = {}) {
    const next = state === 'next';
    const t = next ? 76 : 64, inset = next ? 6 : 0;
    const w = el('div', `position:absolute;left:${x}px;top:${y}px;width:${next ? 88 : 64}px;height:${next ? 98 : 78}px`, parent);
    const flag = img(w, 'journey/goal_flag.svg', inset + t - 17, -31, 26.25, 41, `opacity:${opts.flag ? 1 : 0}`);
    if (next) el('div', 'position:absolute;left:0;top:0;width:88px;height:88px;box-sizing:border-box;border-radius:25px;background:#fff;border:3px solid #9268FF', w);
    const tile = el('div', `position:absolute;left:${inset}px;top:${inset}px;width:${t}px;height:${t}px;box-sizing:border-box;border:2px solid #fff;border-radius:${t * 42 / 168}px;overflow:hidden;box-shadow:0 2px 6px rgba(17,24,39,.12)`, w);
    img(tile, `app/rank_${rank}.svg`, -2, -2, t, t);
    const muted = el('div', `position:absolute;inset:-2px;background:#808080;mix-blend-mode:saturation;opacity:${state === 'done' ? 0 : 1}`, tile);
    const wash = el('div', `position:absolute;inset:-2px;background:rgba(255,255,255,${next ? 0.25 : 0.42});opacity:${state === 'done' ? 0 : 1}`, tile);
    const plate = el('div', `position:absolute;left:0;right:0;top:${inset + t - 6}px;display:flex;justify-content:center`, w);
    const p = el('div', `background:#fff;border:1px solid #E4DEF7;border-radius:6px;padding:${next ? '2.6px 7px 3.4px' : '2.2px 7px 1.8px'};${txt(next ? 13 : 12, 700, state === 'done' ? '#1F2937' : next ? '#5C38CC' : '#6B7280', 16)}`, plate, num);
    return { w, flag, tile, muted, wash, plate: p };
  }
  /* Figma "Journey / Step Label": a title and an optional detail line. */
  function stepLabel(parent, title, detail, opts) {
    const end = !!opts.alignEnd;
    const box = el('div', `position:absolute;${end ? `right:${393 - opts.edge}px;text-align:right;align-items:flex-end;` : `left:${opts.edge}px;align-items:flex-start;`}top:${opts.top}px;display:flex;flex-direction:column;gap:1px`, parent);
    const tc = opts.done ? '#1F2937' : '#4B5563';
    el('div', txt(15, 590, tc, 20, -0.1), box, title);
    const d = el('div', txt(13, opts.done ? 590 : 400, opts.done ? '#166534' : '#535B68', 18, -0.1), box, detail || '');
    if (!detail) d.style.opacity = 0;
    return { box, d };
  }

  /* Figma "Daily goal 2, Journey: the flag marks your goal" (2568:3011). */
  function journeyScreen(scr, L) {
    el('div', 'position:absolute;inset:0;background:linear-gradient(180deg,#D6E2FF 0%,#ECE7FF 42%,#FAF4F2 100%)', scr);
    img(scr, 'journey/ridge_far.svg', 0, 380, 393, 420);
    img(scr, 'journey/ridge_near.svg', 0, 600, 393, 300);
    // The trails' strokes overflow their boxes (Figma insets).
    const t1 = el('div', 'position:absolute;left:130.01px;top:615.75px;width:159.989px;height:249.04px', scr);
    el('img', 'position:absolute;top:-1.2%;bottom:-1.2%;left:-1.88%;right:-1.88%;width:103.76%;height:102.4%', t1).src = asset('journey/trail_climbed.svg');
    const t2 = el('div', 'position:absolute;left:118.08px;top:152.73px;width:153.535px;height:461.96px', scr);
    el('img', 'position:absolute;top:-0.65%;left:-1.95%;width:103.62%;height:101.3%', t2).src = asset('journey/trail_ahead.svg');
    const dot = img(scr, 'journey/today_dot.svg', 188.55, 591.96, 44, 44);
    const count = el('div', 'position:absolute;left:129.55px;top:591.96px;display:flex;align-items:center;filter:drop-shadow(0 2px 3px rgba(0,0,0,.14))', scr);
    const pill = el('div', 'background:#fff;border-radius:13px;padding:4px 8.25px 4px 9.75px;display:flex;align-items:center;gap:5px;margin-right:-1px', count);
    el('img', 'width:16px;height:8px;display:block', pill).src = asset('journey/dumbbell.svg');
    const countText = el('div', txt(15, 590, '#1F2937', 18), pill, '42');
    el('img', 'width:6px;height:10px;display:block', count).src = asset('journey/tail.svg');
    img(scr, 'journey/cloud_a.svg', -40, 70, 182, 78);
    img(scr, 'journey/cloud_b.svg', 250, 58, 161, 69);
    img(scr, 'journey/cloud_component.svg', 120, 100, 140, 60);
    img(scr, 'journey/cloud_c.svg', 300, 130, 112, 48);
    img(scr, 'journey/cloud_d.svg', -20, 140, 98, 42);
    const centurion = milestone(scr, 'centurion', 'locked', 238, 191, '100', { flag: true });
    const knight = milestone(scr, 'knight', 'locked', 86, 351, '75');
    const labC = stepLabel(scr, L.badge.centurion, L.yourGoal, { alignEnd: true, edge: 226, top: 204 });
    const labK = stepLabel(scr, L.badge.knight, L.yourGoal, { edge: 162, top: 373 });
    labK.d.style.opacity = 0;
    const warrior = milestone(scr, 'warrior', 'next', 224, 499, '50');
    const stage = el('div', `position:absolute;left:290px;top:605px;padding:6px 12px;border-radius:999px;background:rgba(255,255,255,.8);border:1px solid #fff;${txt(11, 700, '#5C48C8', 14)}`, scr, L.ridge);
    const card = el('div', 'position:absolute;left:24px;top:468px;padding:12px 14px;border-radius:18px;background:#fff;display:flex;flex-direction:column;gap:8px;filter:drop-shadow(0 4px 7px rgba(31,41,55,.07))', scr);
    const cc = el('div', 'display:flex;flex-direction:column;gap:1px', card);
    el('div', txt(17, 590, '#1F2937', 22, -0.2), cc, L.badge.warrior);
    el('div', txt(13, 400, '#6B7280', 18, -0.1), cc, L.moreToday);
    el('div', `background:#7448F0;border-radius:999px;padding:7px 14px;text-align:center;${txt(13, 590, '#fff', 18)}`, card, L.doPushUps);
    const fighter = milestone(scr, 'fighter', 'done', 98, 671, '30');
    stepLabel(scr, L.badge.fighter, L.earnedOn, { edge: 174, top: 684, done: true });
    el('div', `position:absolute;left:24px;top:62px;${txt(28, 700, '#1F2937', 34, -0.3)}`, scr, L.journey);
    el('div', `position:absolute;left:24px;top:98px;${txt(13, 400, '#6B7280', 18, -0.1)}`, scr, L.stepOf);
    // "Beyond chip": the steps left to the goal.
    const chip = el('div', 'position:absolute;left:198.5px;top:136px;width:max-content;transform:translateX(-50%);padding:6px 12px 6px 10px;border-radius:999px;background:rgba(255,255,255,.75);border:1px solid #fff;display:flex;align-items:center;gap:6px', scr);
    el('img', 'width:14px;height:14px;display:block;flex:none', chip).src = asset('journey/arrow_up.svg');
    const chipBox = el('div', 'position:relative;height:18px;overflow:visible', chip);
    const chipA = el('div', `position:absolute;left:0;top:0;${txt(13, 590, '#5C48C8', 18)}`, chipBox, L.steps(2));
    const chipB = el('div', `position:absolute;left:0;top:0;opacity:0;${txt(13, 590, '#5C48C8', 18)}`, chipBox, L.steps(1));
    chipBox.style.width = chipA.offsetWidth + 'px';
    statusBar(scr);
    tabBar(scr, L, 1);
    return { dot, countText, centurion, knight, warrior, fighter, labC, labK, chip, chipBox, chipA, chipB, card, stage };
  }

  /* The daily goal sheet (goal_sheet.dart, Figma "Daily goal 3"), with the dial
     drawn as goal_dial.dart draws it. */
  function goalSheet(scr, L) {
    const dim = el('div', 'position:absolute;inset:0;background:rgba(18,15,41,.35);opacity:0;z-index:20', scr);
    const sheet = el('div', 'position:absolute;left:0;top:175px;width:393px;height:677px;background:#fff;border-radius:28px 28px 0 0;box-shadow:0 -8px 30px rgba(18,15,41,.18);z-index:21;overflow:hidden;transform:translateY(700px)', scr);
    el('div', 'position:absolute;left:178.5px;top:10px;width:36px;height:5px;border-radius:3px;background:#D1D5DB', sheet);
    const icons = {};
    for (const k of ['centurion', 'knight', 'warrior', 'gladiator']) icons[k] = img(sheet, `app/rank_${k}.svg`, 136.5, 29, 120, 120, 'opacity:0');
    el('div', `position:absolute;left:0;right:0;top:163px;text-align:center;${txt(28, 700, '#1F2937', 34, -0.3)}`, sheet, L.yourGoal);
    el('div', `position:absolute;left:41.5px;width:310px;top:203px;text-align:center;${txt(15, 400, '#6B7280', 20, -0.1)}white-space:normal`, sheet, L.question);
    const num = el('div', `position:absolute;left:0;right:0;top:257px;text-align:center;font-variant-numeric:tabular-nums;${txt(56, 700, '#1F2937', 64)}`, sheet, '100');
    el('div', `position:absolute;left:0;right:0;top:321px;text-align:center;${txt(17, 400, '#6B7280', 22)}`, sheet, L.unit);
    const mins = el('div', `position:absolute;left:0;right:0;top:343px;text-align:center;${txt(15, 590, '#5C38CC', 20)}`, sheet, L.minutes(50));
    // Dial: disc, ticks, names, bottom fade, indicator.
    const dial = el('div', 'position:absolute;left:0;top:377px;width:393px;height:160px;overflow:hidden', sheet);
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('width', '393'); svg.setAttribute('height', '160'); svg.setAttribute('viewBox', '0 0 393 160');
    svg.style.cssText = 'position:absolute;left:0;top:0';
    dial.appendChild(svg);
    const disc = document.createElementNS(NS, 'circle');
    disc.setAttribute('cx', '196.5'); disc.setAttribute('cy', '706'); disc.setAttribute('r', '639.5');
    disc.setAttribute('fill', '#F5F3FF'); disc.setAttribute('stroke', '#E2DBFF'); disc.setAttribute('stroke-width', '1');
    svg.appendChild(disc);
    const ticks = [];
    for (let k = 0; k <= 55; k++) {
      const l = document.createElementNS(NS, 'line');
      const major = k % 5 === 0;
      l.setAttribute('stroke', major ? '#A894F7' : '#CDBFFB');
      l.setAttribute('stroke-width', major ? '3' : '2');
      l.setAttribute('stroke-linecap', 'round');
      svg.appendChild(l);
      ticks.push({ l, k, major });
    }
    const names = LADDER.map(([, key], i) => {
      const d = el('div', `position:absolute;width:220px;height:26px;display:flex;align-items:center;justify-content:center;${txt(19, 600, '#4B5563', 26)}`, dial, L.badgeNames[key]);
      return { d, i, key };
    });
    el('div', 'position:absolute;left:0;right:0;top:104px;height:56px;background:linear-gradient(180deg,rgba(255,255,255,0),#fff)', dial);
    el('div', 'position:absolute;left:194.5px;top:72px;width:4px;height:32px;border-radius:2px;background:#9268FF', dial);
    el('div', `position:absolute;left:24px;top:551px;width:345px;height:56px;border-radius:28px;background:#7448F0;display:flex;align-items:center;justify-content:center;${txt(17, 590, '#fff', 22, -0.2)}`, sheet, L.save);
    el('div', `position:absolute;left:0;right:0;top:621px;text-align:center;${txt(17, 590, '#9268FF', 22, -0.2)}`, sheet, L.notNow);
    function setAngle(angle) {
      for (const { l, k, major } of ticks) {
        const deg = k * 2.4 - angle;
        if (Math.abs(deg) > 25) { l.setAttribute('opacity', '0'); continue; }
        const r = (deg * Math.PI) / 180, sx = Math.sin(r), cy = -Math.cos(r);
        l.setAttribute('opacity', '1');
        l.setAttribute('x1', (196.5 + sx * 630).toFixed(2)); l.setAttribute('y1', (706 + cy * 630).toFixed(2));
        l.setAttribute('x2', (196.5 + sx * (major ? 612 : 620)).toFixed(2)); l.setAttribute('y2', (706 + cy * (major ? 612 : 620)).toFixed(2));
      }
      for (const n of names) {
        const deg = n.i * 12 - angle;
        if (Math.abs(deg) >= 40) { n.d.style.display = 'none'; continue; }
        n.d.style.display = 'flex';
        const d = Math.abs(deg);
        let s, op, blur;
        if (d >= 6) { s = 0; op = Math.max(0.3, 0.8 - d / 40); blur = 0.5 + d / 15; } else { s = 1 - d / 6; op = 0.65 + 0.35 * s; blur = 0.9 * (1 - s); }
        const r = (deg * Math.PI) / 180;
        const x = 196.5 + Math.sin(r) * 662, y = 706 - Math.cos(r) * 662;
        n.d.style.left = (x - 110).toFixed(2) + 'px';
        n.d.style.top = (y - 13).toFixed(2) + 'px';
        n.d.style.transform = `rotate(${deg.toFixed(3)}deg)`;
        n.d.style.opacity = op.toFixed(3);
        n.d.style.fontSize = (19 + 3 * s).toFixed(2) + 'px';
        n.d.style.fontWeight = String(Math.round(600 + 100 * s));
        n.d.style.color = mix('#4B5563', '#1F2937', s);
        n.d.style.filter = blur > 0.05 ? `blur(${blur.toFixed(2)}px)` : 'none';
      }
    }
    return { dim, sheet, icons, num, mins, setAngle, names };
  }

  // Shared with the other scene files (scenes-*.js).
  Object.assign(G.parts, { statusBar, tabBar, milestone, stepLabel, journeyScreen, goalSheet });

  // ── Scene: the flag is the daily goal ──────────────────────────────────────
  G.scenes = G.scenes || {};
  G.scenes.flag = {
    dur: 10.4,
    build(stage, lang, opts = {}) {
      const L = S[lang];
      const P = phone(stage, opts.x ?? 113.4, opts.y ?? 226, opts.scale ?? 0.795);
      const J = journeyScreen(P.screen, L);
      const names = { en: { rookie: 'Rookie', squire: 'Squire', fighter: 'Fighter', warrior: 'Warrior', knight: 'Knight', centurion: 'Centurion', gladiator: 'Gladiator', champion: 'Champion', spartan: 'Spartan', legend: 'Legend', titan: 'Titan', emperor: 'Emperor' },
        de: { rookie: 'Neuling', squire: 'Knappe', fighter: 'Kämpfer', warrior: 'Krieger', knight: 'Ritter', centurion: 'Zenturio', gladiator: 'Gladiator', champion: 'Champion', spartan: 'Spartaner', legend: 'Legende', titan: 'Titan', emperor: 'Kaiser' } }[lang];
      const Sh = goalSheet(P.screen, { ...L, badgeNames: names });
      P.island();
      const tap = touch(P.screen);
      const capR = opts.captions === false ? () => {} : captions(stage, [
        { t0: 0.15, t1: 2.05, text: L.cap.flag1 },
        { t0: 2.15, t1: 5.45, text: L.cap.flag2 },
        { t0: 5.55, t1: null, text: L.cap.flag3 },
      ]);
      // Measure the chip's two texts once the fonts are in.
      const wA = J.chipA.offsetWidth, wB = J.chipB.offsetWidth;
      // Times (seconds).
      const T = { tapFlag: 1.25, sheetIn: 1.55, turn0: 2.55, turn1: 4.55, tapSave: 4.95, sheetOut: 5.2, move: 5.75 };
      const a0 = angleOf(100), a1 = angleOf(75);
      // When the value first leaves 100, the icon swaps to the last badge passed.
      let tSwap = null;
      for (let s = 0; s <= 400; s++) {
        const tt = T.turn0 + ((T.turn1 - T.turn0) * s) / 400;
        if (valueAt(lerp(a0, a1, ease.inOut(seg(tt, T.turn0, T.turn1)))) !== 100) { tSwap = tt; break; }
      }
      return (t) => {
        capR(t);
        // Tap the flag, the sheet rises.
        tap(t, T.tapFlag, T.tapFlag + 0.18, 298, 176);
        const up = ease.out(seg(t, T.sheetIn, T.sheetIn + 0.42));
        const down = ease.in(seg(t, T.sheetOut, T.sheetOut + 0.32));
        const shown = up * (1 - down);
        Sh.dim.style.opacity = shown.toFixed(3);
        Sh.sheet.style.transform = `translateY(${((1 - shown) * 700).toFixed(2)}px)`;
        // Turn the dial with a finger on the rim: dragging right lowers the goal.
        const m = ease.inOut(seg(t, T.turn0, T.turn1));
        const angle = lerp(a0, a1, m);
        Sh.setAngle(angle);
        const value = valueAt(angle);
        Sh.num.textContent = String(value);
        Sh.mins.textContent = L.minutes(goalMinutes(value));
        tap(t, T.turn0 - 0.12, T.turn1 + 0.05, 128, 636, 262, 636);
        if (t >= T.tapSave - 0.05) tap(t, T.tapSave, T.tapSave + 0.16, 196.5, 754);
        // Icon: fade out 120 ms, in 180 ms with a 4 pt rise (GoalRankIcon).
        const out = tSwap == null ? 0 : ease.in(seg(t, tSwap, tSwap + 0.12));
        const inn = tSwap == null ? 0 : ease.out(seg(t, tSwap + 0.12, tSwap + 0.3));
        Sh.icons.centurion.style.opacity = (1 - out).toFixed(3);
        Sh.icons.knight.style.opacity = inn.toFixed(3);
        Sh.icons.knight.style.transform = `translateY(${(4 * (1 - inn)).toFixed(2)}px)`;
        // After Save: the flag leaves Centurion and stands on Knight.
        const f0 = ease.in(seg(t, T.move, T.move + 0.22));
        const f1 = ease.back(seg(t, T.move + 0.22, T.move + 0.6));
        J.centurion.flag.style.opacity = (1 - f0).toFixed(3);
        J.centurion.flag.style.transform = `translateY(${(-6 * f0).toFixed(2)}px)`;
        J.knight.flag.style.opacity = clamp(f1 * 1.4).toFixed(3);
        J.knight.flag.style.transform = `translateY(${(-14 * (1 - f1)).toFixed(2)}px)`;
        const lab = ease.inOut(seg(t, T.move, T.move + 0.4));
        J.labC.d.style.opacity = (1 - lab).toFixed(3);
        J.labC.box.style.transform = `translateY(${(9.5 * lab).toFixed(2)}px)`;
        J.labK.d.style.opacity = lab.toFixed(3);
        J.labK.box.style.transform = `translateY(${(-9.5 * lab).toFixed(2)}px)`;
        const ch = ease.inOut(seg(t, T.move + 0.1, T.move + 0.45));
        J.chipA.style.opacity = (1 - ch).toFixed(3);
        J.chipB.style.opacity = ch.toFixed(3);
        J.chipBox.style.width = lerp(wA, wB, ch).toFixed(2) + 'px';
      };
    },
  };
})();
