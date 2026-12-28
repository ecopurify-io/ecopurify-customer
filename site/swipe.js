/* Left and right swipes that follow the finger, on every screen.
   o: { on(target) may a swipe start here, has(dir) is there a page that way, el() what moves, begin(dir) and move(x) for a page shown alongside, go(dir) change the page, after() } */
window.epSwipe = (doc, o) => {
  const win = doc.defaultView, still = () => win.matchMedia('(prefers-reduced-motion:reduce)').matches, EDGE = 22; // the phone's own back gesture lives at the edges
  let x0, y0, dx = 0, st = 0, el, vx, lx, lt, raf = 0, dir = 0, W = 1;
  const set = x => { el.style.transform = x ? `translate3d(${x}px,0,0)` : ''; o.move && o.move(x, W); };
  const paint = () => { raf = 0; if (st === 2) set(dx); };
  const scrollsX = t => { for (let e = t; e && e !== doc.body; e = e.parentElement) if (e.scrollWidth > e.clientWidth + 4 && /(auto|scroll)/.test(win.getComputedStyle(e).overflowX)) return true; return false; };
  const slide = (from, to, ms, ease) => new Promise(ok => {
    if (still() || ms < 20) { set(to); return ok(); }
    const t0 = win.performance.now(), step = t => { const p = Math.min(1, Math.max(0, (t - t0) / ms)); set(from + (to - from) * ease(p)); p < 1 ? win.requestAnimationFrame(step) : ok(); }; win.requestAnimationFrame(step);
  });
  const out3 = p => 1 - Math.pow(1 - p, 3), lin = p => p;
  const end = () => { if (el) { set(0); el.style.willChange = ''; } st = 0; dir = 0; win.epDrag = false; o.after && o.after(); };
  doc.addEventListener('touchstart', e => {
    if (st === 3) return; if (st === 2) { return; } st = 0;
    const p = e.touches[0]; W = win.innerWidth || 1;
    if (e.touches.length !== 1 || p.clientX < EDGE || p.clientX > W - EDGE || !e.target.closest || e.target.closest('input,select,textarea,canvas,[contenteditable]') || !o.on(e.target) || scrollsX(e.target)) return;
    x0 = lx = p.screenX; y0 = p.screenY; lt = e.timeStamp; vx = dx = 0; st = 1;
  }, { passive: true });
  doc.addEventListener('touchmove', e => {
    if (st !== 1 && st !== 2) return;
    if (e.touches.length !== 1) { if (st === 1) st = 0; return; }
    const p = e.touches[0], x = p.screenX - x0, y = p.screenY - y0;
    if (st === 1) {
      if (Math.abs(x) < 8 && Math.abs(y) < 8) return;
      if (Math.abs(x) < Math.abs(y) * 1.2) { st = 0; return; }
      el = o.el(); if (!el) { st = 0; return; }
      st = 2; win.epDrag = true; x0 = p.screenX; el.style.willChange = 'transform'; el.getAnimations && el.getAnimations().forEach(a => a.finish());
    }
    let d = p.screenX - x0; const want = d < 0 ? 1 : -1, ok = d !== 0 && o.has(want);
    if (d && want !== dir) { dir = want; if (o.begin) o.begin(ok ? want : 0, W); }
    const dt = e.timeStamp - lt; if (dt > 0) { vx = .7 * (p.screenX - lx) / dt + .3 * vx; lx = p.screenX; lt = e.timeStamp; }
    dx = ok ? d : d * .22; if (!raf) raf = win.requestAnimationFrame(paint);
  }, { passive: true });
  const up = async e => {
    if (st === 1) { st = 0; return; } if (st !== 2) return;
    st = 3; if (raf) { win.cancelAnimationFrame(raf); raf = 0; }
    if (e.timeStamp - lt > 90) vx = 0;
    const d = dx < 0 ? 1 : -1, go = e.type === 'touchend' && dx && o.has(d) && (Math.abs(dx) > W * .28 && vx * -d > -.1 || Math.abs(dx) > 18 && vx * -d > .35);
    if (!go) { await slide(dx, 0, Math.min(220, 90 + Math.abs(dx)), out3); return end(); }
    const to = -d * W; await slide(dx, to, Math.max(110, Math.min(230, (W - Math.abs(dx)) / Math.max(1.6, Math.abs(vx)))), o.begin ? out3 : lin);
    if (o.close) { o.go(d); return end(); }
    if (o.begin) { await o.go(d); el = o.el(); return end(); } // the next page is already in place
    await o.go(d); const next = o.el(); if (next !== el) { el.style.transform = el.style.willChange = ''; el = next; }
    if (el) await slide(-to * .35, 0, 200, out3); end();
  };
  doc.addEventListener('touchend', up, { passive: true }); doc.addEventListener('touchcancel', up, { passive: true });
};
