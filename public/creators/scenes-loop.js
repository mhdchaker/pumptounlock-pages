/* The everyday loop: a locked app, push-ups on the camera, minutes in the
   scroll bank, spending them, Home; then the Journey's dot, a dial loop for
   the page, and the closing card. Same rules as scenes.js: render(t) only. */
(function () {
  'use strict';
  const G = window.GUIDE;
  const { clamp, seg, lerp, ease, el, img, asset, txt } = G.util;
  const { phone, captions, touch, statusBar, tabBar, journeyScreen, goalSheet } = G.parts;

  // ── Words (the app's own strings, en.dart / de.dart) and the captions ───────
  const W = {
    en: {
      tabs: ['Home', 'Journey', 'Insights', 'Settings'],
      camera: 'Push-up camera', counted: 'counted', ready: 'Get ready', up: 'Up ↑', down: 'Down ↓',
      perfect: 'Perfect position ✓', endSession: 'End Session',
      timeEarned: 'Time Earned!', pushUps: 'push-ups', earned: 'earned', inBank: 'in your scroll bank',
      min: 'min', minShort: (n) => `${n} min`,
      toGoal: (n) => `${n} push-ups to your daily goal`, doMore: (n) => `Do ${n} more`, backHome: 'Back to Home',
      bankLabel: 'In your scroll bank', earnedWith: ['Earned with ', ' push-ups'], blockedApps: 'Blocked apps',
      todayPushUps: 'Push-ups today', todayMinutes: 'Minutes earned today', doPushUps: 'Do push-ups',
      badge: { fighter: 'Fighter', warrior: 'Warrior' }, moreToday: (n) => `${n} more today`,
      store: 'On the App Store for iPhone.',
      cap: {
        lock: 'Your apps stay locked until you do push-ups.',
        count: 'The camera counts every push-up.',
        reward: 'Every push-up adds minutes to your scroll bank.',
        spend: 'Open the app again and spend your minutes.',
        home: 'Home shows your minutes, today’s push-ups and your daily goal.',
        dot: 'The dot climbs with each push-up today and starts again at midnight.',
      },
    },
    de: {
      tabs: ['Start', 'Aufstieg', 'Statistik', 'Einstellungen'],
      camera: 'Liegestütz-Kamera', counted: 'gezählt', ready: 'In Position', up: 'Hoch ↑', down: 'Runter ↓',
      perfect: 'Perfekte Position ✓', endSession: 'Training beenden',
      timeEarned: 'Zeit gutgeschrieben!', pushUps: 'Liegestütze', earned: 'gesammelt', inBank: 'auf deinem Scroll-Konto',
      min: 'Min.', minShort: (n) => `${n} Min.`,
      toGoal: (n) => `Noch ${n} Liegestütze bis zu deinem Tagesziel`, doMore: (n) => `Noch ${n} machen`, backHome: 'Zur Startseite',
      bankLabel: 'Auf deinem Scroll-Konto', earnedWith: ['Verdient mit ', ' Liegestützen'], blockedApps: 'Gesperrte Apps',
      todayPushUps: 'Liegestütze heute', todayMinutes: 'Heute verdiente Min.', doPushUps: 'Liegestütze',
      badge: { fighter: 'Kämpfer', warrior: 'Krieger' }, moreToday: (n) => `Noch ${n} heute`,
      store: 'Im App Store für das iPhone.',
      cap: {
        lock: 'Deine Apps bleiben gesperrt, bis du Liegestütze machst.',
        count: 'Die Kamera zählt jeden Liegestütz.',
        reward: 'Jeder Liegestütz bringt Minuten auf dein Scroll-Konto.',
        spend: 'Öffne die App wieder und nutze deine Minuten.',
        home: 'Start zeigt deine Minuten, deine Liegestütze von heute und dein Tagesziel.',
        dot: 'Der Punkt steigt mit jedem Liegestütz und startet um Mitternacht neu.',
      },
    },
  };
  G.loopWords = W;
  const place = (stage, opts) => phone(stage, opts.x ?? 113.4, opts.y ?? 226, opts.scale ?? 0.795);
  const caps = (stage, opts, list) => (opts.captions === false ? () => {} : captions(stage, list));

  /* The app's CountingNumber (counting_number.dart): each value drops in from
     12 pt above, blurred (sigma 3) and faint, and settles; the one before drops
     12 pt and fades; only places that change move; a new leading place gets its
     room over 380 ms. `fmt` gives prefix and suffix around the digits. */
  function countingNumber(parent, css, style, opts = {}) {
    const box = el('div', `position:absolute;display:flex;align-items:baseline;white-space:nowrap;${css}`, parent);
    el('span', `${style};white-space:pre`, box, opts.prefix || '');
    const digits = el('span', 'display:inline-flex;align-items:baseline', box);
    el('span', `${opts.unitStyle || style};white-space:pre;margin-left:${opts.unitGap || 0}px`, box, opts.suffix || '');
    // Glyph widths, measured outside the scaled phone.
    const meas = el('span', `position:absolute;left:-9999px;top:0;${style}`, document.body);
    const wOf = {};
    for (const c of '0123456789') { meas.textContent = c; wOf[c] = meas.getBoundingClientRect().width; }
    meas.remove();
    const slots = [];
    const slot = () => {
      const s2 = el('span', `${style};position:relative;display:inline-block;text-align:center;overflow:visible`, null);
      const base = el('span', 'visibility:hidden', s2, '0');
      const mk = () => el('span', `${style};position:absolute;left:0;right:0;top:0;text-align:center`, s2);
      return { s: s2, base, still: mk(), leave: mk(), arrive: mk() };
    };
    function set(from, to, progress, room = 1) {
      let value, into;
      if (to <= from) { value = to; into = 0; } else {
        const c = from + (to - from) * clamp(progress);
        value = Math.floor(c); into = c - value;
        if (value >= to) { value = to; into = 0; }
      }
      const now = String(value), next = into > 0 ? String(value + 1) : now;
      const n = Math.max(now.length, next.length);
      while (slots.length < n) { const o = slot(); digits.insertBefore(o.s, digits.firstChild); slots.unshift(o); }
      while (slots.length > n) { const o = slots.shift(); o.s.remove(); }
      for (let i = 0; i < n; i++) {
        const o = slots[n - 1 - i];
        const a = i < now.length ? now[now.length - 1 - i] : null;
        const b = i < next.length ? next[next.length - 1 - i] : null;
        const w = Math.max(a ? wOf[a] : 0, b ? wOf[b] : 0);
        const isNew = i >= String(from).length;
        const r = isNew ? room : 1;
        o.s.style.width = (w * r).toFixed(2) + 'px';
        o.base.textContent = b || a || '0';
        const dx = opts.centred && isNew ? -(1 - r) * w / 2 : 0;
        const show = (e, ch, move, faint) => {
          if (!ch) { e.style.opacity = 0; return; }
          e.textContent = ch;
          e.style.transform = `translate(${dx.toFixed(2)}px,${move.toFixed(2)}px)`;
          e.style.opacity = (1 - faint).toFixed(3);
          e.style.filter = faint > 0.001 ? `blur(${(3 * faint).toFixed(2)}px)` : 'none';
        };
        if (a === b) { show(o.still, a, 0, 0); show(o.leave, null); show(o.arrive, null); }
        else { show(o.still, null); show(o.leave, a, 12 * into, into); show(o.arrive, b, -12 * (1 - into), 1 - into); }
      }
      return value;
    }
    return { box, set };
  }
  G.parts.countingNumber = countingNumber;

  // ── 1. A blocked app's lock screen (the app's own pictures) ─────────────────
  function lockScreen(scr, file) {
    const bg = el('div', `position:absolute;inset:-60px;background:url("${asset('lock/' + file)}") center/cover;filter:blur(28px) brightness(.92)`, scr);
    void bg;
    const pic = img(scr, 'lock/' + file, 0, 69, 393, 714.5, '-webkit-mask-image:linear-gradient(180deg,transparent 0,#000 46px,#000 calc(100% - 46px),transparent 100%);mask-image:linear-gradient(180deg,transparent 0,#000 46px,#000 calc(100% - 46px),transparent 100%)');
    el('div', `position:absolute;left:24px;top:19.5px;${txt(15, 590, '#fff', 20)}`, scr, '9:41');
    img(scr, 'journey/system_indicators.svg', 291, 20.5, 78, 18, 'filter:brightness(0) invert(1)');
    el('div', 'position:absolute;left:129.5px;top:839px;width:134px;height:5px;border-radius:3px;background:#fff', scr);
    return pic;
  }
  G.scenes.lock = {
    dur: 5.4,
    build(stage, lang, opts = {}) {
      const L = W[lang];
      const P = place(stage, opts);
      lockScreen(P.screen, `how_it_works_lock_empty_${lang}.jpg`);
      const fade = el('div', 'position:absolute;inset:0;background:#000;opacity:0;z-index:40', P.screen);
      P.island();
      const tap = touch(P.screen);
      const capR = caps(stage, opts, [{ t0: 0.15, t1: null, text: L.cap.lock }]);
      return (t) => {
        capR(t);
        tap(t, 3.3, 3.48, 196.5, 643.6);
        fade.style.opacity = (0.85 * ease.inOut(seg(t, 3.7, 4.3))).toFixed(3);
      };
    },
  };

  // ── 2. The push-up camera: the counter only, in violet (owner, Dec 7) ───────
  G.scenes.count = {
    dur: 7.0,
    build(stage, lang, opts = {}) {
      const L = W[lang];
      const P = place(stage, opts);
      const s = P.screen;
      el('div', 'position:absolute;inset:0;background:radial-gradient(120% 80% at 50% 62%,#4A4A55 0%,#2A2A32 55%,#141418 100%)', s);
      el('div', 'position:absolute;left:0;right:0;top:0;height:140px;background:linear-gradient(180deg,rgba(0,0,0,.59),rgba(0,0,0,0))', s);
      const back = el('div', 'position:absolute;left:16px;top:75px;width:44px;height:44px;border-radius:50%;background:rgba(0,0,0,.32);backdrop-filter:blur(8px);display:flex;align-items:center;justify-content:center', s);
      el('img', 'width:20px;height:20px;display:block', back).src = asset('camera/chevron_back_white.svg');
      el('div', `position:absolute;left:60px;right:60px;top:84.5px;text-align:center;${txt(20, 600, '#fff', 25, -0.2)}`, s, L.camera);
      const disc = el('div', 'position:absolute;left:152.5px;top:119px;width:88px;height:88px;border-radius:50%;background:#7448F0;display:flex;flex-direction:column;align-items:center;justify-content:center', s);
      const num = el('div', `${txt(40, 700, '#fff', 48, -0.4)}font-variant-numeric:tabular-nums`, disc, '0');
      el('div', txt(13, 400, '#fff', 18, 0), disc, L.counted);
      const pill = (y, bg) => {
        const p = el('div', `position:absolute;left:196.5px;top:${y}px;transform:translateX(-50%);padding:8px 16px;border-radius:999px;background:${bg};backdrop-filter:blur(8px);display:flex;align-items:center;gap:8px`, s);
        const dot = el('div', 'width:8px;height:8px;border-radius:50%', p);
        const tx = el('div', txt(15, 600, '#fff', 20, -0.1), p);
        return { p, dot, tx };
      };
      const phase = pill(231, 'rgba(0,0,0,.32)');
      const perfect = pill(275, 'rgba(146,104,255,.86)');
      perfect.dot.remove();
      perfect.tx.textContent = L.perfect;
      el('div', `position:absolute;left:24px;right:24px;top:783px;height:44px;border-radius:999px;background:rgba(255,255,255,.85);display:flex;align-items:center;justify-content:center;${txt(17, 600, '#1F2937', 22, -0.2)}`, s, L.endSession);
      P.island();
      const capR = caps(stage, opts, [{ t0: 0.15, t1: null, text: L.cap.count }]);
      const first = 0.9, period = 0.45;
      return (t) => {
        capR(t);
        const k = Math.floor((t - first) / period);
        let count = 0, label = L.ready, colour = '#FFA500';
        if (t >= first) {
          const inRep = (t - first) / period - k;
          count = Math.min(10, k + (inRep >= 0.55 ? 1 : 0));
          if (count >= 10) { label = L.down; colour = '#FF5252'; }
          else if (inRep < 0.55) { label = L.up; colour = '#9268FF'; }
          else { label = L.down; colour = '#FF5252'; }
        }
        num.textContent = String(count);
        phase.tx.textContent = label;
        phase.dot.style.background = colour;
      };
    },
  };

  // ── 3. The reward screen with the scroll bank jar (Figma C1, 3895:46321) ────
  function rewardScreen(s, L, o) {
    el('div', 'position:absolute;inset:0;background:#F8F9FB', s);
    statusBar(s);
    img(s, 'reward/back.svg', 12, 55, 66, 66);
    el('div', `position:absolute;left:0;right:0;top:123px;text-align:center;${txt(28, 700, '#1F2937', 34, -0.3)}`, s, L.timeEarned);
    const card = el('div', 'position:absolute;left:24px;top:181px;width:345px;height:234px;border-radius:22px;background:#fff;box-shadow:0 4px 14px rgba(31,41,56,.07)', s);
    const col = (x, big, small) => {
      const c = el('div', `position:absolute;left:${x}px;width:107.5px;top:${24 + 30}px;text-align:center`, card);
      el('div', txt(28, 700, '#1F2937', 34, -0.3), c, big);
      el('div', txt(13, 400, '#6B7280', 18, -0.1), c, small);
      return c;
    };
    col(16, String(o.pushUps), L.pushUps);
    const earnedCol = col(221.5, L.minShort(o.earned), L.earned);
    const jar = img(card, 'reward/jar.svg', 123.5, 24, 98, 112);
    const bank = countingNumber(card, 'left:0;right:0;top:148px;justify-content:center', txt(40, 700, '#1F2937', 48, -0.4), { suffix: ' ' + L.min, centred: true });
    el('div', `position:absolute;left:0;right:0;top:196px;text-align:center;${txt(13, 400, '#6B7280', 18, -0.1)}`, card, L.inBank);
    goalCard(s, 431, L.toGoal(o.left), o.goalBadge, L.badge[o.goalBadge], o.barW);
    el('div', `position:absolute;left:24px;top:684px;width:166.5px;height:56px;border-radius:999px;background:#7448F0;display:flex;align-items:center;justify-content:center;${txt(17, 590, '#fff', 22, -0.2)}`, s, L.doMore(o.left));
    el('div', `position:absolute;left:202.5px;top:684px;width:166.5px;height:56px;box-sizing:border-box;border-radius:999px;background:#fff;border:1.5px solid #D3C5FD;display:flex;align-items:center;justify-content:center;${txt(17, 590, '#9268FF', 22, -0.2)}`, s, L.backHome);
    tabBar(s, L, 0);
    return { card, jar, bank, earnedCol };
  }
  /* Figma "Goal / Lane": the bar pushes the kettlebell to the goal's badge. */
  function lane(parent, x, y, badge, name, barW) {
    const l = el('div', `position:absolute;left:${x}px;top:${y}px;width:309px;height:64px`, parent);
    el('div', 'position:absolute;left:0;top:42px;width:309px;height:2px;border-radius:1px;background:#D3C5FD', l);
    const bar = el('div', `position:absolute;left:0;top:30px;height:12px;border-radius:6px;background:linear-gradient(90deg,#9268FF,#4F7AFF);width:${barW}px`, l);
    const b = el('div', 'position:absolute;left:261px;top:2px;width:40px;height:40px', l);
    img(b, 'journey/goal_flag.svg', 29.38, -19.38, 16.406, 25.625);
    const tile = el('div', 'position:absolute;left:0;top:0;width:40px;height:40px;box-sizing:border-box;border:1.25px solid #fff;border-radius:10px;overflow:hidden;box-shadow:0 1.25px 3.75px rgba(17,24,39,.12)', b);
    img(tile, `app/rank_${badge}.svg`, -1.25, -1.25, 40, 40);
    el('div', 'position:absolute;inset:-1.25px;background:#808080;mix-blend-mode:saturation', tile);
    el('div', 'position:absolute;inset:-1.25px;background:rgba(255,255,255,.42)', tile);
    el('div', `position:absolute;left:221px;width:120px;top:48px;text-align:center;${txt(13, 590, '#6B7280', 16)}`, l, name);
    const kb = img(l, 'reward/kettlebell.svg', barW - 7.7, 12, 21.4, 30);
    return { l, bar, kb };
  }
  G.parts.lane = lane;
  /* "Home / Daily Goal Card": the line wraps at the card's width and the card grows. */
  function goalCard(s, top, line, badge, name, barW) {
    const goal = el('div', `position:absolute;left:24px;top:${top}px;width:345px;border-radius:22px;background:#fff;filter:drop-shadow(0 4px 7px rgba(31,41,56,.07))`, s);
    const title = el('div', `position:absolute;left:18px;top:18px;width:309px;${txt(17, 590, '#1F2937', 22)}white-space:normal`, goal, line);
    const h = Math.max(22, title.offsetHeight);
    goal.style.height = (18 + h + 14 + 64 + 18) + 'px';
    return lane(goal, 18, 18 + h + 14, badge, name, barW);
  }
  G.scenes.reward = {
    dur: 6.2,
    build(stage, lang, opts = {}) {
      const L = W[lang];
      const P = place(stage, opts);
      const R = rewardScreen(P.screen, L, { pushUps: 20, earned: 10, left: 5, goalBadge: 'fighter', barW: 207.805 });
      const coin = el('div', 'position:absolute;left:0;top:0;width:18px;height:18px;margin:-9px 0 0 -9px;border-radius:50%;background:radial-gradient(circle at 35% 35%,#FFD27A,#F5A623 55%,#D9820A);box-shadow:inset 0 0 0 1.5px #E39518;opacity:0;z-index:5', P.screen);
      P.island();
      const capR = caps(stage, opts, [{ t0: 0.15, t1: null, text: L.cap.reward }]);
      return (t) => {
        capR(t);
        // A coin flies from "10 min earned" into the bank's slot; the bank dips 3 pt.
        const c = ease.inOut(seg(t, 0.9, 1.45));
        const x0 = 24 + 221.5 + 53.75, y0 = 181 + 24 + 30 - 16, x1 = 24 + 123.5 + 49, y1 = 181 + 24 + 22;
        coin.style.left = lerp(x0, x1, c).toFixed(2) + 'px';
        coin.style.top = (lerp(y0, y1, c) - Math.sin(c * Math.PI) * 46).toFixed(2) + 'px';
        coin.style.opacity = (seg(t, 0.85, 0.95) * (1 - seg(t, 1.42, 1.5))).toFixed(3);
        const dip = Math.sin(seg(t, 1.45, 1.85) * Math.PI) * 3;
        R.jar.style.transform = `translateY(${dip.toFixed(2)}px)`;
        // The bank counts from 5 to 15 (ease-out), the new place glides in.
        const p = ease.out(seg(t, 1.5, 3.9));
        const tNew = 1.5 + 2.4 * (1 - Math.cbrt(1 - 0.4));
        R.bank.set(5, 15, p, ease.out(seg(t, tNew, tNew + 0.38)));
      };
    },
  };

  // ── 4. Spending minutes on the lock screen ─────────────────────────────────
  G.scenes.spend = {
    dur: 4.6,
    build(stage, lang, opts = {}) {
      const L = W[lang];
      const P = place(stage, opts);
      lockScreen(P.screen, `how_it_works_lock_minutes_${lang}.jpg`);
      P.island();
      const tap = touch(P.screen);
      const capR = caps(stage, opts, [{ t0: 0.15, t1: null, text: L.cap.spend }]);
      return (t) => { capR(t); tap(t, 2.5, 2.68, 196.5, 643.6); };
    },
  };

  // ── 5. Home (Figma 2812:19425), its numbers counting on the lane's clock ────
  function homeScreen(s, L) {
    el('div', 'position:absolute;inset:0;background:#F8F9FB', s);
    statusBar(s);
    el('div', `position:absolute;left:0;right:0;top:83px;text-align:center;${txt(15, 400, '#6B7280', 18)}`, s, L.bankLabel);
    const bank = countingNumber(s, 'left:0;right:0;top:101px;justify-content:center;height:115px', 'font-family:system-ui,-apple-system,sans-serif;font-size:96px;font-weight:700;color:#9268FF;letter-spacing:-3px;line-height:115px', { suffix: L.min, unitGap: 6, unitStyle: 'font-family:system-ui,-apple-system,sans-serif;font-size:34px;font-weight:700;color:#9268FF;line-height:41px', centred: true });
    const earnedWith = countingNumber(s, 'left:0;right:0;top:218px;justify-content:center', txt(15, 400, '#6B7280', 20, -0.1), { prefix: L.earnedWith[0], suffix: L.earnedWith[1], centred: true });
    const pill = el('div', 'position:absolute;left:196.5px;top:259px;transform:translateX(-50%);padding:8px 14px 8px 18px;border-radius:999px;background:rgba(255,255,255,.7);border:1px solid #D3C5FD;box-shadow:0 4px 14px rgba(31,41,56,.06);display:flex;align-items:center;gap:10px', s);
    el('div', txt(15, 590, '#1F2937', 22, -0.2), pill, L.blockedApps);
    const icons = el('div', 'position:relative;width:53px;height:32px', pill);
    const app = (x, bg, logo) => {
      const tl = el('div', `position:absolute;left:${x}px;top:0;width:32px;height:32px;border-radius:9px;background:#fff`, icons);
      const ic = el('div', `position:absolute;left:2px;top:2px;width:28px;height:28px;border-radius:5.833px;background:${bg};display:flex;align-items:center;justify-content:center`, tl);
      el('img', 'width:15.167px;height:15.167px;display:block', ic).src = asset('home/' + logo);
    };
    app(0, '#000', 'tiktok.svg');
    app(21, '#FF0069', 'instagram.svg');
    el('img', 'width:12px;height:7px;display:block', pill).src = asset('home/chevron.svg');
    const tile = (x, label) => {
      const c = el('div', `position:absolute;left:${x}px;top:330px;width:166.5px;height:88px;border-radius:22px;background:#fff;filter:drop-shadow(0 4px 7px rgba(31,41,56,.07))`, s);
      el('div', `position:absolute;left:16px;top:16px;${txt(13, 400, '#6B7280', 18, -0.1)}`, c, label);
      return countingNumber(c, 'left:16px;top:38px', txt(28, 700, '#1F2937', 34));
    };
    const today = tile(24, L.todayPushUps);
    const mins = tile(202.5, L.todayMinutes);
    const ln = goalCard(s, 430, L.toGoal(8), 'warrior', L.badge.warrior, 207.805);
    const cta = el('div', `position:absolute;left:24px;top:686px;width:345px;height:56px;border-radius:999px;background:#7448F0;display:flex;align-items:center;justify-content:center;gap:8px;${txt(17, 590, '#fff', 22, -0.2)}`, s);
    el('img', 'width:18px;height:6px;display:block', cta).src = asset('home/dumbbell_btn.svg');
    el('span', '', cta, L.doPushUps);
    tabBar(s, L, 0);
    return { bank, earnedWith, today, mins, ln };
  }
  G.scenes.home = {
    dur: 6.4,
    build(stage, lang, opts = {}) {
      const L = W[lang];
      const P = place(stage, opts);
      const H = homeScreen(P.screen, L);
      P.island();
      const capR = caps(stage, opts, [{ t0: 0.15, t1: null, text: L.cap.home }]);
      return (t) => {
        capR(t);
        const p = ease.out(seg(t, 0.9, 2.6));
        H.bank.set(32, 42, p);
        H.earnedWith.set(64, 84, p);
        H.today.set(22, 42, p);
        H.mins.set(11, 21, p);
        const w = 207.805 * (22 + 20 * p) / 42;
        H.ln.bar.style.width = w.toFixed(2) + 'px';
        H.ln.kb.style.left = (w - 7.7).toFixed(2) + 'px';
      };
    },
  };

  // ── 6. The dot climbs with today's push-ups (42 → 50, Warrior) ──────────────
  // Trail points from Figma's "Trail / ahead", from the dot up to 13 pt off
  // Warrior's tile (the app keeps the dot 13 pt from both badges).
  const DOT_PATH = [[210.6, 614.7], [221.2, 606.4], [231.6, 597.8], [238.2, 591.9]];
  function along(pts, f) {
    const seglen = [];
    let total = 0;
    for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seglen.push(d); total += d; }
    let at = f * total;
    for (let i = 0; i < seglen.length; i++) {
      if (at <= seglen[i] || i === seglen.length - 1) { const u = clamp(at / seglen[i]); return [lerp(pts[i][0], pts[i + 1][0], u), lerp(pts[i][1], pts[i + 1][1], u), total]; }
      at -= seglen[i];
    }
    return [...pts[pts.length - 1], total];
  }
  G.scenes.dot = {
    dur: 4.6,
    build(stage, lang, opts = {}) {
      const L = G.strings[lang];
      const LW = W[lang];
      const P = place(stage, opts);
      const J = journeyScreen(P.screen, L);
      // A solid stretch of trail that follows the dot, drawn over the dotted one.
      const NS = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('width', '393'); svg.setAttribute('height', '852');
      svg.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none';
      const dot = J.dot;
      dot.parentNode.insertBefore(svg, dot);
      const defs = document.createElementNS(NS, 'defs');
      defs.innerHTML = '<linearGradient id="dg" x1="130" y1="0" x2="290" y2="0" gradientUnits="userSpaceOnUse"><stop stop-color="#9268FF"/><stop offset="1" stop-color="#4F7AFF"/></linearGradient>';
      svg.appendChild(defs);
      const line = document.createElementNS(NS, 'polyline');
      line.setAttribute('fill', 'none'); line.setAttribute('stroke', 'url(#dg)'); line.setAttribute('stroke-width', '6');
      line.setAttribute('stroke-linecap', 'round'); line.setAttribute('stroke-linejoin', 'round');
      svg.appendChild(line);
      const countBox = J.countText.parentNode.parentNode;
      // The card's line says what is left today.
      const cardLine = J.card.querySelectorAll('div')[2];
      P.island();
      const capR = caps(stage, opts, [{ t0: 0.15, t1: null, text: LW.cap.dot }]);
      const cum = [0];
      for (let i = 1; i < DOT_PATH.length; i++) cum.push(cum[i - 1] + Math.hypot(DOT_PATH[i][0] - DOT_PATH[i - 1][0], DOT_PATH[i][1] - DOT_PATH[i - 1][1]));
      const total = cum[cum.length - 1];
      return (t) => {
        capR(t);
        let today = 42, ff = 0;
        for (let k = 0; k < 7; k++) {
          const ts = 1.0 + k * 0.42;
          if (t >= ts) { today = 43 + k; ff = lerp(k / 8, (k + 1) / 8, ease.out(seg(t, ts, ts + 0.3))); }
        }
        const [x, y] = along(DOT_PATH, ff);
        dot.style.left = (x - 22).toFixed(2) + 'px';
        dot.style.top = (y - 22).toFixed(2) + 'px';
        countBox.style.left = (x - 22 - 59).toFixed(2) + 'px';
        countBox.style.top = (y - 22).toFixed(2) + 'px';
        J.countText.textContent = String(today);
        if (cardLine) cardLine.textContent = LW.moreToday(Math.max(1, 50 - today));
        const pts = [DOT_PATH[0]];
        for (let i = 1; i < DOT_PATH.length && cum[i] < ff * total; i++) pts.push(DOT_PATH[i]);
        pts.push([x, y]);
        line.setAttribute('points', pts.map((p) => p.map((v) => v.toFixed(2)).join(',')).join(' '));
      };
    },
  };

  // ── 7. The dial, turning (for the page's daily goal section) ───────────────
  G.scenes.dial = {
    dur: 9.0,
    build(stage, lang, opts = {}) {
      const L = G.strings[lang];
      const P = place(stage, opts);
      journeyScreen(P.screen, L);
      const names = lang === 'de'
        ? { rookie: 'Neuling', squire: 'Knappe', fighter: 'Kämpfer', warrior: 'Krieger', knight: 'Ritter', centurion: 'Zenturio', gladiator: 'Gladiator', champion: 'Champion', spartan: 'Spartaner', legend: 'Legende', titan: 'Titan', emperor: 'Kaiser' }
        : { rookie: 'Rookie', squire: 'Squire', fighter: 'Fighter', warrior: 'Warrior', knight: 'Knight', centurion: 'Centurion', gladiator: 'Gladiator', champion: 'Champion', spartan: 'Spartan', legend: 'Legend', titan: 'Titan', emperor: 'Emperor' };
      const Sh = goalSheet(P.screen, { ...L, badgeNames: names });
      Sh.dim.style.opacity = 1;
      Sh.sheet.style.transform = 'none';
      P.island();
      const { angleOf, valueAt, badgeAt, goalMinutes } = G.ladder;
      // 100 → 150 → 75 → 100, with rests.
      const keys = [[0, 100], [1.2, 100], [3.0, 150], [4.2, 150], [6.2, 75], [7.4, 75], [8.6, 100], [9.0, 100]];
      const angleAt = (t) => {
        for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) {
          const [ta, va] = keys[i - 1], [tb, vb] = keys[i];
          return lerp(angleOf(va), angleOf(vb), ease.inOut(seg(t, ta, tb)));
        }
        return angleOf(100);
      };
      // When the badge on show changes (sampled), for the icon's fade.
      const swaps = [];
      let last = badgeAt(100);
      for (let i = 0; i <= 900; i++) { const tt = i / 100; const b = badgeAt(valueAt(angleAt(tt))); if (b !== last) { swaps.push([tt, last, b]); last = b; } }
      const allIcons = {};
      const iconFor = (k) => {
        if (!allIcons[k]) allIcons[k] = Sh.icons[k] || img(Sh.sheet, `app/rank_${k}.svg`, 136.5, 29, 120, 120, 'opacity:0');
        return allIcons[k];
      };
      for (const k of ['centurion', 'gladiator', 'knight', 'warrior']) iconFor(k);
      return (t) => {
        const a = angleAt(t);
        Sh.setAngle(a);
        const v = valueAt(a);
        Sh.num.textContent = String(v);
        Sh.mins.textContent = L.minutes(goalMinutes(v));
        let shown = badgeAt(100), outOf = null, outP = 0, inP = 1;
        for (const [ts, from, to] of swaps) if (t >= ts) { shown = to; outOf = from; outP = ease.in(seg(t, ts, ts + 0.12)); inP = ease.out(seg(t, ts + 0.12, ts + 0.3)); }
        for (const k of Object.keys(allIcons)) {
          const e = allIcons[k];
          if (k === shown) { e.style.opacity = inP.toFixed(3); e.style.transform = `translateY(${(4 * (1 - inP)).toFixed(2)}px)`; }
          else if (k === outOf) { e.style.opacity = (1 - outP).toFixed(3); e.style.transform = 'none'; }
          else e.style.opacity = 0;
        }
      };
    },
  };

  // ── 8. Closing card ────────────────────────────────────────────────────────
  G.scenes.outro = {
    dur: 4.6,
    build(stage, lang) {
      const L = W[lang];
      const box = el('div', 'position:absolute;left:0;right:0;top:300px;display:flex;flex-direction:column;align-items:center;gap:18px', stage);
      const icon = el('img', 'width:132px;height:132px;border-radius:30px;display:block;box-shadow:0 10px 26px rgba(17,24,39,.14)', box);
      icon.src = asset('brand/app_logo.png');
      const name = el('div', txt(40, 700, '#1F2937', 46, -0.8), box, 'PumpToUnlock');
      const line = el('div', txt(22, 500, '#4B5563', 28, -0.2), box, L.store);
      return (t) => {
        const a = ease.out(seg(t, 0.1, 0.7));
        const b = ease.out(seg(t, 0.35, 0.95));
        const c = ease.out(seg(t, 0.6, 1.2));
        icon.style.opacity = a.toFixed(3); icon.style.transform = `translateY(${(14 * (1 - a)).toFixed(2)}px)`;
        name.style.opacity = b.toFixed(3); name.style.transform = `translateY(${(12 * (1 - b)).toFixed(2)}px)`;
        line.style.opacity = c.toFixed(3); line.style.transform = `translateY(${(10 * (1 - c)).toFixed(2)}px)`;
      };
    },
  };
})();
