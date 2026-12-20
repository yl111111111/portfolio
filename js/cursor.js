/* INNER SPACE 1.2 — cursor: a small orbit (dot + ring) and a trail of pearl dust.
   Mouse only; off for touch screens and reduced motion. */
(function () {
  if (!matchMedia('(pointer: fine)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const root = document.documentElement;
  const dot = document.createElement('div'), ring = document.createElement('div'), label = document.createElement('span');
  dot.className = 'cur-dot'; ring.className = 'cur-ring'; label.textContent = 'View'; ring.append(label);
  const trail = document.createElement('canvas'); trail.className = 'cur-trail';
  [trail, ring, dot].forEach(e => { e.setAttribute('aria-hidden', 'true'); document.body.append(e); });
  root.classList.add('cursor-on');

  let x = -100, y = -100, rx = -100, ry = -100, size = 34, want = 34, seen = false, view = 0, viewTo = 0, down = 0;
  const ctx = trail.getContext('2d'); let W = 0, H = 0, dpr = 1;
  const fit = () => { dpr = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; trail.width = W * dpr; trail.height = H * dpr; };
  fit(); addEventListener('resize', fit);

  const dust = []; let lx = null, ly = null, speed = 0;
  // pearl dust: tiny bright specks in soft pearl tints, plus a few large out-of-focus discs for depth
  const TINTS = ['246,240,236', '240,226,226', '232,236,244', '245,234,218'];
  function spawn(px, py, vx0, vy0) {
    const bokeh = Math.random() < .12;
    dust.push({ x: px + (Math.random() - .5) * 14, y: py + (Math.random() - .5) * 14,
      vx: vx0 * .03 + (Math.random() - .5) * .35, vy: vy0 * .03 + (Math.random() - .5) * .35 - .12,
      age: 0, life: bokeh ? 1.6 + Math.random() * 1.2 : 1.1 + Math.random() * 1.1,
      r: bokeh ? 5 + Math.random() * 7 : .45 + Math.random() * .9, bokeh, ph: Math.random() * 6.28,
      c: TINTS[(Math.random() * TINTS.length) | 0], a: bokeh ? .06 + Math.random() * .05 : .55 + Math.random() * .45 });
  }
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    x = e.clientX; y = e.clientY; seen = true; root.classList.add('cursor-seen');
    if (lx !== null) {
      const dx = x - lx, dy = y - ly, d = Math.hypot(dx, dy); speed = Math.min(60, d);
      const n = Math.min(4, Math.floor(d / 14) + (Math.random() < .5 ? 1 : 0));
      for (let i = 0; i < n; i++) { const t = i / n; spawn(lx + dx * t, ly + dy * t, dx, dy); }
      if (dust.length > 220) dust.splice(0, dust.length - 220);
    }
    lx = x; ly = y;
    const t = e.target.closest ? e.target.closest('a, button, select, [role="button"]') : null;
    const obj = e.target.closest ? e.target.closest('.space-item, .work-fig, .cont, .pv-next') : null;
    want = obj ? 74 : t ? 46 : 34; viewTo = obj ? 1 : 0;
  }, { passive: true });
  root.addEventListener('mouseleave', () => { seen = false; root.classList.remove('cursor-seen'); lx = ly = null; });
  addEventListener('pointerdown', () => { down = 1; }, { passive: true });

  let last = performance.now();
  function tick(now) {
    requestAnimationFrame(tick);
    const dt = Math.min(.05, (now - last) / 1000); last = now; const k = f => 1 - Math.pow(1 - f, dt * 60);
    rx += (x - rx) * k(.18); ry += (y - ry) * k(.18); size += (want - size) * k(.16); view += (viewTo - view) * k(.15); down += (0 - down) * k(.12);
    dot.style.transform = `translate3d(${x}px,${y}px,0) translate(-50%,-50%) scale(${1 - view * .4})`;
    ring.style.transform = `translate3d(${rx}px,${ry}px,0) translate(-50%,-50%) rotate(${(now / 40) % 360}deg)`;
    ring.style.width = ring.style.height = (size * (1 - down * .15)).toFixed(1) + 'px';
    label.style.opacity = view.toFixed(3); label.style.transform = `translate(-50%,-50%) rotate(${-(now / 40) % 360}deg)`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    if (seen && Math.random() < .05) spawn(x, y, 0, 0);          // a speck now and then while the mouse rests
    ctx.globalCompositeOperation = 'lighter';
    for (let i = dust.length - 1; i >= 0; i--) {
      const p = dust[i]; p.age += dt; if (p.age >= p.life) { dust.splice(i, 1); continue; }
      const u = p.age / p.life, fade = Math.sin(Math.PI * Math.min(1, u * 1.15));   // fade in, then out
      p.ph += dt * 1.6; p.vx *= .985; p.vy = p.vy * .985 - .004;                       // weightless: slows down and rises a little
      p.x += p.vx + Math.sin(p.ph) * .12; p.y += p.vy;
      if (p.bokeh) {
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
        g.addColorStop(0, `rgba(${p.c},${p.a * fade * .6})`); g.addColorStop(.75, `rgba(${p.c},${p.a * fade})`); g.addColorStop(1, `rgba(${p.c},0)`);
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
      } else {
        const tw = .75 + .25 * Math.sin(p.ph * 3.1), a = p.a * fade * tw, R = p.r * 3.2;
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, R);
        g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(.22, `rgba(${p.c},${a * .55})`); g.addColorStop(1, `rgba(${p.c},0)`);
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, R, 0, 6.283); ctx.fill();
      }
    }
    ctx.globalCompositeOperation = 'source-over';
  }
  requestAnimationFrame(tick);
})();
