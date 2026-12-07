/* The whole video: the scenes one after another, each faded into the next. */
(function () {
  'use strict';
  const G = window.GUIDE;
  const { seg, ease, el } = G.util;
  // [scene, seconds of it used]
  G.ORDER = [['lock', 4.5], ['count', 6.4], ['reward', 5.2], ['spend', 3.8], ['home', 5.6], ['climb', 8.0], ['dot', 4.6], ['badge', 8.0], ['flag', 10.4], ['outro', 4.6]];
  const FADE = 0.35;
  /* A short chain of scenes for one page section, with the page's options. */
  G.chain = function (names, lang, opts) {
    const parts = [];
    let at = 0;
    for (const name of names) {
      const sc = G.scenes[name];
      if (!sc) continue;
      const len = (G.ORDER.find((o) => o[0] === name) || [name, sc.dur])[1];
      parts.push({ name, len, start: at });
      at += len - FADE;
    }
    const dur = at + FADE;
    return {
      dur,
      build(stage) {
        for (const p of parts) {
          p.box = el('div', 'position:absolute;inset:0;opacity:0', stage);
          p.render = G.scenes[p.name].build(p.box, lang, opts);
        }
        return (t) => {
          for (const p of parts) {
            const local = t - p.start;
            const on = local > -0.001 && local < p.len;
            p.box.style.display = on ? 'block' : 'none';
            if (!on) continue;
            const a = p === parts[0] ? 1 : ease.inOut(seg(local, 0, FADE));
            const b = p === parts[parts.length - 1] ? 0 : ease.inOut(seg(local, p.len - FADE, p.len));
            p.box.style.opacity = (a * (1 - b)).toFixed(3);
            p.render(Math.max(0, local));
          }
        };
      },
    };
  };
  G.sequence = function (lang) {
    const parts = [];
    let at = 0;
    for (const [name, len] of G.ORDER) {
      if (!G.scenes[name]) continue;
      parts.push({ name, len, start: at });
      at += len - FADE;
    }
    const dur = at + FADE;
    return {
      dur,
      parts,
      build(stage) {
        for (const p of parts) {
          p.box = el('div', 'position:absolute;inset:0;opacity:0', stage);
          p.render = G.scenes[p.name].build(p.box, lang);
        }
        return (t) => {
          for (const p of parts) {
            const local = t - p.start;
            const on = local > -0.001 && local < p.len;
            p.box.style.display = on ? 'block' : 'none';
            if (!on) continue;
            const first = p === parts[0], last = p === parts[parts.length - 1];
            const a = first ? 1 : ease.inOut(seg(local, 0, FADE));
            const b = last ? 0 : ease.inOut(seg(local, p.len - FADE, p.len));
            p.box.style.opacity = (a * (1 - b)).toFixed(3);
            p.render(Math.max(0, local));
          }
        };
      },
    };
  };
})();
