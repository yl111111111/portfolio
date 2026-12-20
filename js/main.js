/* INNER SPACE 2.0 — portfolio page logic (index.html, project.html, about.html).
   Stage 01 Zero Gravity → Stage 02 Gravity Alignment → Stage 03 Selected Works → Stage 04 project view.
   Works come from data/projects.json (data/projects.js for file:// previews). No libraries. */
(function () {
  'use strict';
  const doc = document, root = doc.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const params = new URLSearchParams(location.search);
  const PAGE = doc.body.dataset.page || 'home';   // home | project | about
  const DEV = params.has('drafts');               // ?drafts=1 shows draft projects and planned sections
  const el = (t, c, txt) => { const e = doc.createElement(t); if (c) e.className = c; if (txt != null) e.textContent = txt; return e; };
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const safe = s => typeof s === 'string' && (/^assets\/[\w\-./]+$/.test(s) && !s.includes('..') || /^https:\/\//.test(s));

  /* ---------- categories (order = order in the Works menu) ---------- */
  const CATS = [['Product', 'Product Content'], ['Campaign', 'Campaign Design'], ['Motion', 'Motion Design'], ['UI', 'UI/UX Design'], ['Visual', 'Visual Design'], ['Branding', 'Branding']];
  const catName = c => (CATS.find(x => x[0] === c) || [c, c])[1];
  const kindOf = p => p.interaction || (p.category === 'UI' ? 'unfold' : p.category === 'Motion' ? 'motion' : 'satellite');
  const objOf = p => Object.assign({ kind: p.category === 'UI' ? 'phone' : p.category === 'Motion' ? 'frame' : 'cutout', src: p.cover }, p.object || {});

  /* one renderer for every place a work's object appears, so the floating object and its place in the layout look the same */
  function renderObject(p, eager) {
    const o = objOf(p); let box;
    const img = el('img'); img.alt = ''; img.decoding = 'async'; img.loading = eager ? 'eager' : 'lazy'; if (safe(o.src)) img.src = o.src;
    if (o.kind === 'phone') { box = el('div', 'obj obj-phone'); const sc = el('div', 'screen'); sc.append(img); box.append(sc); }
    else if (o.kind === 'frame') { box = el('div', 'obj obj-frame'); box.append(img); }
    else { box = el('div', 'obj obj-cutout'); box.append(img); }
    box.dataset.kind = o.kind; return box;
  }
  function renderMedia(m, title, main) {
    let e;
    if (m.type === 'video' && safe(m.src)) {
      e = el('video'); e.src = m.src; if (safe(m.poster)) e.poster = m.poster; e.muted = true; e.loop = true; e.playsInline = true;
      e.preload = main ? 'auto' : 'metadata'; e.setAttribute('aria-label', title + (m.role ? ' — ' + m.role : '')); e.controls = !!main;
    } else if (m.type === 'vimeo') {
      const url = vimeoEmbed(m.src);
      if (url) { e = el('div', 'video-frame'); const r = ['16:9', '9:16', '1:1'].includes(m.ratio) ? m.ratio : '16:9'; e.style.aspectRatio = r.replace(':', ' / '); e.dataset.ratio = r;
        const f = el('iframe'); f.src = url; f.title = title + ' — video'; f.loading = 'lazy'; f.allow = 'fullscreen; picture-in-picture'; f.allowFullscreen = true; e.append(f); }
    } else if (safe(m.src)) { e = el('img'); e.src = m.src; e.alt = title + (m.role ? ' — ' + m.role : ''); e.decoding = 'async'; e.loading = main ? 'eager' : 'lazy'; }
    return e || el('div', 'media-missing');
  }

  function vimeoEmbed(raw) {
    try {
      const u = new URL(String(raw || '').trim()); if (u.protocol !== 'https:' || u.username || u.password || u.port) return '';
      let m; if (u.hostname === 'vimeo.com' || u.hostname === 'www.vimeo.com') m = u.pathname.match(/^\/(\d+)(?:\/([a-zA-Z0-9]+))?\/?$/);
      else if (u.hostname === 'player.vimeo.com') m = u.pathname.match(/^\/video\/(\d+)\/?$/);
      if (!m) return ''; const h = m[2] || u.searchParams.get('h'); if (h && !/^[a-zA-Z0-9]+$/.test(h)) return '';
      return 'https://player.vimeo.com/video/' + m[1] + (h ? '?h=' + h : '');
    } catch (err) { return ''; }
  }
  const httpsLink = s => { try { const u = new URL(String(s || '')); return u.protocol === 'https:' ? u.href : ''; } catch (e) { return ''; } };

  /* ---------- page skeleton ---------- */
  let works = [], floats = [], current = null;
  const header = el('header', 'top');
  const brand = el('a', 'brand', 'INNER SPACE'); brand.href = '#home';
  const nav = el('nav', 'nav'); nav.setAttribute('aria-label', 'Main');
  const worksBtn = el('button', 'nav-btn', 'Works'); worksBtn.type = 'button'; worksBtn.setAttribute('aria-expanded', 'false'); worksBtn.setAttribute('aria-controls', 'works-menu');
  const aboutA = el('a', 'nav-btn', 'About'); aboutA.href = '#about';
  const where = el('span', 'where'); where.setAttribute('aria-live', 'polite');
  const homeA = el('a', 'home-btn', 'Home ↑'); homeA.href = '#home';
  const menu = el('div', 'menu'); menu.id = 'works-menu'; menu.hidden = true;
  header.append(brand, nav, where, homeA);

  const main = el('main'); main.id = 'main';
  const hero = el('section', 'hero'); hero.id = 'home'; hero.setAttribute('aria-label', 'INNER SPACE — Beauty & Content Design Portfolio');
  const copy = el('div', 'hero-copy');
  copy.append(el('p', 'kicker', 'INNER SPACE'), el('h1', '', 'Beauty & Content Design Portfolio'), el('p', 'tag', 'Beauty in its own orbit.'));
  const disc = el('p', 'disc', 'Motion · Product Content · Campaign · UI/UX · Visual · Branding');
  copy.append(disc);
  const hint = el('p', 'hero-hint'); hint.append(el('span', 'h-d', 'Scroll to align the works · click one to open it'), el('span', 'h-m', 'Tap a work to open · scroll to align'));
  hero.append(copy, hint);

  const sec = el('section', 'works'); sec.id = 'works'; sec.setAttribute('aria-label', 'Selected works');
  const sh = el('div', 'works-head'); const shc = el('span', 'eyebrow');
  sh.append(el('h2', '', 'Selected Works'), shc); sec.append(sh);
  const list = el('div', 'works-list'); sec.append(list);

  const about = el('section', 'about'); about.id = 'about';
  // About and contact come from data/site.js (window.SITE). Empty fields are not shown.
  (function () {
    const S = window.SITE || {}; about.append(el('p', 'eyebrow', Array.isArray(S.contact) && S.contact.length ? 'About / Contact' : 'About'), el('h2', '', S.name ? S.name + '.' : 'About.'));
    const ab = el('div', 'about-grid'); const intro = el('div', 'about-intro');
    (Array.isArray(S.intro) ? S.intro : [S.intro || 'Portfolio introduction and contact information will appear here.']).forEach(t => t && intro.append(el('p', '', t)));
    if (S.role) intro.prepend(el('p', 'about-role', S.role));
    const ct = el('dl', 'about-contact');
    (Array.isArray(S.contact) ? S.contact : []).forEach(c => { if (!c || !c.label || !c.value) return; ct.append(el('dt', '', c.label)); const dd = el('dd'); const href = c.href && (/^mailto:[^\s@]+@[^\s@]+$/.test(c.href) ? c.href : httpsLink(c.href)); if (href) { const a = el('a', '', c.value); a.href = href; if (!href.startsWith('mailto:')) { a.target = '_blank'; a.rel = 'noopener noreferrer'; } dd.append(a); } else dd.textContent = c.value; ct.append(dd); });
    const fx = el('dl', 'about-contact');
    (Array.isArray(S.facts) ? S.facts : []).forEach(f => { if (f && f.label && f.value) fx.append(el('dt', '', f.label), el('dd', '', f.value)); });
    if (Array.isArray(S.tools) && S.tools.length) { fx.append(el('dt', '', 'Tools')); const dd = el('dd', 'tools'); S.tools.forEach(t => dd.append(el('span', 'tool', t))); fx.append(dd); }
    if (ct.children.length) { [...ct.children].forEach(c => fx.append(c)); }
    ab.append(intro); if (fx.children.length) ab.append(fx); about.append(ab);
  })();
  const foot = el('footer'); const top = el('a', '', 'Back to top ↑'); top.href = '#home'; foot.append(el('span', '', 'INNER SPACE / 2.0'), top);
  if (PAGE === 'project') main.append(foot); else if (PAGE === 'about') main.append(about, foot); else main.append(hero, sec, about, foot);

  const layer = el('div', 'orbit-layer'); layer.setAttribute('aria-hidden', 'false');
  const orbitSvg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg'); orbitSvg.setAttribute('class', 'orbit-lines'); orbitSvg.setAttribute('aria-hidden', 'true'); layer.append(orbitSvg);

  const pv = el('div', 'pv'); pv.id = 'project-view'; pv.hidden = true; pv.setAttribute('role', 'dialog'); pv.setAttribute('aria-modal', 'false'); pv.setAttribute('aria-label', 'Project');
  if (DEV) { const b = el('div', 'dev-badge', 'Draft mode — drafts and planned sections are visible'); doc.body.append(b); }
  if (PAGE === 'home') main.insertBefore(pv, about); else if (PAGE === 'project') main.insertBefore(pv, foot);
  doc.body.append(header); if (PAGE === 'home') doc.body.append(layer); doc.body.append(main);
  if (PAGE !== 'home') { root.classList.add('aligned', 'subpage'); brand.href = homeA.href = 'index.html'; aboutA.href = PAGE === 'about' ? '#about' : 'about.html'; }
  pv.addEventListener('click', e => { if (!current) return; if (e.target.closest('a,button,video,iframe,.video-frame,.pv-lead,.pv-details,.pv-text,figcaption,.step-txt,.pv-process ol,.sat,.zoomable')) return; closeProject(); });

  /* ---------- data ---------- */
  function normalize(p) {
    if (typeof p.tools === 'string') p.tools = p.tools.split(',');
    p.tools = Array.isArray(p.tools) ? p.tools.map(t => String(t).trim()).filter(Boolean) : [];
    p.layout = /^[ABC]$/.test(p.layout) ? p.layout : (p.category === 'Product' ? 'B' : 'A');
    if (!p.cover && Array.isArray(p.media) && p.media[0]) p.cover = p.media[0].poster || p.media[0].src;
    return p;
  }
  function load(data) {
    works = (Array.isArray(data) ? data : []).filter(p => p && typeof p.id === 'string' && /^[\w-]+$/.test(p.id) && (p.visibility === 'public' || (DEV && p.visibility === 'draft')))
      .map(normalize).sort((a, b) => (a.order || 99) - (b.order || 99) || String(b.updated || '').localeCompare(String(a.updated || '')));
    works.forEach((p, i) => p._i = i);
    build();
  }

  /* ---------- Stage 03 — Selected Works, an editorial layout (not cards) ---------- */
  const PATTERNS = ['wide', 'right', 'small', 'feature', 'left'];
  function build() {
    shc.textContent = String(works.length).padStart(2, '0') + ' works';
    const cats = CATS.filter(([c]) => works.some(p => p.category === c));
    if (cats.length > 1) {
      const fl = el('div', 'filter'); fl.setAttribute('role', 'group'); fl.setAttribute('aria-label', 'Filter by category');
      [['all', 'All']].concat(cats.map(([c]) => [c, catName(c)])).forEach(([c, label], k) => {
        const b = el('button', 'filter-btn', label); b.type = 'button'; b.setAttribute('aria-pressed', k ? 'false' : 'true');
        b.onclick = () => { fl.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); works.forEach(p => { p._work.hidden = c !== 'all' && p.category !== c; }); shc.textContent = String(works.filter(p => !p._work.hidden).length).padStart(2, '0') + ' works'; };
        fl.append(b);
      });
      sh.append(fl);
    }
    let lastCat = null;
    works.forEach((p, i) => {
      const w = el('article', 'work'); w.id = 'w-' + p.id; w.dataset.cat = p.category; w.dataset.kind = objOf(p).kind;
      const fig = el('a', 'work-fig'); fig.href = '#work/' + p.id; fig.setAttribute('aria-label', 'Open ' + p.title + ' — ' + catName(p.category));
      const glow = el('i', 'glow'); glow.setAttribute('aria-hidden', 'true'); if (p.tint) w.style.setProperty('--tint', p.tint);
      fig.append(glow, renderObject(p, i < 3));
      const meta = el('div', 'work-meta');
      const cat = el('p', 'work-cat'); cat.append(el('span', 'num', String(i + 1).padStart(2, '0')), el('span', '', catName(p.category)));
      const h = el('h3'); const ha = el('a', '', p.title); ha.href = '#work/' + p.id; h.append(ha);
      meta.append(cat, h);
      if (p.concept) meta.append(el('p', 'work-concept', p.concept));
      const info = [p.type, p.year].filter(Boolean).join(' · '); if (info) meta.append(el('p', 'work-info', info));
      const open = el('a', 'work-open', 'View project'); open.href = '#work/' + p.id; open.setAttribute('aria-hidden', 'true'); open.tabIndex = -1; meta.append(open);
      if (p.category !== lastCat) { w.dataset.first = '1'; lastCat = p.category; }
      w.append(fig, meta); list.append(w);
      [fig, ha, open].forEach(a => a.addEventListener('click', e => { e.preventDefault(); openProject(p.id, fig.querySelector('.obj')); }));
      fig.addEventListener('pointerenter', () => focusWork(i, true)); fig.addEventListener('pointerleave', () => focusWork(i, false));
      p._slot = fig.querySelector('.obj'); p._work = w;
    });
    works.forEach(p => { const a = el('a', 'nav-btn nav-work', p.title); a.href = PAGE === 'about' ? 'index.html#work/' + p.id : PAGE === 'project' ? 'project.html?id=' + p.id : '#work/' + p.id; a.dataset.id = p.id; if (PAGE !== 'about') a.addEventListener('click', e => { e.preventDefault(); openProject(p.id, PAGE === 'home' ? p._slot : null); }); nav.append(a); });
    nav.append(aboutA);
    if (PAGE === 'home') buildFloats();
    if (PAGE === 'project') { const id = params.get('id'); const p = works.find(x => x.id === id) || works[0]; if (p) openProject(p.id); else pv.append(el('p', 'pv-empty', 'No project found.')); }
    else route(true);
    if (PAGE === 'home') addEventListener('hashchange', () => route(false));
    requestAnimationFrame(frame);
  }

  /* ---------- Works menu: categories and projects, one click away ---------- */
  function buildMenu() {
    menu.replaceChildren();
    const inner = el('div', 'menu-inner');
    CATS.forEach(([c]) => {
      const ps = works.filter(p => p.category === c); if (!ps.length) return;
      const col = el('div', 'menu-col');
      const ch = el('a', 'menu-cat', catName(c)); ch.href = '#w-' + ps[0].id;
      ch.addEventListener('click', e => { e.preventDefault(); closeMenu(); closeProject(true); ps[0]._work.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' }); });
      col.append(ch);
      ps.forEach(p => {
        const a = el('a', 'menu-item'); a.href = '#work/' + p.id; a.dataset.id = p.id;
        const t = el('span', 'mi-thumb'); t.append(renderObject(p, false)); a.append(t, el('span', 'mi-name', p.title));
        a.addEventListener('click', e => { e.preventDefault(); closeMenu(); openProject(p.id, t.querySelector('.obj')); });
        col.append(a);
      });
      inner.append(col);
    });
    menu.append(inner);
  }
  function openMenu() { menu.hidden = false; worksBtn.setAttribute('aria-expanded', 'true'); root.classList.add('menu-open'); }
  function closeMenu() { menu.hidden = true; worksBtn.setAttribute('aria-expanded', 'false'); root.classList.remove('menu-open'); }
  worksBtn.addEventListener('click', () => menu.hidden ? openMenu() : closeMenu());
  doc.addEventListener('pointerdown', e => { if (!menu.hidden && !menu.contains(e.target) && e.target !== worksBtn) closeMenu(); });
  [brand, homeA].forEach(a => a.addEventListener('click', e => { if (PAGE !== 'home') return; e.preventDefault(); closeMenu(); closeProject(true); history.replaceState(null, '', location.pathname + location.search); scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); }));
  aboutA.addEventListener('click', e => { if (PAGE === 'project') return; e.preventDefault(); closeMenu(); closeProject(true); about.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); });
  top.addEventListener('click', e => { e.preventDefault(); scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); });

  /* ---------- Stage 01 — Zero Gravity: the same objects, floating ---------- */
  /* fallback positions when there is no 3D: centre x %, centre y %, width % of the screen width, tilt */
  /* [tilt, lean forward/back, turn left/right] in degrees for the floating state; all go to 0 when aligned */
  const FLOAT_TILT = [[-13, 10, -14], [16, -12, 18], [-21, 14, 10], [11, -8, -20], [24, 12, 14], [-9, -14, 16], [18, 8, -12], [-15, -10, 8]];
  const FALL_D = [[57, 46, 25, -4], [80, 27, 14, 5], [76, 70, 11, -3], [27, 24, 8, 4], [33, 44, 11, -5], [90, 52, 8, 3], [12, 40, 7, -2], [48, 18, 6, 4]];
  const FALL_M = [[55, 42, 52, -4], [77, 18, 28, 5], [78, 64, 25, -3], [22, 17, 17, 4], [17, 60, 15, -5], [86, 84, 12, 3]];
  function buildFloats() {
    const n = Math.min(works.length, 8);
    floats = works.slice(0, n).filter(p => p.featured !== false).map((p, k) => {
      const a = el('a', 'space-item'); a.href = '#work/' + p.id; a.dataset.id = p.id; a.setAttribute('aria-label', p.title + ' — ' + catName(p.category));
      const v = el('div', 'space-visual'); v.append(renderObject(p, true));
      const cap = el('span', 'space-cap'); cap.append(el('b', '', p.title), el('span', '', catName(p.category)));
      a.append(v, cap); layer.append(a);
      a.addEventListener('click', e => { e.preventDefault(); openProject(p.id, v.querySelector('.obj')); });
      a.addEventListener('pointerenter', () => focusWork(p._i, true)); a.addEventListener('pointerleave', () => focusWork(p._i, false));
      a.addEventListener('focus', () => focusWork(p._i, true)); a.addEventListener('blur', () => focusWork(p._i, false));
      return { p, a, k, phase: k * 1.9, period: 9 + (k * 3.7) % 6, delay: [0, .1, .05, .16, .12, .2, .08, .18][k % 8], arc: (k % 2 ? 1 : -1) * (40 + (k * 23) % 50), spin: (k % 2 ? 1 : -1) * (6 + k % 3 * 3), tilt: 0, hover: 0, w: 0, h: 0 };
    });
    // orbit lines between neighbouring objects
    floats.slice(0, Math.min(4, floats.length - 1)).forEach((f, k) => { const pth = doc.createElementNS('http://www.w3.org/2000/svg', 'path'); orbitSvg.append(pth); f.line = pth; f.next = floats[k + 1]; });
  }

  /* Focus Light: the hovered work brightens, its 3D light rises, the others step back a little */
  function focusWork(i, on) {
    const L = window.SPACE3D; if (L) L.focus = on ? i : (L.focus === i ? -1 : L.focus);
    layer.classList.toggle('has-focus', on); floats.forEach(f => f.a.classList.toggle('focus', on && f.p._i === i));
    const p = works[i]; if (p && p._work) p._work.classList.toggle('focus', on);
  }

  /* ---------- Stage 02 — Gravity Alignment: each object flies into its own place in Selected Works ---------- */
  let mx = 0, my = 0, tmx = 0, tmy = 0;
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { tmx = e.clientX / innerWidth - .5; tmy = e.clientY / innerHeight - .5; } }, { passive: true });
  let lastT = 0;
  function progress() { const H = hero.offsetHeight || innerHeight; return clamp(scrollY / (H * .85)); }
  function frame(now) {
    requestAnimationFrame(frame);
    if (doc.hidden) return;
    const t = now / 1000, dt = Math.min(.05, t - lastT || .016); lastT = t; const k = f => 1 - Math.pow(1 - f, dt * 60);
    mx = lerp(mx, tmx, k(.06)); my = lerp(my, tmy, k(.06));
    const P = progress(); window.SPACE3D_P = P; hero.style.setProperty('--p', P.toFixed(3));
    const H = hero.offsetHeight || innerHeight, rest = Math.max(1, doc.documentElement.scrollHeight - innerHeight - H);
    window.SPACE3D_POST = clamp((scrollY - H) / rest);
    root.classList.toggle('aligned', P >= .999);
    const L = window.SPACE3D, use3 = !!(L && L.on && root.classList.contains('webgl'));
    const mobile = innerWidth < 760, FALL = mobile ? FALL_M : FALL_D, VW = innerWidth, VH = innerHeight;
    const layerOn = P < 1.0001;
    for (const f of floats) {
      const slot = f.p._slot; if (!slot) continue;
      const r = slot.getBoundingClientRect(); if (!r.width) { f.a.classList.add('gone'); continue; }
      if (f.w !== r.width || f.h !== r.height) { f.w = r.width; f.h = r.height; f.a.style.width = r.width + 'px'; f.a.style.height = r.height + 'px'; }
      // where it floats: projected from its 3D position, or the fallback table
      // zero gravity: each object hangs at its own angle (tilt, and a lean towards or away from the viewer)
      const G = FLOAT_TILT[f.k % FLOAT_TILT.length];
      let cx, cy, fw, fog = 0, z = 50, tilt = G[0];
      const q = use3 ? L.pts[f.k] : null;
      if (q && q.size > 0) { cx = q.x; cy = q.y; fw = q.size; fog = q.fog; z = Math.round(60 - q.dist); if (mobile) { const edge = Math.max(fw / 2, 70) + 10; cx = clamp(cx, edge, VW - edge); } }
      else {
        const s = FALL[f.k % FALL.length], drift = reduce ? 0 : Math.sin(t * 6.283 / f.period + f.phase) * 8;
        cx = VW * s[0] / 100 + mx * (14 - f.k); cy = VH * s[1] / 100 + drift + my * (9 - f.k * .6); fw = VW * s[2] / 100; z = 20 - f.k;
      }
      f.hover = lerp(f.hover, f.a.classList.contains('focus') ? 1 : 0, k(.12));
      // each object has its own delay and its own curved path; it turns a little on the way and arrives upright
      const e = reduce ? (P >= .5 ? 1 : 0) : ease(clamp((P - f.delay) / (1 - f.delay)));
      const sx = r.left + r.width / 2, sy = r.top + r.height / 2, arc = Math.sin(e * Math.PI);
      const x = lerp(cx, sx, e) + arc * f.arc, y = lerp(cy, sy, e);
      const sc = lerp(fw / r.width, 1, e) * (1 + .04 * f.hover * (1 - e));
      const sway = reduce ? 0 : 1 - f.hover * .7;
      const rot = lerp(tilt + Math.sin(t * .35 + f.phase) * 4 * sway + mx * 6, 0, e) + arc * f.spin;
      const rx = 0, ry = 0; // flat pictures: no lean towards or away from the viewer, only an in-plane tilt
      f.a.style.transform = `perspective(1100px) translate3d(${(x - r.width / 2).toFixed(1)}px,${(y - r.height / 2).toFixed(1)}px,0) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) rotate(${rot.toFixed(2)}deg) scale(${sc.toFixed(4)})`;
      const fogv = fog * (1 - e) * (1 - f.hover);
      f.a.style.filter = fogv > .02 || f.hover > .02 ? `brightness(${(1 - .4 * fogv + .1 * f.hover).toFixed(3)}) saturate(${(1 - .4 * fogv).toFixed(3)})` : 'none';
      f.a.style.zIndex = String(z + (f.hover > .5 ? 40 : 0));
      f.a.style.setProperty('--cap', String(clamp(1 - e * 3))); f.a.style.setProperty('--inv', (1 / sc).toFixed(3)); f.a.style.setProperty('--unrot', (-rot).toFixed(2) + 'deg'); f.a.style.setProperty('--unrx', (-rx).toFixed(2) + 'deg'); f.a.style.setProperty('--unry', (-ry).toFixed(2) + 'deg');
      const arrived = e >= .999 || reduce && P >= .5;
      f.a.classList.toggle('gone', arrived || !layerOn);
      slot.classList.toggle('waiting', !arrived && layerOn);
      f.cx = x; f.cy = y;
    }
    // orbit lines straighten and fade as the works align
    for (const f of floats) if (f.line) {
      const a = f, b = f.next, o = (1 - P) * .55; f.line.style.opacity = o.toFixed(3);
      if (o < .01) continue;
      const mxp = (a.cx + b.cx) / 2, myp = (a.cy + b.cy) / 2, dx = b.cx - a.cx, dy = b.cy - a.cy, bend = .28 * (1 - P);
      f.line.setAttribute('d', `M${a.cx.toFixed(1)} ${a.cy.toFixed(1)} Q${(mxp - dy * bend).toFixed(1)} ${(myp + dx * bend).toFixed(1)} ${b.cx.toFixed(1)} ${b.cy.toFixed(1)}`);
    }
    orbitSvg.setAttribute('viewBox', `0 0 ${VW} ${VH}`);
    layer.style.visibility = layerOn ? 'visible' : 'hidden';
    if (current && !pv.hidden) { const r = pv.getBoundingClientRect(); if (r.top < innerHeight * .5 && r.bottom > innerHeight * .3) { setWhere(catName(current.category) + ' · ' + current.title); return; } }
    updateWhere(P);
  }

  /* where am I: shown in the top bar */
  let whereText = '';
  function setWhere(s) { if (s !== whereText) { whereText = s; where.textContent = s; } }
  function updateWhere(P) {
    if (P < .5) return setWhere('');
    if (about.getBoundingClientRect().top < innerHeight * .5) return setWhere('About');
    let cur = null; for (const p of works) { const r = p._work.getBoundingClientRect(); if (r.top < innerHeight * .55) cur = p; else break; }
    setWhere(cur ? 'Works · ' + catName(cur.category) : 'Works');
  }

  /* ---------- Stage 04 — the project view ---------- */
  function openProject(id, fromEl) {
    const p = works.find(x => x.id === id); if (!p) return;
    const first = !current; current = p; root.classList.add('pv-open');
    if (PAGE === 'project') { history.replaceState(null, '', 'project.html?id=' + encodeURIComponent(id)); doc.title = p.title + ' — INNER SPACE'; }
    else if (location.hash !== '#work/' + id) { if (first) history.pushState({ pv: 1 }, '', '#work/' + id); else history.replaceState({ pv: 1 }, '', '#work/' + id); }
    nav.querySelectorAll('.nav-work').forEach(a => a.classList.toggle('on', a.dataset.id === id));
    setWhere(catName(p.category) + ' · ' + p.title);
    const fr = fromEl && fromEl.getBoundingClientRect ? fromEl.getBoundingClientRect() : null;
    renderProject(p, fr ? { getBoundingClientRect: () => fr } : null);
  }
  let lastWork = null;
  function closeProject(silent) {
    if (!current) return;
    if (PAGE === 'project') { location.href = 'index.html#w-' + current.id; return; }
    current = null; root.classList.remove('pv-open');
    pv.querySelectorAll('video').forEach(v => v.pause());
    nav.querySelectorAll('.nav-work').forEach(a => a.classList.remove('on'));
    const back = lastWork; pv.hidden = true; pv.replaceChildren();
    if (!silent && back) back.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
    if (/^#work\//.test(location.hash)) history.replaceState(null, '', location.pathname + location.search + '#works');
    setWhere('');
  }
  function route(initial) {
    const m = location.hash.match(/^#work\/([\w-]+)$/), qid = params.get('id');
    if (m) { if (!current || current.id !== m[1]) openProject(m[1]); return; }
    if (current) closeProject();
    if (initial && qid) { openProject(qid); return; }
    if (initial) { const qc = params.get('category'); const p = qc && works.find(x => x.category.toLowerCase() === qc.toLowerCase()); const target = p ? p._work : location.hash.length > 1 ? doc.querySelector(location.hash.replace(/[^#\w-]/g, '')) : null; if (target) requestAnimationFrame(() => target.scrollIntoView({ block: 'start' })); }
  }
  addEventListener('keydown', e => {
    if (e.key === 'Escape') { if (!menu.hidden) closeMenu(); else if (current) closeProject(); }
    if (current && (e.key === 'ArrowRight' || e.key === 'ArrowLeft') && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) {
      const i = current._i + (e.key === 'ArrowRight' ? 1 : -1); const p = works[(i + works.length) % works.length]; openProject(p.id);
    }
  });

  function renderProject(p, fromEl) {
    const kind = kindOf(p), i = p._i, n = works.length;
    const prev = works[(i - 1 + n) % n], next = works[(i + 1) % n];
    pv.hidden = false; pv.className = 'pv kind-' + kind + ' layout-' + p.layout; pv.replaceChildren(); lastWork = p._work;
    const wrap = el('div', 'pv-wrap');
    // head: where it is, title, close
    const head = el('div', 'pv-head');
    const crumb = el('p', 'pv-crumb'); crumb.append(el('span', 'pv-hint', 'Click anywhere to go back'), el('span', 'num', String(i + 1).padStart(2, '0') + ' / ' + String(n).padStart(2, '0')), el('span', '', catName(p.category)));
    const ttl = el(PAGE === 'project' ? 'h1' : 'h2', 'pv-title', p.title);
    const ctr = el('div', 'pv-ctrl');
    const bPrev = el('button', 'pv-arrow', '←'); bPrev.type = 'button'; bPrev.setAttribute('aria-label', 'Previous project: ' + prev.title);
    const bNext = el('button', 'pv-arrow', '→'); bNext.type = 'button'; bNext.setAttribute('aria-label', 'Next project: ' + next.title);
    const bClose = el('button', 'pv-close', PAGE === 'project' ? 'All works' : 'Back to works'); bClose.type = 'button'; bClose.setAttribute('aria-label', 'Close project and return to the works');
    bPrev.onclick = () => openProject(prev.id); bNext.onclick = () => openProject(next.id); bClose.onclick = () => closeProject();
    ctr.append(bPrev, bNext, bClose); head.append(crumb, ttl, ctr);
    // stage: the main work in the middle
    const media = Array.isArray(p.media) && p.media.length ? p.media.filter(m => m && (safe(m.src) || m.type === 'vimeo' || m.pending)) : [{ type: 'image', src: p.cover }];
    const stage = el('div', 'pv-stage');
    let mainEl;
    if (kind === 'satellite') mainEl = renderObject(p, true);
    else if (kind === 'unfold') { mainEl = el('div', 'obj obj-phone'); const sc = el('div', 'screen'); sc.append(renderMedia(media[0], p.title, true)); mainEl.append(sc); }
    else { mainEl = el('div', 'obj obj-film'); mainEl.append(renderMedia(media[0], p.title, true)); }
    mainEl.classList.add('pv-main'); stage.append(mainEl);
    // text
    const body = el('div', 'pv-body');
    const lead = el('div', 'pv-lead');
    if (p.subtitle) lead.append(el('p', 'pv-sub', p.subtitle));
    if (p.concept) lead.append(el('p', 'pv-concept', p.concept));
    const txt = el('div', 'pv-text');
    [['Overview', p.description], ['Design concept', p.designConcept], ['Process', typeof p.process === 'string' ? p.process : '']].forEach(([h, v]) => { if (v && String(v).trim()) { const b = el('div', 'pv-block'); b.append(el('h3', 'eyebrow', h), el('p', '', String(v))); txt.append(b); } });
    lead.append(txt);
    const dl = el('dl', 'pv-details'); const det = Object.assign({ Category: catName(p.category) }, p.type ? { Type: p.type } : {}, p.year ? { Year: String(p.year) } : {}, p.role ? { Role: p.role } : {}, p.details || {});
    Object.entries(det).forEach(([k, v]) => { if ((typeof v === 'string' || typeof v === 'number') && String(v)) { dl.append(el('dt', '', k), el('dd', '', String(v))); } });
    if (p.tools.length) { dl.append(el('dt', '', 'Tools')); const dd = el('dd', 'tools'); p.tools.forEach(t => dd.append(el('span', 'tool', t))); dl.append(dd); }
    const lk = httpsLink(p.link); if (lk) { dl.append(el('dt', '', 'Link')); const dd = el('dd'); const a = el('a', 'ext', new URL(lk).hostname.replace(/^www\./, '') + ' ↗'); a.href = lk; a.target = '_blank'; a.rel = 'noopener noreferrer'; dd.append(a); dl.append(dd); }
    body.append(lead, dl);
    // satellites: the related works (only real content; planned sections only in draft mode)
    const sats = el('div', 'pv-sats');
    const rest = media.slice(1).filter(m => m.group !== 'process'), proc = media.slice(1).filter(m => m.group === 'process');
    rest.forEach((m, k) => {
      const f = el('figure', 'sat'); f.dataset.orient = m.orient || (m.type === 'video' ? 'landscape' : 'square');
      const me = renderMedia(m, p.title, false); f.append(me); if (me.tagName === 'IMG') zoomable(me, [m.role, m.caption].filter(Boolean).join(' — '));
      if (m.role || m.caption) f.append(el('figcaption', '', [m.role, m.caption].filter(Boolean).join(' — ')));
      sats.append(f);
      if (me.tagName === 'VIDEO') { f.addEventListener('pointerenter', () => me.play().catch(() => { })); f.addEventListener('pointerleave', () => me.pause()); }
    });
    if (DEV && Array.isArray(p.sections)) p.sections.forEach(s => { const f = el('figure', 'sat planned'); f.dataset.orient = 'square'; f.append(el('div', 'planned-box', s[0]), el('figcaption', '', 'Planned — ' + (s[1] || ''))); sats.append(f); });
    // process: how the work was made, step by step
    const pr = el('section', 'pv-process');
    if (proc.length) {
      pr.append(el('p', 'eyebrow', 'Process'));
      const ol = el('ol');
      proc.forEach((m, k) => { const li = el('li', 'step'); const f = el('div', 'step-img'); const sm = m.pending ? el('span', 'pending', '이미지 업로드 예정') : renderMedia(m, p.title, false); if (m.pending) f.classList.add('is-pending'); f.append(sm); if (sm.tagName === 'IMG') zoomable(sm, [m.role, m.caption].filter(Boolean).join(' — ')); const t = el('div', 'step-txt'); t.append(el('span', 'num', String(k + 1).padStart(2, '0')), el('b', '', m.role || ''), el('small', '', m.caption || '')); li.append(f, t); ol.append(li); });
      const last = el('li', 'step final'); const lf = el('div', 'step-img'); lf.append(renderObject(p, false)); const lt = el('div', 'step-txt'); lt.append(el('span', 'num', String(proc.length + 1).padStart(2, '0')), el('b', '', 'Final'), el('small', '', 'Relit for the INNER SPACE night scene.')); last.append(lf, lt); ol.append(last);
      pr.append(ol);
    }
    // the rest of the works, so another project is one click away
    const more = el('section', 'pv-more'); more.append(el('p', 'eyebrow', 'More works'));
    for (let k = 1; k < n; k++) {
      const q = works[(i + k) % n];
      const a = el('a', 'cont'); a.href = PAGE === 'project' ? 'project.html?id=' + q.id : '#work/' + q.id; a.dataset.side = k % 2 ? 'r' : 'l';
      const fig = el('span', 'cont-fig'); fig.append(renderObject(q, false));
      const m = el('span', 'cont-meta'); m.append(el('span', 'cont-num', String(q._i + 1).padStart(2, '0') + ' · ' + catName(q.category)), el('b', '', q.title));
      if (q.concept) m.append(el('span', 'cont-concept', q.concept));
      m.append(el('span', 'cont-open', 'Open'));
      a.append(fig, m); a.onclick = e => { e.preventDefault(); openProject(q.id, fig.querySelector('.obj')); };
      if (q.tint) a.style.setProperty('--tint', q.tint);
      more.append(a);
    }
    wrap.append(head, stage, body); if (sats.children.length) wrap.append(sats); if (proc.length) wrap.append(pr); wrap.append(more);
    pv.append(wrap);
    const v0 = mainEl.querySelector('video'); if (v0 && !reduce) v0.play().catch(() => { });
    const headH = header.offsetHeight; scrollTo({ top: PAGE === 'project' ? 0 : pv.getBoundingClientRect().top + scrollY - headH, behavior: 'instant' });
    requestAnimationFrame(() => { animateOpen(kind, mainEl, fromEl, [...sats.children, ...pr.querySelectorAll('.step')]); bClose.classList.add('auto-focus'); bClose.focus({ preventScroll: true }); addEventListener('keydown', () => bClose.classList.remove('auto-focus'), { once: true }); });
  }

  /* image zoom: click a picture in a project to see it large; click, Esc or × closes it */
  const zoom = el('div', 'zoom'); zoom.hidden = true; zoom.setAttribute('role', 'dialog'); zoom.setAttribute('aria-label', 'Enlarged image');
  const zImg = el('img'); const zCap = el('p', 'zoom-cap'); const zX = el('button', 'zoom-x', '×'); zX.type = 'button'; zX.setAttribute('aria-label', 'Close enlarged image');
  zoom.append(zImg, zCap, zX); doc.body.append(zoom);
  let zoomFrom = null;
  function zoomClose() { zoom.hidden = true; root.classList.remove('zoom-open'); if (zoomFrom) zoomFrom.focus({ preventScroll: true }); }
  zoom.addEventListener('click', zoomClose); addEventListener('keydown', e => { if (e.key === 'Escape' && !zoom.hidden) { e.stopImmediatePropagation(); zoomClose(); } }, true);
  function zoomable(img, cap) {
    img.classList.add('zoomable'); img.tabIndex = 0; img.setAttribute('role', 'button'); img.setAttribute('aria-label', 'Enlarge image' + (cap ? ': ' + cap : ''));
    const open = e => { e.stopPropagation(); zoomFrom = img; zImg.src = img.currentSrc || img.src; zImg.alt = img.alt; zCap.textContent = cap || ''; zoom.hidden = false; root.classList.add('zoom-open'); zX.focus({ preventScroll: true }); };
    img.addEventListener('click', open); img.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(e); } });
  }

  /* each kind of project opens with its own motion, all built on the same idea: things leave the main work and settle into place */
  function animateOpen(kind, mainEl, fromEl, sats) {
    pv.animate([{ opacity: 0 }, { opacity: 1 }], { duration: reduce ? 1 : 260, easing: 'ease-out' });
    if (reduce) return;
    const mr = mainEl.getBoundingClientRect();
    if (fromEl && fromEl.getBoundingClientRect) {
      const fr = fromEl.getBoundingClientRect();
      if (fr.width > 2) {
        const dx = fr.left + fr.width / 2 - (mr.left + mr.width / 2), dy = fr.top + fr.height / 2 - (mr.top + mr.height / 2), s = Math.max(.08, Math.min(fr.width / mr.width, fr.height / mr.height));
        mainEl.animate([{ transform: `translate(${dx}px,${dy}px) scale(${s})` }, { transform: 'none' }], { duration: 750, easing: 'cubic-bezier(.2,.75,.2,1)' });
      }
    } else mainEl.animate([{ opacity: 0, transform: 'scale(.92)' }, { opacity: 1, transform: 'none' }], { duration: 600, easing: 'cubic-bezier(.2,.75,.2,1)' });
    const mcx = mr.left + mr.width / 2, mcy = mr.top + mr.height / 2, R = Math.min(innerWidth, innerHeight) * .34, n = sats.length;
    sats.forEach((s, k) => {
      const r = s.getBoundingClientRect(), fx = r.left + r.width / 2, fy = r.top + r.height / 2;
      const dx0 = mcx - fx, dy0 = mcy - fy; let mid;
      if (kind === 'unfold') { const o = (k - (n - 1) / 2); mid = `translate(${dx0 + o * Math.min(90, innerWidth / (n + 2))}px,${dy0}px) rotate(${o * 5}deg) scale(.55)`; }
      else if (kind === 'motion') { const o = (k - (n - 1) / 2); mid = `translate(${dx0 + o * R * .62}px,${dy0 + R * .62}px) scale(.42)`; }
      else { const a = -Math.PI / 2 + (k / Math.max(1, n)) * Math.PI * 2; mid = `translate(${dx0 + Math.cos(a) * R * 1.35}px,${dy0 + Math.sin(a) * R * .75}px) scale(.42)`; }
      s.animate([{ transform: `translate(${dx0}px,${dy0}px) scale(.15)`, opacity: 0 }, { transform: mid, opacity: 1, offset: .45 }, { transform: 'none', opacity: 1 }],
        { duration: 1500, delay: 180 + k * 70, easing: 'cubic-bezier(.25,.7,.2,1)', fill: 'backwards' });
    });
  }
  if (PAGE === 'home') addEventListener('popstate', () => route(false));

  /* ---------- start ---------- */
  if (location.protocol === 'file:' || !window.fetch) load(window.PROJECTS || []);
  else fetch('data/projects.json').then(r => { if (!r.ok) throw Error(); return r.json(); }).then(load).catch(() => load(window.PROJECTS || []));
})();
