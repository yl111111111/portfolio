// INNER SPACE 1.0 — real-time 3D night landscape (three.js)
// Source file. Bundled to js/scene3d.js with esbuild.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';

const root = document.documentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mobile = matchMedia('(max-width: 760px)').matches;

/* ---------- noise ---------- */
function hash2(x, y, s) { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
let PER = 0; const wrap = i => PER ? ((i % PER) + PER) % PER : i;
function vnoise(x, y, s = 0) {
  const xi0 = Math.floor(x), yi0 = Math.floor(y), xf = x - xi0, yf = y - yi0;
  const xi = wrap(xi0), yi = wrap(yi0), xj = wrap(xi0 + 1), yj = wrap(yi0 + 1);
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi, s), b = hash2(xj, yi, s), c = hash2(xi, yj, s), d = hash2(xj, yj, s);
  return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 2 - 1;
}
function fbm(x, y, o = 5, s = 0) { let t = 0, a = .5, f = 1; for (let i = 0; i < o; i++) { t += a * vnoise(x * f, y * f, s + i * 17); f *= 2.03; a *= .5; } return t; }
function ridged(x, y, o = 4, s = 0) { let t = 0, a = .5, f = 1; for (let i = 0; i < o; i++) { const n = 1 - Math.abs(vnoise(x * f, y * f, s + i * 31)); t += a * n * n; f *= 2.1; a *= .5; } return t; }
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();

/* terrain height: a shallow valley that the camera travels down */
function heightAt(x, z) {
  const side = smooth(5, 34, Math.abs(x + Math.sin(z * .035) * 6));
  let h = fbm(x * .024, z * .024, 4, 1) * 2.6;
  const w = fbm(x * .03, z * .03, 2, 7) * 2.2, dune = 1 - Math.abs(Math.sin(x * .055 + z * .028 + w));
  h += dune * dune * 1.3;
  h += side * side * (8 + fbm(x * .04, z * .04, 4, 3) * 7);
  h += smooth(-40, -140, z) * (6 + fbm(x * .02, z * .02, 3, 9) * 7);
  h += fbm(x * .18, z * .18, 2, 5) * .14 * (1 - side * .5);
  return h;
}

/* ---------- textures made in code ---------- */
function noiseCanvas(size, fn) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const x = c.getContext('2d'), img = x.createImageData(size, size), d = img.data;
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) { const k = (j * size + i) * 4, v = fn(i, j); d[k] = v[0]; d[k + 1] = v[1]; d[k + 2] = v[2]; d[k + 3] = 255; }
  x.putImageData(img, 0, 0); return c;
}
function rockTextures(size) {
  // tileable-ish height field -> colour + normal
  const P = size / 8, hf = new Float32Array(size * size);
  const per = (f, fn) => { PER = 8 * f; const r = fn(); PER = 0; return r; };
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const u = i / P, v = j / P; let g = 0, a = .5;
    for (let o = 0; o < 6; o++) { const f = 1 << o; g += per(f, () => vnoise(u * f, v * f, 41 + o)) * a * (o > 2 ? 1.3 : .8); a *= .5; }
    const r = per(2, () => 1 - Math.abs(vnoise(u * 2, v * 2, 77))), r2 = per(4, () => 1 - Math.abs(vnoise(u * 4, v * 4, 78)));
    const rip = Math.sin((v + per(2, () => vnoise(u * 2, v * 2, 90)) * .35) * Math.PI * 2 * 6);
    hf[j * size + i] = g * .22 + r * .06 + rip * .08 * (.5 + .5 * per(1, () => vnoise(u, v, 91))) + (hash2(i, j, 5) - .5) * .22 + r2 * 0;
  }
  const lowc = (i, j) => { const u = i / P, v = j / P; let g = 0; for (let o = 0; o < 2; o++) { const f = 1 << o; g += per(f, () => vnoise(u * f, v * f, 9 + o)) * (o ? .3 : .6); } return g; };
  const at = (i, j) => hf[((j + size) % size) * size + ((i + size) % size)];
  const col = noiseCanvas(size, (i, j) => { const g = at(i, j); const sp = hash2(i, j, 11), v = 178 + g * 18 + lowc(i, j) * 16 + (sp > .985 ? 50 : 0); return [v * 1.0, v * .955, v * .945]; });
  const nor = noiseCanvas(size, (i, j) => {
    const dx = (at(i + 1, j) - at(i - 1, j)) * 2.2, dy = (at(i, j + 1) - at(i, j - 1)) * 2.2;
    const l = Math.hypot(dx, dy, 1); return [(-dx / l * .5 + .5) * 255, (-dy / l * .5 + .5) * 255, (1 / l * .5 + .5) * 255];
  });
  const mk = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  return { map: mk(col, true), normal: mk(nor, false) };
}
function glowTexture(stops) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  const g = x.createRadialGradient(128, 128, 0, 128, 128, 128); stops.forEach(s => g.addColorStop(s[0], s[1]));
  x.fillStyle = g; x.fillRect(0, 0, 256, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/* ---------- scene ---------- */
function start() {
  const conn = navigator.connection || {}, mem = navigator.deviceMemory || 8, cores = navigator.hardwareConcurrency || 8;
  if (conn.saveData || (mobile && (mem <= 2 || cores <= 2)) || new URLSearchParams(location.search).has('lite')) { root.classList.add('no-3d'); return; }
  const canvas = document.createElement('canvas'); canvas.className = 'space-gl'; canvas.setAttribute('aria-hidden', 'true');
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch (e) { return; }
  if (!renderer.getContext()) return;
  document.body.prepend(canvas);
  const dpr = Math.min(devicePixelRatio || 1, mobile ? 1.5 : 1.75);
  renderer.setPixelRatio(dpr);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .88;
  renderer.shadowMap.enabled = !mobile; renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const FOG = new THREE.Color('#4b484b');
  scene.fog = new THREE.FogExp2(FOG, .026);
  const camera = new THREE.PerspectiveCamera(mobile ? 62 : 48, 1, .1, 900);

  // sky dome: graphite, brighter mist at the horizon, a halo around the moon
  const moonDir = new THREE.Vector3(-.34, .19, -1).normalize();
  const sky = new THREE.Mesh(new THREE.SphereGeometry(600, 48, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { moon: { value: moonDir } },
    vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;uniform vec3 moon;
      void main(){float y=d.y;vec3 zen=vec3(.035,.037,.045),mid=vec3(.11,.115,.13),hor=vec3(.26,.25,.255);
      vec3 c=mix(hor,mid,smoothstep(-.02,.18,y));c=mix(c,zen,smoothstep(.15,.75,y));
      float m=max(dot(d,moon),0.);c+=vec3(.55,.58,.62)*pow(m,90.)*.55+vec3(.25,.27,.3)*pow(m,8.)*.35;
      gl_FragColor=vec4(c,1.);}`
  }));
  scene.add(sky);

  // stars: soft round points of different sizes (a few brighter ones with a faint halo), slow twinkle, added light only
  const starMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending,
    uniforms: { time: { value: 0 }, px: { value: dpr } },
    vertexShader: `attribute float size;attribute float bright;attribute float seed;uniform float time,px;varying float vB;varying float vS;
      void main(){vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;
      float tw=.82+.18*sin(time*(.6+fract(seed*7.3)*1.4)+seed*40.);vB=bright*tw;vS=size;gl_PointSize=size*px;}`,
    fragmentShader: `varying float vB;varying float vS;
      void main(){float d=length(gl_PointCoord-.5)*2.;float core=exp(-d*d*(vS>4.?18.:7.));float halo=vS>4.?exp(-d*3.5)*.22:0.;
      float a=(core+halo)*vB;if(a<.003)discard;gl_FragColor=vec4(vec3(.93,.94,1.)*a,1.);}`
  });
  {
    const n = mobile ? 1100 : 2600, pos = new Float32Array(n * 3), sz = new Float32Array(n), br = new Float32Array(n), sd = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const th = rnd() * Math.PI * 2, y = .05 + Math.pow(rnd(), .7) * .95, r = Math.sqrt(1 - y * y);
      pos.set([Math.cos(th) * r * 520, y * 520, Math.sin(th) * r * 520], i * 3);
      const k = Math.pow(rnd(), 4);                       // most stars tiny and faint, very few bright
      sz[i] = k > .55 ? 6 + k * 5 : 1.6 + k * 3.2; br[i] = (.18 + k * .9) * (.35 + .65 * smooth(.05, .3, y)); sd[i] = rnd();
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('size', new THREE.BufferAttribute(sz, 1)); g.setAttribute('bright', new THREE.BufferAttribute(br, 1)); g.setAttribute('seed', new THREE.BufferAttribute(sd, 1));
    scene.add(new THREE.Points(g, starMat));
  }

  // moon disc + glow
  const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture([[0, '#ffffff'], [.17, '#f4f5f7'], [.2, 'rgba(235,238,242,.55)'], [.34, 'rgba(200,205,214,.12)'], [1, 'rgba(0,0,0,0)']]), fog: false, depthWrite: false, blending: THREE.AdditiveBlending }));
  moon.position.copy(moonDir).multiplyScalar(480); moon.scale.setScalar(80); scene.add(moon);

  // terrain
  const tex = rockTextures(mobile ? 256 : 512);
  const SIZE = 260, SEG = mobile ? 180 : 300;
  const tg = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG); tg.rotateX(-Math.PI / 2); tg.translate(0, 0, -70);
  {
    const p = tg.attributes.position, c = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), h = heightAt(x, z); p.setY(i, h);
      const dust = .5 + fbm(x * .05, z * .05, 3, 21) * .5, k = .5 + dust * .14 + Math.min(h, 12) * .004, rose = fbm(x * .015, z * .015, 2, 33) * .04;
      c.set([k * (1.0 + rose), k * .96, k * (.95 - rose * .5)], i * 3);
    }
    tg.setAttribute('color', new THREE.BufferAttribute(c, 3)); tg.computeVertexNormals();
  }
  const rockMat = new THREE.MeshStandardMaterial({ map: tex.map, normalMap: tex.normal, normalScale: new THREE.Vector2(.8, .8), vertexColors: true, roughness: .78, metalness: .12 });
  const tMap = tex.map.clone(), tNor = tex.normal.clone(); tMap.repeat.set(70, 70); tNor.repeat.set(70, 70); tMap.needsUpdate = tNor.needsUpdate = true;
  const groundMat = rockMat.clone(); groundMat.map = tMap; groundMat.normalMap = tNor; groundMat.normalScale = new THREE.Vector2(.75, .75);
  const ground = new THREE.Mesh(tg, groundMat); ground.receiveShadow = true; scene.add(ground);

  // rocks and pebbles (instanced)
  function rockGeo(seed, detail) {
    const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i); const n = v.clone().normalize();
      const d = 1 + fbm(n.x * 1.3 + seed, n.y * 1.3 + n.z * .7, 4, seed) * .45 + ridged(n.x * 3 + n.z, n.y * 3 - seed, 3, seed + 3) * .18;
      v.copy(n).multiplyScalar(d); v.y = v.y < 0 ? v.y * .35 : v.y * .72; p.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals(); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 3, uv.getY(i) * 3);
    const c = new Float32Array(p.count * 3).fill(.62); g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    return g;
  }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), ps = new THREE.Vector3();
  function scatter(geo, count, minS, maxS, area, shadow) {
    const im = new THREE.InstancedMesh(geo, rockMat, count); let k = 0;
    for (let t = 0; t < count * 6 && k < count; t++) {
      const x = (rnd() - .5) * area[0], z = area[1] - rnd() * area[2];
      if (Math.abs(x) < 2.2 && z > -6 && z < 16 && rnd() < .85) continue; // keep the path a little clearer
      const s = minS + Math.pow(rnd(), 3) * (maxS - minS);
      e.set(rnd() * .5, rnd() * Math.PI * 2, rnd() * .5); q.setFromEuler(e); sc.set(s * (.8 + rnd() * .6), s * (.6 + rnd() * .5), s * (.8 + rnd() * .6));
      ps.set(x, heightAt(x, z) - s * .25, z); m4.compose(ps, q, sc); im.setMatrixAt(k++, m4);
    }
    im.count = k; im.castShadow = shadow; im.receiveShadow = true; scene.add(im);
  }
  const pmrem = new THREE.PMREMGenerator(renderer);
  { const es = new THREE.Scene(); const sk = sky.clone(); sk.material = sky.material.clone(); es.add(sk);
    const glow = new THREE.Mesh(new THREE.SphereGeometry(40, 16, 8), new THREE.MeshBasicMaterial({ color: '#ffffff' })); glow.position.copy(moonDir).multiplyScalar(400); es.add(glow);
    scene.environment = pmrem.fromScene(es, .02).texture; scene.environmentIntensity = .55; }
  const pearlMat = new THREE.MeshPhysicalMaterial({ color: '#efe5e0', roughness: .22, metalness: 0, clearcoat: 1, clearcoatRoughness: .12, sheen: 1, sheenColor: new THREE.Color('#f4d9e0'), sheenRoughness: .4, iridescence: .55, iridescenceIOR: 1.5 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: '#d9dce2', roughness: .12, metalness: 1 });
  function balls(mat, count, minS, maxS, area, sink, shadow) {
    const im = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 40, 24), mat, count); let k = 0;
    for (let t = 0; t < count * 6 && k < count; t++) {
      const x = (rnd() - .5) * area[0], z = area[1] - rnd() * area[2];
      if (Math.abs(x) < 2.4 && z > -6 && z < 16 && rnd() < .9) continue;
      const s = minS + Math.pow(rnd(), 3.2) * (maxS - minS);
      ps.set(x, heightAt(x, z) + s * (1 - sink), z); q.identity(); sc.setScalar(s); m4.compose(ps, q, sc); im.setMatrixAt(k++, m4);
    }
    im.count = k; im.castShadow = shadow; im.receiveShadow = true; scene.add(im);
  }
  // 1.5: no pearls or pebbles on the ground: only clean powder dunes and glitter

  // glitter: tiny sparks lying on the powder that twinkle as you move
  const GN = mobile ? 2500 : 7000, gp = new Float32Array(GN * 3), gs = new Float32Array(GN);
  for (let i = 0; i < GN; i++) { const x = (rnd() - .5) * 70, z = 22 - Math.pow(rnd(), .8) * 80; gp.set([x, heightAt(x, z) + .03, z], i * 3); gs[i] = rnd() * 100; }
  const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(gp, 3)); gg.setAttribute('seed', new THREE.BufferAttribute(gs, 1));
  const glitterMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: true,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { time: { value: 0 }, cam: { value: new THREE.Vector3() }, px: { value: dpr } }]),
    vertexShader: `attribute float seed;uniform float time,px;uniform vec3 cam;varying float vA;
      #include <fog_pars_vertex>
      void main(){vec4 mvPosition=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mvPosition;
      float tw=sin(seed*7.1+time*(1.5+fract(seed)*3.)+dot(cam,vec3(1.3,.7,1.1))*2.);vA=pow(max(tw,0.),14.);
      gl_PointSize=px*(1.2+vA*5.)*clamp(14./-mvPosition.z,.4,2.2);
      #include <fog_vertex>
      }`,
    fragmentShader: `varying float vA;
      #include <fog_pars_fragment>
      void main(){vec2 p=gl_PointCoord-.5;float d=length(p);float c=smoothstep(.5,0.,d)+smoothstep(.06,0.,abs(p.x))*smoothstep(.5,.0,abs(p.y))*.6+smoothstep(.06,0.,abs(p.y))*smoothstep(.5,.0,abs(p.x))*.6;
      gl_FragColor=vec4(vec3(1.,.96,.94)*c*(.07+vA*.75),1.);
      #include <fog_fragment>
      }` });
  const glitter = new THREE.Points(gg, glitterMat); scene.add(glitter);

  // light: cool moon backlight, soft sky fill, a warm pearl pool where the objects float
  const moonLight = new THREE.DirectionalLight('#dfe4ec', 1.7);
  moonLight.position.copy(moonDir).multiplyScalar(60).add(new THREE.Vector3(0, 6, 0));
  moonLight.castShadow = true; const sh = moonLight.shadow; sh.mapSize.set(2048, 2048); sh.bias = -.0004; sh.normalBias = .03;
  Object.assign(sh.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 160 });
  scene.add(moonLight, moonLight.target);
  scene.add(new THREE.HemisphereLight('#6b6f7a', '#1b1917', .75));
  const fill = new THREE.DirectionalLight('#9aa0ab', .35); fill.position.set(10, 8, 30); scene.add(fill);

  // ---- the works live in this space: world anchors, a halo and a light for each ----
  const ANCH = mobile
    ? [[.05, 3.05, 8.4, 1.75], [1.85, 6.9, 1, 1.8], [2.0, .15, 4.6, 1.15], [-2.2, 6.6, -3, 1.6], [-1.75, 1.6, 3.2, 1.05], [2.6, 3.6, -6, 1.5], [-2.8, 1.6, -8, 1.5], [0, 7.5, -11, 1.5]]
    : [[1.2, 2.5, 7.6, 3.3], [6.3, 4.4, 1, 3.0], [3.9, 1.05, 5.2, 1.7], [-6.2, 5.0, -3, 2.3], [-3.2, 2.9, 2.6, 2.1], [9.5, 2.2, -6, 2.1], [-9.5, 2.0, -8, 2.0], [0, 6.8, -11, 1.9]];
  const domItems = [...document.querySelectorAll('.space-item')];
  const byId = {}; (window.PROJECTS || []).forEach(p => { if (p && p.id) byId[p.id] = p; });
  const haloTex = glowTexture([[0, 'rgba(255,255,255,1)'], [.12, 'rgba(255,255,255,.55)'], [.35, 'rgba(255,255,255,.16)'], [.65, 'rgba(255,255,255,.04)'], [1, 'rgba(255,255,255,0)']]);
  const works = domItems.map((a, i) => {
    const t = ANCH[i % ANCH.length], extra = Math.floor(i / ANCH.length);
    const x = t[0] + extra * 3.1, z = t[2] - extra * 6, y = heightAt(x, z) + t[1];
    const id = a.dataset.id || (a.getAttribute('href') || '').split('/').pop(), p = byId[id] || {};
    const tint = new THREE.Color(/^#[0-9a-f]{6}$/i.test(p.tint || '') ? p.tint : '#efe6e2');
    const glowCol = tint.clone().lerp(new THREE.Color('#ffffff'), .35);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, color: glowCol, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
    scene.add(halo);
    let light = null;
    if (i < 6) { light = new THREE.PointLight(glowCol, 0, t[3] * 4.2, 1.5); scene.add(light); }
    return { a, base: new THREE.Vector3(x, y, z), size: t[3], halo, light, phase: i * 1.7, period: 9 + (i * 3.7) % 7, off: [0, 0, 1], world: new THREE.Vector3() };
  });
  const link = window.SPACE3D = { on: false, focus: -1, pts: works.map(() => ({ x: 0, y: 0, size: 0, fog: 0, dist: 0 })), reveal: works.map(() => 1), cursor: null };
  // ---- 3D intro: the camera comes down from the stars and the works switch on one by one (once per visit) ----
  let introOn = false; try { introOn = false; } catch (e) {}
  const intro = { t0: 0, k: introOn ? 0 : 1, fast: false };
  if (introOn) { link.reveal = works.map(() => 0); const skip = () => { intro.fast = true; }; ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(t => addEventListener(t, skip, { capture: true, passive: true, once: true })); }
  function measure() {
    // where the picture sits inside its box (the box is what main.js moves)
    for (const w of works) {
      const bw = w.a.offsetWidth, bh = w.a.offsetHeight; if (!bw) continue;
      w.off = [0, 0, .8, .8 * bh / bw];
    }
  }
  const camR = new THREE.Vector3(), camU = new THREE.Vector3(), tmp = new THREE.Vector3();
  function placeWorks(t, P) {
    const glow0 = 1 - smooth(.08, .55, P), W = innerWidth, H = innerHeight;
    camR.setFromMatrixColumn(camera.matrixWorld, 0); camU.setFromMatrixColumn(camera.matrixWorld, 1);
    works.forEach((w, i) => {
      const fo = link.focus >= 0 ? (link.focus === i ? 1.9 : .55) : 1; const glow = glow0 * link.reveal[i];
      const bob = reduce ? 0 : Math.sin(t * 6.283 / w.period + w.phase) * .14;
      w.world.copy(w.base); w.world.y += bob;
      // screen point of the box centre
      tmp.copy(w.world).project(camera);
      const dist = camera.position.distanceTo(w.world);
      const pxPerUnit = H / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * dist);
      const pt = link.pts[i]; pt.x = (tmp.x * .5 + .5) * W; pt.y = (-tmp.y * .5 + .5) * H; pt.size = w.size * pxPerUnit; pt.dist = dist;
      pt.fog = 1 - Math.exp(-Math.pow(dist * .021, 2)); pt.behind = tmp.z > 1;
      // the picture's own centre in the world (for the halo and the light)
      const o = w.off; const c = tmp.copy(w.world).addScaledVector(camR, o[0] * w.size).addScaledVector(camU, -o[1] * w.size);
      const img = Math.max(o[2], o[3]) * w.size;
      w.halo.position.copy(c).addScaledVector(camera.position.clone().sub(c).normalize(), -.6);
      w.halo.scale.setScalar(img * 2.6); w.halo.material.opacity = .42 * glow * Math.min(1.5, fo);
      if (w.light) { w.light.position.copy(c).addScaledVector(camU, -img * .15); w.light.intensity = 4.2 * glow * w.size * fo; }
    });
  }

  // ---- moonlight torch: a small cool light where the mouse points on the ground ----
  const torch = new THREE.PointLight('#e4e9f2', 0, 10, 1.4); scene.add(torch);
  const torchTo = new THREE.Vector3(), ray = new THREE.Raycaster(), ndc = new THREE.Vector2(); let torchOn = 0, mouseSeen = false;
  addEventListener('pointermove', ev => { if (ev.pointerType === 'mouse') mouseSeen = true; }, { passive: true });
  document.documentElement.addEventListener('mouseleave', () => { mouseSeen = false; });
  function aimTorch() {
    ndc.set(st.tmx * 2, -st.tmy * 2); ray.setFromCamera(ndc, camera); const o = ray.ray.origin, d = ray.ray.direction;
    let hit = null; for (let t = 1; t < 90; t += t < 20 ? .35 : 1) { const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t; if (y < heightAt(x, z)) { hit = [x, heightAt(x, z), z]; break; } }
    if (hit) torchTo.set(hit[0], hit[1] + 1.5, hit[2]);
    const want = mouseSeen && hit ? 1 : 0; torchOn += (want - torchOn) * .08;
    torch.position.lerp(torchTo, .2); const calm = 1 - smooth(.2, .7, window.SPACE3D_P || 0); torch.intensity = torchOn * 18 * intro.k * calm;
    link.cursor = null;
  }

  // floating motes (pearl, a few warm, a rare point red)
  const MN = mobile ? 260 : 560, mp = new Float32Array(MN * 3), mc = new Float32Array(MN * 3), seeds = new Float32Array(MN * 4);
  for (let i = 0; i < MN; i++) {
    const cl = works.length && rnd() < .55, wk = cl ? works[Math.floor(rnd() * Math.min(works.length, 6))].base : null, x = cl ? wk.x + (rnd() - .5) * 6 : (rnd() - .5) * 50, z = cl ? wk.z + (rnd() - .5) * 6 : 22 - rnd() * 70;
    const y = cl ? wk.y + (rnd() - .55) * 4 : heightAt(x, z) + .3 + Math.pow(rnd(), 1.6) * 8;
    mp.set([x, y, z], i * 3); seeds.set([x, y, z, rnd() * 100], i * 4);
    const r = rnd(), c = r < .03 ? [1.0, .32, .22] : r < .35 ? [1.0, .86, .7] : [.95, .95, 1.0], b = .5 + rnd() * .9;
    mc.set([c[0] * b, c[1] * b, c[2] * b], i * 3);
  }
  const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(mp, 3)); mg.setAttribute('color', new THREE.BufferAttribute(mc, 3));
  const motes = new THREE.Points(mg, new THREE.PointsMaterial({ size: mobile ? .13 : .1, map: glowTexture([[0, '#fff'], [.25, 'rgba(255,255,255,.85)'], [.6, 'rgba(255,255,255,.12)'], [1, 'rgba(255,255,255,0)']]), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: true }));
  scene.add(motes);

  // post: bloom, then vignette + grain + scroll dimming
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .75, .55, .82); composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const finish = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, time: { value: 0 }, dim: { value: 0 }, aspect: { value: 1 } },
    vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform sampler2D tDiffuse;uniform float time,dim,aspect;varying vec2 vUv;
      float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+time)*43758.5453);}
      void main(){vec4 c=texture2D(tDiffuse,vUv);vec2 q=(vUv-.5)*vec2(aspect,1.);float v=smoothstep(1.15,.25,length(q));
      c.rgb*=mix(.55,1.,v);c.rgb+=(h(vUv*1000.)-.5)*.03;c.rgb*=1.-dim;gl_FragColor=c;}`
  });
  composer.addPass(finish);

  // camera path: walks down the valley as the page scrolls
  const st = { mx: 0, my: 0, tmx: 0, tmy: 0, s: 0 };
  addEventListener('pointermove', ev => { st.tmx = ev.clientX / innerWidth - .5; st.tmy = ev.clientY / innerHeight - .5; }, { passive: true });
  function resize() {
    const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); composer.setSize(w, h);
    bloom.resolution.set(w / 2, h / 2); camera.aspect = w / h; camera.updateProjectionMatrix(); finish.uniforms.aspect.value = w / h;
  }
  addEventListener('resize', () => { resize(); setTimeout(measure, 60); }); resize(); measure(); setTimeout(measure, 800);
  const look = new THREE.Vector3();
  function place(t) {
    const P = window.SPACE3D_P || 0, post = window.SPACE3D_POST || 0, p = P * .75 + post * .25;
    st.s += (p - st.s) * .08; st.mx += (st.tmx - st.mx) * .05; st.my += (st.tmy - st.my) * .05;
    const z = 16 - st.s * 14, x = Math.sin(z * .035) * -1.2;
    const gy = heightAt(x, z);
    camera.position.set(x + st.mx * 1.4, gy + 2.6 + st.my * -.5 + (reduce ? 0 : Math.sin(t * .25) * .05), z);
    look.set(x * .5 + st.mx * .6, heightAt(0, z - 14) + 2.2 + st.s * 1.2 - st.my * .6, z - 14);
    if (intro.k < 1) { const u = 1 - intro.k, e = u * u * (3 - 2 * u); camera.position.y += e * 26; camera.position.z += e * 10; look.y += e * 48; }
    camera.lookAt(look);
    moonLight.target.position.set(x, 0, z - 6); moonLight.position.copy(moonDir).multiplyScalar(60).add(moonLight.target.position);
    sky.position.copy(camera.position);
    finish.uniforms.dim.value = smooth(.35, .75, st.s) * .42;
  }
  let last = 0;
  function tick(now) {
    requestAnimationFrame(tick);
    if (document.hidden) return;
    const t = now / 1000, dt = Math.min(.05, t - last || .016); last = t;
    if (!reduce) {
      const a = mg.attributes.position;
      for (let i = 0; i < MN; i++) {
        const s = seeds[i * 4 + 3], k = i * 3;
        a.array[k] = seeds[i * 4] + Math.sin(t * .23 + s) * .35;
        a.array[k + 1] = seeds[i * 4 + 1] + ((t * .12 + s) % 3) * .35 + Math.sin(t * .5 + s * 2) * .12;
        a.array[k + 2] = seeds[i * 4 + 2] + Math.cos(t * .19 + s) * .35;
      }
      a.needsUpdate = true;
    }
    finish.uniforms.time.value = t % 10; glitterMat.uniforms.time.value = t % 1000; starMat.uniforms.time.value = t % 1000; glitterMat.uniforms.cam.value.copy(camera.position);
    if (intro.k < 1) { if (!intro.t0) intro.t0 = t; intro.k = Math.min(1, intro.fast ? intro.k + dt * 2.2 : (t - intro.t0) / 3.6); const ki = intro.k;
      works.forEach((w, i) => { link.reveal[i] = smooth(.42 + i * .075, .62 + i * .075, ki); }); if (ki >= 1) link.reveal.fill(1); }
    place(t); camera.updateMatrixWorld(); aimTorch(); placeWorks(t, window.SPACE3D_P || 0); link.on = true;
    if (((t * 60) | 0) % 45 === 0) measure();
    composer.render(dt);
  }
  root.classList.add('webgl');
  requestAnimationFrame(tick);
  window.__innerSpace3D = { renderer, scene, camera };
}

let tries = 0;
function boot() { if (!document.querySelector('.space-item') && tries++ < 40) { setTimeout(boot, 100); return; } start(); }
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
