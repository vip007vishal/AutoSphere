/* ===========================================================
   AUTOSPHERE – catalogue & 3D studio logic
   Plain JS + three.js (vendored in lib/three.bundle.js).

   Two modes:
     HOME    a gallery of every vehicle - pick one to step into the showroom
     VIEWER  "free roam": orbit the vehicle and switch to any other one from the sidebar

   Sections
     1. Setup & helpers
     2. Renderer, scene, lights, controls
     3. Environments & floor
     4. Loading models (http fetch  /  local folder)
     5. Model pipeline (fit, orient, dispose, animation, thumbnails)
     6. Camera views
     7. Paint
     8. Sidebar, toolbar, panel, keyboard
     9. Home page & routing
    10. Boot
   =========================================================== */
(() => {
  'use strict';

  /* ---------------------------------------------------------
   * 1. Setup & helpers
   * ------------------------------------------------------- */
  const THREE = window.THREE;
  const $ = (sel, root = document) => root.querySelector(sel);
  const rad = d => d * Math.PI / 180;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const nextFrame = () => new Promise(r => requestAnimationFrame(() => r()));

  const CLASSES = window.VEHICLE_CLASSES;
  const CLASS_BY_ID = Object.fromEntries(CLASSES.map(c => [c.id, c]));
  const CLASS_ORDER = Object.fromEntries(CLASSES.map((c, i) => [c.id, i]));
  // Class, then make, then year: lists group nicely no matter how the manifest is ordered.
  const VEHICLES = [...window.VEHICLES].sort((a, b) =>
    CLASS_ORDER[a.cls] - CLASS_ORDER[b.cls] || a.make.localeCompare(b.make) ||
    (a.year || 0) - (b.year || 0) || a.name.localeCompare(b.name));
  const IS_FILE = location.protocol === 'file:';
  const REGEN = /[?&]regen\b/.test(location.search);   // ?regen -> thumbnail studio: re-renders every vehicle (see the regen tool)

  const store = {
    get(key, fallback) { try { const v = localStorage.getItem('showroom.' + key); return v == null ? fallback : JSON.parse(v); } catch { return fallback; } },
    set(key, value)   { try { localStorage.setItem('showroom.' + key, JSON.stringify(value)); } catch { /* quota / disabled */ } }
  };

  // Appearance themes: Light and Dark (migrate legacy 5-theme values safely).
  const THEMES = {
    light: { id: 'light', label: 'Light', meta: '#F5F5F2' },
    dark:  { id: 'dark',  label: 'Dark',  meta: '#111315' }
  };
  function normalizeTheme(raw) {
    if (raw === 'dark') return 'dark';
    if (raw === 'light' || raw === 'daylight') return 'light';
    return raw ? 'dark' : 'light';
  }
  const savedTheme = normalizeTheme(store.get('theme', 'light'));

  const favs = new Set(store.get('favs', []));            // favourite vehicles (file names)
  let recent = store.get('recent', []);                    // most recently viewed, newest first

  // Thumbnails: built-in ones ship as transparent WebP cut-outs in thumbs/ (listed by js/thumbs.js); any
  // model without one is captured the first time it is viewed and remembered in localStorage.
  // 'thumbs2' replaced the old 'thumbs' key when the framing changed: the old, badly framed JPEGs are dropped.
  try { localStorage.removeItem('showroom.thumbs'); } catch { /* storage disabled */ }
  const BUILTIN_THUMBS = REGEN ? {} : (window.THUMBS || {});
  const runtimeThumbs = REGEN ? {} : store.get('thumbs2', {});

  const rawEnv = store.get('env', 'studio');
  const ENV_IDS = ['studio', 'dark', 'showroom', 'mirror', 'gallery', 'hangar', 'tunnel', 'paddock', 'circuit', 'coastal', 'alpine', 'desert', 'rain'];
  const savedEnv = ENV_IDS.includes(rawEnv) ? rawEnv : 'dark';

  const state = {
    mode: 'home',               // 'home' | 'viewer'
    entry: null,
    theme: savedTheme,
    env: savedEnv,
    exposure: store.get('exposure', 1),
    floor: store.get('floor', true),
    autoRotate: store.get('autoRotate', true),
    fov: store.get('fov', 32),
    spin: store.get('spin', 1.4),
    wire: false,
    flipped: false,
    view: 'three',
    filter: 'all',
    query: '',
    localFiles: null,           // Map(lowercase file name -> File) when a folder was linked
    pivot: null,                // Group holding the current vehicle
    size: new THREE.Vector3(4.6, 1.3, 1.9), // size of the normalised vehicle
    paint: [],                  // [{mat, color, map}]
    paintHex: null,
    thumbs: { ...runtimeThumbs, ...BUILTIN_THUMBS },
    mixer: null,                // AnimationMixer for models that ship animations
    stats: null,
    last: null                  // debug info about the last load
  };

  /* ---------------------------------------------------------
   * 2. Renderer, scene, lights, controls
   * ------------------------------------------------------- */
  const stage = $('#stage');
  const canvas = $('#gl');

  // alpha: the viewer always paints a background, but thumbnails are captured as transparent cut-outs.
  // Without WebGL (disabled, blocklisted GPU, headless) the catalogue, search, sort and specifications still
  // work; only the 3D viewer is unavailable. A do-nothing renderer keeps the shared setup code simple.
  let GL_OK = true;
  const renderer = (() => {
    try { return new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); }
    catch (err) {
      GL_OK = false;
      console.warn('[autosphere] WebGL is unavailable - the 3D viewer is disabled.', err);
      const noop = () => {};
      return {
        shadowMap: {}, capabilities: { getMaxAnisotropy: () => 1 }, info: { memory: { geometries: 0, textures: 0 } },
        setClearColor: noop, setPixelRatio: noop, setSize: noop, render: noop, dispose: noop,
        getPixelRatio: () => 1, getSize: v => v.set(0, 0)
      };
    }
  })();
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;          // the vehicle never moves; refresh on demand
  const MAX_ANISO = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.05, 200);
  camera.position.set(6, 2, 8);

  const controls = new THREE.OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.maxPolarAngle = Math.PI * 0.495;       // never dip under the floor
  controls.screenSpacePanning = true;
  controls.zoomSpeed = 0.8;
  controls.autoRotate = state.autoRotate;
  controls.autoRotateSpeed = 1.4;

  const keyLight = new THREE.DirectionalLight(0xffffff, 2);
  keyLight.position.set(5, 9, 6);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  Object.assign(keyLight.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 30 });
  keyLight.shadow.bias = -0.0004;
  keyLight.shadow.normalBias = 0.03;
  keyLight.shadow.radius = 4;
  const rimLight = new THREE.DirectionalLight(0xffffff, 0.8);
  rimLight.position.set(-6, 4, -7);
  // Key + rim live in one rig so the whole lighting setup can be rotated around the vehicle.
  const lightRig = new THREE.Group();
  lightRig.add(keyLight, rimLight);
  scene.add(lightRig);
  // Holds the visible surroundings of the current environment (walls, sky, props).
  const envRoot = new THREE.Group();
  envRoot.name = 'environment';
  scene.add(envRoot);
  let mirror = null;                               // mirrored copy of the vehicle for reflective floors

  // Render only when something changed (big models + laptops = happy GPU).
  let needsRender = true;
  const invalidate = () => { needsRender = true; };
  controls.addEventListener('change', invalidate);

  function resize() {
    const r = stage.getBoundingClientRect();
    if (!r.width || !r.height) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(r.width, r.height, false);
    camera.aspect = r.width / r.height;
    camera.updateProjectionMatrix();
    updateLimits();
    invalidate();
  }
  new ResizeObserver(resize).observe(stage);

  /* ---------------------------------------------------------
   * 3. Environments & floor
   * ------------------------------------------------------- */
  function radialTexture(stops, { size = 256, srgb = true } = {}) {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    stops.forEach(([t, col]) => g.addColorStop(t, col));
    x.fillStyle = g;
    x.fillRect(0, 0, size, size);
    const t = new THREE.CanvasTexture(c);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  function gradientBackground(stops) {
    const w = 512, h = 512;
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(w * 0.5, h * 0.42, 0, w * 0.5, h * 0.42, h * 0.78);
    g.addColorStop(0, stops[0]);
    g.addColorStop(0.55, stops[1]);
    g.addColorStop(1, stops[2]);
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  // Emissive-box helper used to paint procedural light-panels into an environment map.
  function lightBox(parent, [w, h, d], [x, y, z], color, intensity) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity) }));
    m.position.set(x, y, z);
    parent.add(m);
  }

  function buildShowroomEnv() {
    const s = new THREE.Scene();
    s.add(new THREE.Mesh(new THREE.BoxGeometry(34, 12, 34), new THREE.MeshBasicMaterial({ color: 0x0c0e11, side: THREE.BackSide })));
    for (const x of [-6, -2, 2, 6]) lightBox(s, [0.7, 0.2, 20], [x, 5.7, 0], 0xffffff, 13);
    lightBox(s, [0.3, 3.2, 18], [-16.6, 3, 0], 0xf5efe6, 7);
    lightBox(s, [0.3, 3.2, 18], [16.6, 3, 0], 0xe1e8f0, 7);
    lightBox(s, [14, 2, 0.3], [0, 3, -16.6], 0xffffff, 3);
    return s;
  }

  function buildDarkStudioEnv() {
    const s = new THREE.Scene();
    s.add(new THREE.Mesh(new THREE.BoxGeometry(34, 12, 34), new THREE.MeshBasicMaterial({ color: 0x08090b, side: THREE.BackSide })));
    lightBox(s, [12, 0.25, 18], [0, 5.7, 0], 0xf7f8fa, 10);
    lightBox(s, [0.3, 2.8, 16], [-16.6, 3, 0], 0xd8dde3, 5);
    lightBox(s, [0.3, 2.8, 16], [16.6, 3, 0], 0xd8dde3, 5);
    return s;
  }

  /* --- procedural textures ------------------------------------------------------
   * Everything an environment shows is painted at runtime (no image files, no network):
   * equirectangular skies for the locations, tiling ground textures, facades and neon strips. */
  function rng(seed) { let s = seed >>> 0; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); }
  function canvasTex(w, h, paint, { srgb = true, repeat = null, equirect = false } = {}) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    paint(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
    if (equirect) t.mapping = THREE.EquirectangularReflectionMapping;
    t.anisotropy = MAX_ANISO;
    return t;
  }
  function speckle(g, w, h, base, n, amp, seed = 1) {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    const r = rng(seed);
    for (let i = 0; i < n; i++) {
      const v = (r() - 0.5) * amp;
      g.fillStyle = v > 0 ? `rgba(255,255,255,${v})` : `rgba(0,0,0,${-v})`;
      g.fillRect(r() * w, r() * h, 1 + r() * 2.2, 1 + r() * 2.2);
    }
  }

  // Sky painting helpers. Canvas x = azimuth (three.js equirect convention), y = elevation (top = zenith).
  const SKY = {
    x: (dir, w) => (Math.atan2(dir[2], dir[0]) / (Math.PI * 2) + 0.5) * w,
    y: (elDeg, h) => (0.5 - elDeg / 180) * h,
    grad(g, w, h, stops) {                       // stops: [elevationDeg, colour] from +90 to -90
      const gr = g.createLinearGradient(0, 0, 0, h);
      for (const [el, col] of stops) gr.addColorStop(Math.min(1, Math.max(0, 0.5 - el / 180)), col);
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    },
    glow(g, w, h, dir, elDeg, radiusDeg, stops) {   // soft radial glow (sun halo, city light)
      const x = SKY.x(dir, w), y = SKY.y(elDeg, h), r = radiusDeg * w / 360;
      for (const dx of [-w, 0, w]) {
        const gr = g.createRadialGradient(x + dx, y, 0, x + dx, y, r);
        stops.forEach(([t, c]) => gr.addColorStop(t, c));
        g.fillStyle = gr; g.fillRect(x + dx - r, y - r, r * 2, r * 2);
      }
    },
    ridge(g, w, h, { seed, base, amp, rough = 0.56, color, snow = null, snowLine = 0, octaves = 8 }) {
      const n = 1 << octaves, r = rng(seed), H = new Float32Array(n + 1);
      let step = n, scale = 1;
      H[0] = H[n] = 0.5;
      while (step > 1) {
        const half = step / 2;
        for (let i = half; i < n; i += step) H[i] = (H[i - half] + H[i + half]) / 2 + (r() - 0.5) * scale;
        step = half; scale *= rough;
      }
      let mn = Infinity, mx = -Infinity;
      for (const v of H) { mn = Math.min(mn, v); mx = Math.max(mx, v); }
      const hy = h / 2, pd = h / 180;
      g.save();
      g.beginPath(); g.moveTo(0, hy + 3);
      for (let i = 0; i <= n; i++) g.lineTo(i / n * w, hy - (base + (H[i] - mn) / (mx - mn || 1) * amp) * pd);
      g.lineTo(w, hy + 3); g.closePath();
      g.fillStyle = color; g.fill();
      if (snow) {
        g.clip();
        const sy = hy - snowLine * pd, gr = g.createLinearGradient(0, sy - amp * pd * 0.6, 0, sy);
        gr.addColorStop(0, snow); gr.addColorStop(0.75, snow); gr.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = gr; g.fillRect(0, 0, w, sy);
      }
      g.restore();
    },
    skyline(g, w, h, { seed, color, minH, maxH, windows = null, density = 0.3, gap = 1.2 }) {
      const r = rng(seed), hy = h / 2, pd = h / 180, pw = w / 360;
      let x = 0;
      while (x < w) {
        const bw = (0.7 + r() * 2.6) * pw, bh = (minH + r() * r() * (maxH - minH)) * pd;
        g.fillStyle = color; g.fillRect(x, hy - bh, bw + 0.5, bh + 3);
        if (windows) {
          const ws = Math.max(1, w / 1400);
          for (let yy = hy - bh + 3 * ws; yy < hy - 2 * ws; yy += 4 * ws)
            for (let xx = x + 1.5 * ws; xx < x + bw - 2 * ws; xx += 3.4 * ws)
              if (r() < density) { g.fillStyle = windows[(r() * windows.length) | 0]; g.fillRect(xx, yy, 1.5 * ws, 1.8 * ws); }
        }
        x += bw + r() * gap * pw;
      }
    },
    mesas(g, w, h, { seed, count, color, shade, minH, maxH }) {
      const r = rng(seed), hy = h / 2, pd = h / 180, pw = w / 360;
      for (let i = 0; i < count; i++) {
        const cx = r() * w, bw = (5 + r() * 16) * pw, bh = (minH + r() * (maxH - minH)) * pd, tw = bw * (0.45 + r() * 0.25);
        for (const dx of [-w, 0, w]) {
          g.beginPath();
          g.moveTo(cx + dx - bw / 2, hy + 2); g.lineTo(cx + dx - tw / 2, hy - bh); g.lineTo(cx + dx + tw / 2, hy - bh); g.lineTo(cx + dx + bw / 2, hy + 2);
          g.closePath(); g.fillStyle = color; g.fill();
          g.fillStyle = shade; g.fillRect(cx + dx - tw / 2, hy - bh, tw, Math.max(1, bh * 0.08));
        }
      }
    },
    stars(g, w, h, n, seed) {
      const r = rng(seed);
      for (let i = 0; i < n; i++) {
        const y = Math.pow(r(), 1.6) * h * 0.45;
        g.fillStyle = `rgba(255,255,255,${0.25 + r() * 0.6})`;
        g.fillRect(r() * w, y, r() < 0.06 ? 2 : 1, 1);
      }
    },
    rain(g, w, h, n, seed) {
      const r = rng(seed);
      g.strokeStyle = 'rgba(190,205,230,0.07)'; g.lineWidth = Math.max(1, w / 2048);
      g.beginPath();
      for (let i = 0; i < n; i++) { const x = r() * w, y = r() * h, l = (8 + r() * 22) * w / 2048; g.moveTo(x, y); g.lineTo(x - l * 0.18, y + l); }
      g.stroke();
    }
  };

  // Linear HDR equirect for image-based lighting: the painted sky plus true over-bright lights (sun,
  // floodlights), so reflections and speculars get a real light source rather than a clipped white blob.
  const SRGB_LIN = Array.from({ length: 256 }, (_, i) => { const c = i / 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); });
  function hdrSky(paint, lights = [], W = 512, H = 256) {
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const g = c.getContext('2d', { willReadFrequently: true });
    paint(g, W, H);
    const px = g.getImageData(0, 0, W, H).data;
    const data = new Float32Array(W * H * 4);
    const L = lights.map(l => ({ d: new THREE.Vector3(...l.dir).normalize(), c: new THREE.Color(l.color), i: l.intensity, s: rad(l.size) }));
    for (let r = 0; r < H; r++) {
      const v = 1 - (r + 0.5) / H, th = (v - 0.5) * Math.PI, ct = Math.cos(th), st = Math.sin(th);
      const row = (H - 1 - r) * W;             // DataTexture rows run bottom-up
      for (let q = 0; q < W; q++) {
        const i = (r * W + q) * 4, o = (row + q) * 4;
        let R = SRGB_LIN[px[i]], G = SRGB_LIN[px[i + 1]], B = SRGB_LIN[px[i + 2]];
        if (L.length) {
          const ph = ((q + 0.5) / W - 0.5) * Math.PI * 2, x = ct * Math.cos(ph), z = ct * Math.sin(ph);
          for (const l of L) {
            const a = Math.acos(Math.min(1, Math.max(-1, x * l.d.x + st * l.d.y + z * l.d.z))) / l.s;
            if (a < 4) { const k = l.i * Math.exp(-a * a); R += l.c.r * k; G += l.c.g * k; B += l.c.b * k; }
          }
        }
        data[o] = R; data[o + 1] = G; data[o + 2] = B; data[o + 3] = 1;
      }
    }
    const t = new THREE.DataTexture(data, W, H, THREE.RGBAFormat, THREE.FloatType);
    t.mapping = THREE.EquirectangularReflectionMapping;
    t.magFilter = t.minFilter = THREE.LinearFilter;
    t.needsUpdate = true;
    return t;
  }

  /* --- visible props --------------------------------------------------------- */
  const stdMat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, metalness: 0, ...o });
  const glowMat = (color, k = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), toneMapped: true });
  function addMesh(group, geo, mat, [x, y, z] = [0, 0, 0], { shadow = false, receive = false } = {}) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = receive;
    group.add(m); return m;
  }
  function groundPlane(group, tex, color = 0xffffff, rough = 1, radius = 260) {
    return addMesh(group, new THREE.CircleGeometry(radius, 64).rotateX(-Math.PI / 2), stdMat(color, { map: tex, roughness: rough }), [0, 0, 0], { receive: true });
  }
  // A road along Z (vehicles are normalised lengthwise onto Z), `x` offsets it so the car sits in a lane.
  function road(group, { width = 8, x = 1.8, len = 420, base = '#2a2c2f', edge = '#e6e6e0', center = '#d8b23a', style = 'double', seed = 3, rough = 0.86, kerb = false }) {
    const tex = canvasTex(512, 1024, (g, w, h) => {
      speckle(g, w, h, base, 30000, 0.2, seed);
      const pm = w / width;
      if (kerb) {
        for (let y = 0; y < h; y += h / 8) {
          g.fillStyle = (y / (h / 8)) % 2 ? '#e8e6e1' : '#b8312c';
          g.fillRect(0, y, 0.9 * pm, h / 8); g.fillRect(w - 0.9 * pm, y, 0.9 * pm, h / 8);
        }
      }
      g.fillStyle = edge;
      g.fillRect((kerb ? 1.0 : 0.3) * pm, 0, 0.14 * pm, h); g.fillRect(w - (kerb ? 1.14 : 0.44) * pm, 0, 0.14 * pm, h);
      g.fillStyle = center;
      if (style === 'double') { g.fillRect(w / 2 - 0.22 * pm, 0, 0.1 * pm, h); g.fillRect(w / 2 + 0.12 * pm, 0, 0.1 * pm, h); }
      else if (style === 'dashed') for (let y = 0; y < h; y += h / 4) g.fillRect(w / 2 - 0.06 * pm, y, 0.12 * pm, h / 9);
    }, { repeat: [1, len / 40] });
    return addMesh(group, new THREE.PlaneGeometry(width, len).rotateX(-Math.PI / 2), stdMat(0xffffff, { map: tex, roughness: rough }), [-x, 0.004, 0], { receive: true });
  }
  function guardrail(group, x, len = 400) {
    const posts = new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, 0.75, 0.16), stdMat(0x8d9196, { metalness: 0.6, roughness: 0.45 }), Math.floor(len / 4));
    const m = new THREE.Matrix4();
    for (let i = 0; i < posts.count; i++) { m.makeTranslation(x, 0.375, -len / 2 + i * 4); posts.setMatrixAt(i, m); }
    group.add(posts);
    addMesh(group, new THREE.BoxGeometry(0.05, 0.32, len), stdMat(0xb4b8bc, { metalness: 0.75, roughness: 0.3 }), [x + 0.1, 0.62, 0]);
  }
  function disposeGroup(root) {
    root.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      const mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
      for (const mt of mats) { for (const v of Object.values(mt)) if (v && v.isTexture) v.dispose(); mt.dispose(); }
    });
  }

  /* --- PMREM light rooms for the interiors -------------------------------------- */
  function roomScene(color, size = [34, 12, 34]) {
    const s = new THREE.Scene();
    s.add(new THREE.Mesh(new THREE.BoxGeometry(...size), new THREE.MeshBasicMaterial({ color, side: THREE.BackSide })));
    return s;
  }
  function buildMirrorEnv() {
    const s = roomScene(0x030304);
    for (const x of [-4.5, -1.5, 1.5, 4.5]) lightBox(s, [0.09, 0.09, 26], [x, 5.8, 0], 0xffffff, 34);
    for (const z of [-9, -3, 3, 9]) { lightBox(s, [0.1, 7, 0.1], [-16.8, 3, z], 0xe8eef8, 14); lightBox(s, [0.1, 7, 0.1], [16.8, 3, z], 0xe8eef8, 14); }
    return s;
  }
  function buildGalleryEnv() {
    const s = roomScene(0x8f8b84, [44, 16, 44]);
    lightBox(s, [20, 0.3, 20], [0, 7.8, 0], 0xfffaf2, 5.5);
    lightBox(s, [0.3, 9, 30], [-21.8, 4, 0], 0xf4efe6, 1.6);
    lightBox(s, [0.3, 9, 30], [21.8, 4, 0], 0xf4efe6, 1.6);
    lightBox(s, [30, 9, 0.3], [0, 4, -21.8], 0xf6f2ea, 1.3);
    lightBox(s, [44, 0.3, 44], [0, -7.8, 0], 0xb5b1aa, 0.6);
    return s;
  }
  function buildHangarEnv() {
    const s = roomScene(0x14171a, [64, 24, 64]);
    for (const x of [-10, 0, 10]) for (const z of [-20, -10, 0, 10, 20]) lightBox(s, [1.4, 0.2, 1.4], [x, 11.6, z], 0xfff1dc, 26);
    lightBox(s, [26, 13, 0.3], [0, 5.5, -31.6], 0xdfe9f5, 3.6);       // open hangar door: daylight
    lightBox(s, [64, 0.3, 64], [0, -11.8, 0], 0x2a2d30, 1);
    return s;
  }
  function neonTexture(colors = ['#00e5ff', '#ff2bd6']) {
    return canvasTex(256, 512, (g, w, h) => {
      g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
      colors.forEach((c, i) => {
        const y = (i + 0.5) * h / colors.length;
        const gr = g.createLinearGradient(0, y - 22, 0, y + 22);
        gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, c); gr.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = gr; g.fillRect(0, y - 22, w, 44);
        g.fillStyle = '#fff'; g.globalAlpha = 0.9; g.fillRect(0, y - 2, w, 4); g.globalAlpha = 1;
      });
      for (const u of [0.04, 0.96]) { g.fillStyle = '#9fdcff'; g.fillRect(u * w - 2, 0, 4, h); }   // LED edge strips
    }, { repeat: [1, 15] });
  }
  function tunnelMesh(tex, k = 1, basic = false) {
    const geo = new THREE.CylinderGeometry(7.5, 7.5, 120, 64, 1, true, Math.PI / 2, Math.PI).rotateX(Math.PI / 2);
    const mat = basic
      ? new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(1, 1, 1).multiplyScalar(k), side: THREE.BackSide })
      : new THREE.MeshStandardMaterial({ color: 0x0c0d12, roughness: 0.55, metalness: 0.4, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: k, side: THREE.BackSide });
    return new THREE.Mesh(geo, mat);
  }
  function buildTunnelEnv() {
    const s = roomScene(0x020203, [60, 30, 140]);
    const tex = neonTexture();
    s.add(tunnelMesh(tex, 6, true));
    s.userData.dispose = () => tex.dispose();
    return s;
  }
  function buildRainEnv() {
    const s = roomScene(0x05060b, [80, 40, 80]);
    const r = rng(77);
    const warm = [0xffd9a0, 0xfff0d0, 0xbfd8ff];
    for (let i = 0; i < 160; i++) {
      const a = r() * Math.PI * 2, d = 22 + r() * 14;
      lightBox(s, [0.8, 0.5, 0.8], [Math.cos(a) * d, 2 + r() * 16, Math.sin(a) * d], warm[(r() * 3) | 0], 2 + r() * 4);
    }
    const neon = [0xff2bd6, 0x00e5ff, 0xffa31a, 0x7c4dff];
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + r() * 0.3, d = 13 + r() * 6;
      lightBox(s, [3 + r() * 4, 0.6 + r() * 1.2, 3 + r() * 4], [Math.cos(a) * d, 3 + r() * 5, Math.sin(a) * d], neon[i % 4], 9 + r() * 8);
    }
    for (const z of [-12, 0, 12]) lightBox(s, [0.8, 0.3, 0.8], [7, 7, z], 0xffb46b, 18);       // sodium street lamps
    return s;
  }

  /* --- the environments ------------------------------------------------------
   *  floor:  the glossy disc under the car (null = the location supplies its own ground)
   *  reflect: strength of the mirrored-vehicle reflection on that floor (0 = none)
   *  sky:    painter for an equirectangular backdrop (locations); stops: screen-space gradient (rooms)
   *  hdr:    lights added to the image-based lighting of a location (sun, floodlights)
   *  build:  visible props, added to envRoot
   * ------------------------------------------------------------------------- */
  const SUN = (azDeg, elDeg) => { const a = rad(azDeg), e = rad(elDeg); return [Math.cos(e) * Math.cos(a), Math.sin(e), Math.cos(e) * Math.sin(a)]; };
  const ENVS = {
    studio: {
      label: 'White Cyclorama', group: 'Studio', light: true, swatch: ['#FFFFFF', '#E4E7E4'],
      stops: ['#F4F5F2', '#E2E5E2', '#C9CECB'], floor: { color: 0xeceeec, rough: 0.5 }, key: [0xffffff, 2.0], rim: [0xe6ecf5, 0.7], env: 1.0,
      pool: 0xffffff, poolOp: 0, make: () => new THREE.RoomEnvironment()
    },
    dark: {
      label: 'Graphite Studio', group: 'Studio', swatch: ['#3A4047', '#15181B'],
      stops: ['#2B3036', '#191C1F', '#0D0F11'], floor: { color: 0x15181b, rough: 0.34, reflect: 0.08, under: 0x0d0f11 }, key: [0xf7f8fa, 2.2], rim: [0xcfd8e3, 1.0], env: 1.05,
      pool: 0xdfe4ea, poolOp: 0.035, make: buildDarkStudioEnv
    },
    showroom: {
      label: 'Showroom', group: 'Studio', swatch: ['#454B52', '#16191C'],
      stops: ['#373C42', '#1E2226', '#101215'], floor: { color: 0x15181b, rough: 0.3, reflect: 0.16, under: 0x101215, envI: 0.45 }, key: [0xfff5e8, 2.3], rim: [0xc8d4e3, 1.1], env: 1.1,
      pool: 0xe6ebf0, poolOp: 0.08, make: buildShowroomEnv
    },
    mirror: {
      label: 'Black Mirror', group: 'Studio', swatch: ['#1A1C20', '#000000'],
      stops: ['#0E0F12', '#060708', '#000000'], floor: { color: 0x050506, rough: 0.06, metal: 0.2, reflect: 0.5, under: 0x000000, envI: 0.6 }, key: [0xffffff, 1.4], rim: [0xdce6f5, 1.4], env: 1.15,
      pool: 0xffffff, poolOp: 0.05, fog: [0x000000, 26, 70], make: buildMirrorEnv
    },
    gallery: {
      label: 'Architectural Gallery', group: 'Studio', light: true, swatch: ['#F6F3EE', '#CFCAC2'],
      stops: ['#EEEBE5', '#DDD9D2', '#C8C3BB'], floor: { color: 0xb9b6b0, rough: 0.32, reflect: 0.08, under: 0xb4b0aa }, key: [0xfff6ea, 1.7], rim: [0xf0f2f6, 0.6], env: 1.05,
      pool: 0xffffff, poolOp: 0, fog: [0xddd9d2, 40, 90], make: buildGalleryEnv,
      build(g) {
        const wall = stdMat(0xf3f1ec, { roughness: 0.95 });
        for (let i = 0; i < 6; i++) {
          const a = i / 6 * Math.PI * 2 + Math.PI / 6, m = addMesh(g, new THREE.PlaneGeometry(15, 10), wall, [Math.cos(a) * 24, 5, Math.sin(a) * 24], { receive: true });
          m.lookAt(0, 5, 0);
        }
        const col = stdMat(0xe9e6e0, { roughness: 0.7 });
        for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; addMesh(g, new THREE.CylinderGeometry(0.4, 0.4, 10, 24), col, [Math.cos(a) * 21, 5, Math.sin(a) * 21], { shadow: true }); }
        addMesh(g, new THREE.CircleGeometry(60, 48).rotateX(-Math.PI / 2), stdMat(0xb9b6b0, { roughness: 0.4 }), [0, -0.003, 0], { receive: true });
      }
    },
    hangar: {
      label: 'Industrial Hangar', group: 'Studio', swatch: ['#3B4149', '#121417'],
      stops: ['#262B31', '#16191D', '#0B0C0E'], floor: { color: 0x34383c, rough: 0.42, reflect: 0.1, under: 0x1b1d20, envI: 0.5 }, key: [0xfff0dc, 2.1], rim: [0xc9d8ea, 1.3], env: 1.0,
      pool: 0xfff2dd, poolOp: 0.1, fog: [0x0d0f12, 24, 72], make: buildHangarEnv,
      build(g) {
        const steel = stdMat(0x3a3f45, { metalness: 0.7, roughness: 0.45 });
        for (let z = -28; z <= 28; z += 8) {
          const arch = addMesh(g, new THREE.TorusGeometry(16, 0.22, 8, 48, Math.PI), steel, [0, 0, z]);
          arch.scale.y = 0.85;
        }
        const lamp = glowMat(0xfff1dc, 3.2);
        for (const x of [-8, 0, 8]) for (let z = -24; z <= 24; z += 8) addMesh(g, new THREE.CylinderGeometry(0.55, 0.7, 0.3, 20), lamp, [x, 12.2, z]);
        const lines = canvasTex(1024, 1024, (c, w, h) => {
          speckle(c, w, h, '#3b3f43', 60000, 0.16, 11);
          c.strokeStyle = '#d4a514'; c.lineWidth = 7; c.strokeRect(w * 0.37, h * 0.3, w * 0.26, h * 0.4);
          c.setLineDash([26, 22]); c.lineWidth = 4; c.beginPath(); c.moveTo(w * 0.2, 0); c.lineTo(w * 0.2, h); c.moveTo(w * 0.8, 0); c.lineTo(w * 0.8, h); c.stroke();
        });
        addMesh(g, new THREE.PlaneGeometry(26, 26).rotateX(-Math.PI / 2), stdMat(0xffffff, { map: lines, roughness: 0.55, transparent: true, alphaMap: radialTexture([[0, '#fff'], [0.55, '#fff'], [1, '#000']], { srgb: false }) }), [0, 0.002, 0], { receive: true });
      }
    },
    tunnel: {
      label: 'Neon Tunnel', group: 'Studio', swatch: ['#2A0F3A', '#03040A'], accent: 'linear-gradient(90deg,#00e5ff,#ff2bd6)',
      stops: ['#0A0B12', '#05060A', '#000000'], floor: { color: 0x0a0b0f, rough: 0.14, metal: 0.1, reflect: 0.42, under: 0x020203 }, key: [0xd7f6ff, 1.2], rim: [0xff6be6, 1.8], env: 1.1,
      pool: 0x8fe9ff, poolOp: 0.06, fog: [0x000000, 18, 58], make: buildTunnelEnv,
      build(g) { g.add(tunnelMesh(neonTexture(), 2.4)); }
    },
    paddock: {
      label: 'Motorsport Paddock', group: 'Location', swatch: ['#B8C3CC', '#4E5459'],
      floor: null, key: [0xf4f7fb, 2.0], rim: [0xdfe7f0, 0.9], env: 1.0, keyPos: SUN(-35, 58), fog: [0xc3ccd3, 50, 220],
      sky(g, w, h) {
        SKY.grad(g, w, h, [[90, '#8fa3b6'], [30, '#b4c2ce'], [3, '#d3dbe1'], [0, '#c9d1d7'], [-1, '#4d5257'], [-90, '#3a3e42']]);
        SKY.ridge(g, w, h, { seed: 5, base: 0.4, amp: 2.2, color: '#9aa6ae' });
        SKY.skyline(g, w, h, { seed: 9, color: '#6f7980', minH: 1.2, maxH: 3.6, gap: 0.2 });
      },
      hdr: [{ dir: SUN(-35, 58), color: 0xffffff, intensity: 6, size: 14 }],
      build(g) {
        groundPlane(g, canvasTex(512, 512, (c, w, h) => speckle(c, w, h, '#45494e', 22000, 0.18, 21), { repeat: [70, 70] }), 0xffffff, 0.9);
        road(g, { width: 12, x: -1.5, base: '#3d4146', edge: '#f2f2ee', center: '#f2f2ee', style: 'dashed', seed: 4 });
        const facade = canvasTex(512, 256, (c, w, h) => {
          c.fillStyle = '#e9ecef'; c.fillRect(0, 0, w, h);
          c.fillStyle = '#2c3136'; c.fillRect(0, 0, w, h * 0.16);
          const gr = c.createLinearGradient(0, h * 0.24, 0, h);
          gr.addColorStop(0, '#3a3f45'); gr.addColorStop(1, '#16191c');
          c.fillStyle = gr; c.fillRect(w * 0.08, h * 0.24, w * 0.84, h * 0.76);
          c.fillStyle = '#c8102e'; c.fillRect(0, h * 0.16, w, h * 0.04);
        }, { repeat: [8, 1] });
        const f = addMesh(g, new THREE.PlaneGeometry(80, 6), stdMat(0xffffff, { map: facade, roughness: 0.7 }), [-15, 3, 0], { receive: true });
        f.rotation.y = Math.PI / 2;
        addMesh(g, new THREE.BoxGeometry(10, 0.6, 80), stdMat(0xd7dbdf), [-20, 6.3, 0]);
        addMesh(g, new THREE.BoxGeometry(0.6, 1.1, 160), stdMat(0xeceff1, { roughness: 0.6 }), [12, 0.55, 0], { shadow: true, receive: true });
        const fence = canvasTex(128, 128, (c, w, h) => { c.strokeStyle = '#cfd5da'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 0); c.lineTo(w, h); c.moveTo(w, 0); c.lineTo(0, h); c.stroke(); }, { repeat: [160, 3] });
        const fm = addMesh(g, new THREE.PlaneGeometry(160, 3.2), new THREE.MeshStandardMaterial({ map: fence, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.4 }), [12, 2.7, 0]);
        fm.rotation.y = Math.PI / 2;
      }
    },
    circuit: {
      label: 'Night Circuit', group: 'Location', swatch: ['#1B2440', '#05070C'],
      floor: null, key: [0xe9f1ff, 2.6], rim: [0x9fb6ff, 1.2], env: 1.0, exposure: 1.05, keyPos: [9, 14, 7], rimPos: [-11, 9, -8], fog: [0x070a12, 40, 170],
      sky(g, w, h) {
        SKY.grad(g, w, h, [[90, '#03050b'], [25, '#0a1022'], [2, '#1b2440'], [0, '#202a44'], [-1, '#0a0c10'], [-90, '#050608']]);
        SKY.stars(g, w, h, 900 * (w / 2048), 13);
        SKY.glow(g, w, h, [0, 0, -1], 0, 40, [[0, 'rgba(255,170,90,0.22)'], [1, 'rgba(255,170,90,0)']]);
        SKY.skyline(g, w, h, { seed: 31, color: '#0b0e16', minH: 0.6, maxH: 2.6, windows: ['#ffcf8a', '#ffe7bd'], density: 0.18 });
      },
      hdr: [[9, 14, 7], [-11, 9, -8], [-10, 13, 12], [12, 10, -14]].map(d => ({ dir: d, color: 0xeef4ff, intensity: 40, size: 2.2 })),
      build(g) {
        groundPlane(g, canvasTex(512, 512, (c, w, h) => speckle(c, w, h, '#14210f', 26000, 0.2, 41), { repeat: [80, 80] }), 0xffffff, 1);
        road(g, { width: 14, x: 0, base: '#202225', edge: '#f4f4f0', center: '#f4f4f0', style: 'none', seed: 8, rough: 0.7, kerb: true });
        const pole = stdMat(0x5a6068, { metalness: 0.6, roughness: 0.5 }), head = glowMat(0xf4f8ff, 6);
        for (const [x, z] of [[18, 14], [-20, -12], [-18, 22], [20, -24]]) {
          addMesh(g, new THREE.CylinderGeometry(0.22, 0.32, 20, 12), pole, [x, 10, z]);
          const hd = addMesh(g, new THREE.BoxGeometry(3.2, 1.4, 0.4), head, [x, 20, z]);
          hd.lookAt(0, 0, 0);
        }
      }
    },
    coastal: {
      label: 'Sunset Coastal Road', group: 'Location', swatch: ['#F29A55', '#3B2A55'],
      floor: null, key: [0xffb36b, 2.6], rim: [0x8f7cff, 0.9], env: 1.0, keyPos: SUN(-20, 9), fog: [0xd88a63, 60, 260],
      sky(g, w, h) {
        SKY.grad(g, w, h, [[90, '#1d2350'], [35, '#47407a'], [12, '#c0607a'], [4, '#f3925a'], [0, '#ffc07a'], [-0.5, '#36507a'], [-12, '#1d2c4c'], [-90, '#10182a']]);
        SKY.glow(g, w, h, SUN(-20, 9), 9, 26, [[0, 'rgba(255,214,150,0.95)'], [0.12, 'rgba(255,170,90,0.6)'], [1, 'rgba(255,140,80,0)']]);
        SKY.glow(g, w, h, SUN(-20, 9), 9, 1.6, [[0, 'rgba(255,250,235,1)'], [0.7, 'rgba(255,236,190,1)'], [1, 'rgba(255,220,160,0)']]);
        SKY.ridge(g, w, h, { seed: 17, base: -0.2, amp: 3.2, rough: 0.6, color: 'rgba(40,30,62,0.92)' });
        const sx = SKY.x(SUN(-20, 9), w), r = rng(3);       // glitter on the sea towards the sun
        for (let i = 0; i < 900 * w / 2048; i++) {
          const dy = Math.pow(r(), 2) * h * 0.2, spread = (6 + dy * 0.9) * (r() - 0.5) * 2;
          g.fillStyle = `rgba(255,${190 + r() * 50 | 0},140,${0.5 * (1 - dy / (h * 0.2))})`;
          g.fillRect(sx + spread, h / 2 + 2 + dy, 2 + r() * 8 * w / 2048, 1);
        }
      },
      hdr: [{ dir: SUN(-20, 9), color: 0xffb06a, intensity: 60, size: 2.5 }],
      build(g) {
        road(g, { width: 8, x: -1.9, base: '#2f3033', seed: 6 });
        guardrail(g, -6.2);
        // The sea, a few metres below the road, with a dark cliff edge (fog-free so it meets the painted horizon).
        addMesh(g, new THREE.PlaneGeometry(260, 520).rotateX(-Math.PI / 2), stdMat(0x1b2a48, { roughness: 0.32, fog: false }), [-136.5, -5, 0]);
        const cliff = addMesh(g, new THREE.PlaneGeometry(420, 5.2), stdMat(0x2a2522, { roughness: 1 }), [-6.5, -2.5, 0]);
        cliff.rotation.y = -Math.PI / 2;
        const verge = canvasTex(512, 512, (c, w, h) => speckle(c, w, h, '#4b4232', 26000, 0.25, 51), { repeat: [30, 120] });
        addMesh(g, new THREE.PlaneGeometry(120, 420).rotateX(-Math.PI / 2), stdMat(0xffffff, { map: verge }), [64.1, 0, 0], { receive: true });
        addMesh(g, new THREE.PlaneGeometry(1.2, 420).rotateX(-Math.PI / 2), stdMat(0x5a5650), [-5.8, 0.003, 0], { receive: true });
      }
    },
    alpine: {
      label: 'Alpine Mountain Pass', group: 'Location', swatch: ['#9CC3E6', '#5E6E5A'],
      floor: null, key: [0xfffaf0, 2.7], rim: [0xb7d3ff, 1.0], env: 1.0, keyPos: SUN(-60, 42), fog: [0xc9dcec, 70, 300],
      sky(g, w, h) {
        SKY.grad(g, w, h, [[90, '#3d78c0'], [30, '#79a9dc'], [6, '#c4dbef'], [0, '#e3edf5'], [-1, '#56634e'], [-90, '#3c4636']]);
        SKY.ridge(g, w, h, { seed: 2, base: 1.5, amp: 12, color: '#a9bccd', snow: '#f4f8fb', snowLine: 8.5 });
        SKY.ridge(g, w, h, { seed: 8, base: 0.8, amp: 8, color: '#7f8f9c', snow: '#eef3f7', snowLine: 6.5 });
        SKY.ridge(g, w, h, { seed: 12, base: 0.2, amp: 3.4, rough: 0.7, color: '#3f5242' });
      },
      hdr: [{ dir: SUN(-60, 42), color: 0xfff6e8, intensity: 70, size: 1.6 }],
      build(g) {
        groundPlane(g, canvasTex(512, 512, (c, w, h) => speckle(c, w, h, '#556148', 30000, 0.24, 61), { repeat: [70, 70] }), 0xffffff, 1);
        road(g, { width: 7.5, x: -1.9, base: '#36383b', center: '#f0f0ea', style: 'dashed', seed: 9 });
        guardrail(g, -5.9);
      }
    },
    desert: {
      label: 'Desert Highway', group: 'Location', swatch: ['#F4D8A8', '#B9764A'],
      floor: null, key: [0xfff0d6, 3.0], rim: [0xc9dcff, 0.8], env: 1.0, exposure: 0.95, keyPos: SUN(30, 62), fog: [0xead7b8, 80, 320],
      sky(g, w, h) {
        SKY.grad(g, w, h, [[90, '#5d9ad0'], [30, '#9cc4e0'], [5, '#e9dcc3'], [0, '#f2dfbf'], [-1, '#c49a6c'], [-90, '#a77a4e']]);
        SKY.mesas(g, w, h, { seed: 4, count: 14, color: '#c98a5e', shade: '#e0a77a', minH: 0.8, maxH: 2.4 });
        SKY.mesas(g, w, h, { seed: 7, count: 9, color: '#a8653f', shade: '#c88458', minH: 1.6, maxH: 4.2 });
      },
      hdr: [{ dir: SUN(30, 62), color: 0xfff1da, intensity: 90, size: 1.5 }],
      build(g) {
        groundPlane(g, canvasTex(512, 512, (c, w, h) => speckle(c, w, h, '#c9a174', 34000, 0.2, 71), { repeat: [60, 60] }), 0xffffff, 1);
        road(g, { width: 8, x: -1.9, base: '#4a4642', seed: 12 });
      }
    },
    rain: {
      label: 'Rainy City Night', group: 'Location', swatch: ['#2A2346', '#07080D'],
      floor: { color: 0x17191d, rough: 0.12, metal: 0.1, reflect: 0.38, under: 0x07080c, map: 'wet' }, key: [0xffd2a1, 1.3], rim: [0x6fd7ff, 1.6], env: 1.15,
      keyPos: [7, 9, 4], rimPos: [-9, 5, -6], pool: 0xffb46b, poolOp: 0.08, fog: [0x0a0c14, 22, 95],
      sky(g, w, h) {
        SKY.grad(g, w, h, [[90, '#06070c'], [20, '#141629'], [2, '#2a2346'], [0, '#2b2442'], [-1, '#0b0c12'], [-90, '#050609']]);
        for (const [a, c] of [[30, 'rgba(255,43,214,0.35)'], [140, 'rgba(0,229,255,0.28)'], [250, 'rgba(255,163,26,0.3)']])
          SKY.glow(g, w, h, SUN(a, 0), 3, 22, [[0, c], [1, 'rgba(0,0,0,0)']]);
        SKY.skyline(g, w, h, { seed: 91, color: '#0b0c14', minH: 3, maxH: 16, windows: ['#ffd9a0', '#fff1d6', '#9fc7ff', '#ff7ae6'], density: 0.28, gap: 0.3 });
        SKY.rain(g, w, h, 2600 * w / 2048, 5);
      },
      build(g) {
        const pole = stdMat(0x2b2e33, { metalness: 0.7, roughness: 0.4 }), bulb = glowMat(0xffb46b, 4);
        for (const z of [-12, 0, 12]) {
          addMesh(g, new THREE.CylinderGeometry(0.09, 0.12, 7, 10), pole, [7.5, 3.5, z]);
          addMesh(g, new THREE.BoxGeometry(1.2, 0.08, 0.08), pole, [6.9, 7, z]);
          addMesh(g, new THREE.SphereGeometry(0.22, 16, 8), bulb, [6.4, 6.85, z]);
        }
        const neon = [[0xff2bd6, -14, -10], [0x00e5ff, -16, 8], [0xffa31a, 15, -16]];
        for (const [c, x, z] of neon) { const m = addMesh(g, new THREE.BoxGeometry(4, 0.6, 0.12), glowMat(c, 3), [x, 5.5, z]); m.lookAt(0, 5.5, 0); }
      },
      make: buildRainEnv
    }
  };
  const ENV_ORDER = Object.keys(ENVS);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envCache = new Map();          // id -> { target, bg, fog, group, floorMap }
  const ENV_KEEP = 3;                  // environments kept in GPU memory (the rest are rebuilt on demand)
  const ENV_PINNED = new Set(['showroom']);   // thumbnails always light with the showroom room

  function disposeScene(root) {
    root.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
    if (root.userData.dispose) root.userData.dispose();
  }
  function wetAsphalt() {
    return canvasTex(512, 512, (g, w, h) => {
      speckle(g, w, h, '#1d1f23', 30000, 0.22, 99);
      const r = rng(5);
      for (let i = 0; i < 26; i++) {
        const x = r() * w, y = r() * h, rx = 20 + r() * 60, ry = 8 + r() * 26;
        const gr = g.createRadialGradient(x, y, 0, x, y, rx);
        gr.addColorStop(0, 'rgba(8,9,12,0.75)'); gr.addColorStop(1, 'rgba(8,9,12,0)');
        g.fillStyle = gr; g.save(); g.translate(x, y); g.scale(1, ry / rx); g.translate(-x, -y); g.fillRect(x - rx, y - rx, rx * 2, rx * 2); g.restore();
      }
    }, { repeat: [7, 7] });
  }
  function envResources(id) {
    let res = envCache.get(id);
    if (res) { envCache.delete(id); envCache.set(id, res); return res; }       // refresh LRU order
    const e = ENVS[id];
    res = {};
    if (e.sky) {
      res.bg = canvasTex(2048, 1024, e.sky, { equirect: true });
      const hdr = hdrSky(e.sky, e.hdr || []);
      res.target = pmrem.fromEquirectangular(hdr);
      hdr.dispose();
    } else {
      res.bg = gradientBackground(e.stops);
      const s = e.make();
      res.target = pmrem.fromScene(s, 0.04);
      disposeScene(s);
    }
    if (e.fog) res.fog = new THREE.Fog(e.fog[0], e.fog[1], e.fog[2]);
    if (e.floor && e.floor.map === 'wet') res.floorMap = wetAsphalt();
    if (e.build) { res.group = new THREE.Group(); res.group.name = 'env:' + id; e.build(res.group); }
    envCache.set(id, res);
    trimEnvCache();
    return res;
  }
  function releaseEnv(id) {
    const res = envCache.get(id);
    if (!res) return;
    envCache.delete(id);
    res.target.dispose();
    res.bg.dispose();
    if (res.floorMap) res.floorMap.dispose();
    if (res.group) { res.group.removeFromParent(); disposeGroup(res.group); }
  }
  function trimEnvCache() {
    for (const id of [...envCache.keys()]) {
      if (envCache.size <= ENV_KEEP + ENV_PINNED.size) break;
      if (id !== state.env && !ENV_PINNED.has(id)) releaseEnv(id);
    }
  }
  function envTexture(id) { return envResources(id).target.texture; }   // used by the thumbnail studio

  // Floor: glossy disc fading out to the backdrop, a light pool and a contact-shadow blob.
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(26, 96).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({
      color: 0xffffff, roughness: 0.4, metalness: 0, transparent: true,
      alphaMap: radialTexture([[0, '#fff'], [0.18, '#f0f0f0'], [0.5, '#6a6a6a'], [1, '#000']], { srgb: false }),
      polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2
    })
  );
  floor.receiveShadow = true;
  floor.renderOrder = 0;
  // Beneath a reflective floor: an unlit underlay below the mirrored vehicle, so the reflection has
  // something to sit in instead of the backdrop showing through.
  const under = new THREE.Mesh(new THREE.CircleGeometry(300, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x000000 }));
  under.position.y = -7;
  under.visible = false;

  const pool = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({
      map: radialTexture([[0, 'rgba(255,255,255,1)'], [0.45, 'rgba(255,255,255,.35)'], [1, 'rgba(255,255,255,0)']]),
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.2
    })
  );
  pool.scale.setScalar(17);
  pool.position.y = 0.004;
  pool.renderOrder = 1;

  const blob = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({
      map: radialTexture([[0, 'rgba(255,255,255,1)'], [0.5, 'rgba(255,255,255,.6)'], [1, 'rgba(255,255,255,0)']]),
      color: 0x000000, transparent: true, opacity: 0.55, depthWrite: false
    })
  );
  blob.position.y = 0.008;
  blob.renderOrder = 2;
  scene.add(floor, under, pool, blob);

  const KEY_POS = new THREE.Vector3(5, 9, 6), RIM_POS = new THREE.Vector3(-6, 4, -7);
  let reflectOn = store.get('reflect', true) !== false;
  state.lightRot = +store.get('lightRot', 0) || 0;

  // Applies an environment to the live scene. `persist: false` is used for preview renders.
  function applyEnv(id, { persist = true } = {}) {
    if (!GL_OK) return;
    if (!ENVS[id]) id = 'studio';
    const e = ENVS[id];
    const prev = state.env;
    state.env = id;
    const res = envResources(id);
    if (persist) store.set('env', id);
    envRoot.clear();
    if (res.group) envRoot.add(res.group);
    scene.environment = res.target.texture;
    scene.environmentIntensity = e.env;
    scene.background = res.bg;
    scene.fog = res.fog || null;
    const f = e.floor;
    if (f) {
      floor.material.color.setHex(f.color);
      floor.material.roughness = f.rough;
      floor.material.metalness = f.metal || 0;
      floor.material.envMapIntensity = f.envI != null ? f.envI : 1;
      floor.material.map = res.floorMap || null;
      floor.material.needsUpdate = true;
      under.material.color.setHex(f.under != null ? f.under : f.color);
    }
    pool.material.color.setHex(e.pool || 0xffffff);
    pool.material.opacity = e.poolOp || 0;
    keyLight.color.setHex(e.key[0]); keyLight.intensity = e.key[1];
    rimLight.color.setHex(e.rim[0]); rimLight.intensity = e.rim[1];
    if (e.keyPos) keyLight.position.fromArray(e.keyPos).normalize().multiplyScalar(14); else keyLight.position.copy(KEY_POS);
    rimLight.position.copy(e.rimPos ? new THREE.Vector3(...e.rimPos) : RIM_POS);
    renderer.toneMappingExposure = state.exposure * (e.exposure || 1);
    applyLightRotation();
    applyFloorVisibility();
    if (persist && prev !== id) trimEnvCache();
  }
  function setEnv(id) {
    applyEnv(id);
    const e = ENVS[state.env];
    document.body.classList.toggle('light-env', !!e.light);    // dark HUD text on bright backdrops
    document.body.classList.toggle('loc-env', e.group === 'Location');   // busy backdrops: a soft scrim behind the HUD
    document.querySelectorAll('.env').forEach(b => {
      const active = b.dataset.env === state.env;
      b.classList.toggle('active', active);
      b.setAttribute('aria-checked', String(active));
      b.tabIndex = active ? 0 : -1;
    });
    const nm = $('#env-name'); if (nm) nm.textContent = e.label;
    syncReflectUI();
    if (state.mode === 'viewer' && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      canvas.classList.remove('swap'); void canvas.offsetWidth; canvas.classList.add('swap');
    }
    invalidate();
  }
  function cycleEnv(dir) {
    const i = ENV_ORDER.indexOf(state.env);
    const id = ENV_ORDER[(i + dir + ENV_ORDER.length) % ENV_ORDER.length];
    setEnv(id);
    toast(ENVS[id].label);
    const b = document.querySelector(`.env[data-env="${id}"]`);
    if (b) b.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  function applyLightRotation() {
    const t = rad(state.lightRot);
    lightRig.rotation.y = t;
    envRoot.rotation.y = t;
    floor.rotation.y = t;
    scene.environmentRotation.set(0, t, 0);
    scene.backgroundRotation.set(0, t, 0);
    renderer.shadowMap.needsUpdate = true;
    invalidate();
  }
  function setLightRotation(deg) {
    state.lightRot = ((Math.round(deg) % 360) + 360) % 360;
    store.set('lightRot', state.lightRot);
    applyLightRotation();
    const out = $('#light-rot-out'); if (out) out.textContent = `${state.lightRot}°`;
    const inp = $('#light-rot'); if (inp && +inp.value !== state.lightRot) inp.value = state.lightRot;
  }

  // Mirrored copy of the vehicle under a semi-transparent floor: an exact, cheap planar reflection
  // (shares geometry and materials, so paint and wireframe changes show in it too). Animated
  // models are skipped (a static copy would not follow the animation).
  function reflectStrength() {
    const f = ENVS[state.env].floor;
    return f && f.reflect && reflectOn && state.floor ? f.reflect : 0;
  }
  function updateMirror() {
    if (mirror) { scene.remove(mirror); mirror = null; }
    const k = state.pivot && !state.mixer ? reflectStrength() : 0;
    floor.material.opacity = 1 - k;
    under.visible = k > 0 && floor.visible;
    if (k > 0) {
      mirror = new THREE.Group();
      mirror.name = 'reflection';
      const copy = state.pivot.clone(true);
      copy.traverse(o => { o.castShadow = false; o.receiveShadow = false; });
      mirror.add(copy);
      mirror.scale.y = -1;
      scene.add(mirror);
    }
    invalidate();
  }
  function syncReflectUI() {
    const chk = $('#chk-reflect');
    if (!chk) return;
    const f = ENVS[state.env].floor;
    const can = !!(f && f.reflect);
    chk.checked = reflectOn;
    chk.disabled = !can;
    chk.closest('.row').classList.toggle('disabled', !can);
    const d = $('#reflect-desc');
    if (d) d.textContent = !can ? 'Not available in this environment' : state.mixer ? 'Not shown for animated models' : 'Mirror-like reflection on the floor';
  }
  function setReflect(on) { reflectOn = on; store.set('reflect', on); updateMirror(); syncReflectUI(); }

  function applyFloorVisibility() {
    const on = state.floor;
    const e = ENVS[state.env];
    floor.visible = on && !!e.floor;
    blob.visible = on;
    pool.visible = on && !!e.floor && (e.poolOp || 0) > 0;
    keyLight.castShadow = on;
    renderer.shadowMap.needsUpdate = true;
    updateMirror();
    invalidate();
  }

  function setExposure(v) {
    state.exposure = v;
    renderer.toneMappingExposure = v * (ENVS[state.env] && ENVS[state.env].exposure || 1);
    $('#exposure').value = v;
    $('#exposure-out').textContent = v.toFixed(1);
    store.set('exposure', v);
    invalidate();
  }

  /* --- environment previews (filmstrip) ---------------------------------------
   * Each preview is a small render of the actual environment with the current vehicle, made once
   * per session in idle time, one environment at a time; environments that are not in use are
   * released again right after. */
  const envPreviews = {};
  const previewCam = new THREE.PerspectiveCamera(30, 16 / 10, 0.05, 400);
  function renderEnvPreview(id, W = 192, H = 120) {
    const keepEnv = state.env, keepSize = renderer.getSize(new THREE.Vector2()), keepPR = renderer.getPixelRatio();
    const wasCached = envCache.has(id);
    try {
      applyEnv(id, { persist: false });
      const s = state.size, d = Math.max(4, 0.5 * Math.hypot(s.x, s.y, s.z) / Math.sin(rad(previewCam.fov) / 2) * 1.08);
      const az = rad(38) + rad(state.lightRot), el = rad(10);
      previewCam.position.set(Math.sin(az) * Math.cos(el) * d, s.y * 0.45 + Math.sin(el) * d, Math.cos(az) * Math.cos(el) * d);
      previewCam.lookAt(0, s.y * 0.42, 0);
      previewCam.aspect = W / H; previewCam.updateProjectionMatrix();
      renderer.setPixelRatio(1);
      renderer.setSize(W * 2, H * 2, false);
      renderer.shadowMap.needsUpdate = true;
      renderer.render(scene, previewCam);
      const c = document.createElement('canvas');
      c.width = W; c.height = H;
      const g = c.getContext('2d');
      g.imageSmoothingQuality = 'high';
      g.drawImage(canvas, 0, 0, W * 2, H * 2, 0, 0, W, H);
      return c.toDataURL('image/jpeg', 0.84);
    } finally {
      applyEnv(keepEnv, { persist: false });
      if (!wasCached && id !== keepEnv && !ENV_PINNED.has(id)) releaseEnv(id);
      renderer.setPixelRatio(keepPR);
      renderer.setSize(keepSize.x, keepSize.y, false);
      renderer.shadowMap.needsUpdate = true;
      renderer.render(scene, camera);
      invalidate();
    }
  }
  let previewJob = null;
  function schedulePreviews() {
    if (previewJob || REGEN || !state.pivot || state.mode !== 'viewer') return;
    const todo = ENV_ORDER.filter(id => !envPreviews[id]);
    if (!todo.length) return;
    const idle = window.requestIdleCallback || (fn => setTimeout(fn, 120));
    const next = () => {
      previewJob = null;
      const panelOpen = !$('#panel').classList.contains('closed');
      if (!todo.length || !state.pivot || state.mode !== 'viewer' || !panelOpen || tween) { if (todo.length) setTimeout(schedulePreviews, 1500); return; }
      const id = todo.shift();
      try {
        envPreviews[id] = renderEnvPreview(id);
        const img = document.querySelector(`.env[data-env="${id}"] .env-img`);
        if (img) { img.style.backgroundImage = `url("${envPreviews[id]}")`; img.classList.add('ready'); }
      } catch (err) { console.warn('[autosphere] environment preview failed:', id, err); }
      previewJob = idle(next, { timeout: 1200 });
    };
    previewJob = idle(next, { timeout: 1200 });
  }

  /* ---------------------------------------------------------
   * 4. Loading models
   * ------------------------------------------------------- */
  // three.js dropped KHR_materials_pbrSpecularGlossiness, but one model (the hovercar) *requires* it.
  // Convert it to a standard metal/rough material: diffuse -> base colour, glossiness -> roughness.
  class SpecGlossPlugin {
    constructor(parser) { this.parser = parser; this.name = 'KHR_materials_pbrSpecularGlossiness'; }
    ext(i) { const d = this.parser.json.materials[i]; return d && d.extensions && d.extensions[this.name]; }
    getMaterialType(i) { return this.ext(i) ? THREE.MeshStandardMaterial : null; }
    extendMaterialParams(i, params) {
      const e = this.ext(i);
      if (!e) return Promise.resolve();
      const df = e.diffuseFactor || [1, 1, 1, 1];
      params.color = new THREE.Color().setRGB(df[0], df[1], df[2], THREE.LinearSRGBColorSpace);
      params.opacity = df[3];
      params.roughness = clamp(1 - (e.glossinessFactor ?? 1), 0.2, 1);
      params.metalness = 0;
      return e.diffuseTexture ? this.parser.assignTexture(params, 'map', e.diffuseTexture, THREE.SRGBColorSpace) : Promise.resolve();
    }
  }

  const gltfLoader = new THREE.GLTFLoader();
  gltfLoader.register(parser => new SpecGlossPlugin(parser));
  let loadToken = 0;
  let abortCtl = null;

  const mb = n => (n / 1048576).toFixed(n > 1e7 ? 0 : 1);

  async function readGLB(entry, onProgress, signal) {
    if (state.localFiles) {
      const f = state.localFiles.get(entry.file.toLowerCase());
      if (!f) throw new Error('Not found in the linked folder.');
      onProgress(null, 'Reading file…');
      return f.arrayBuffer();
    }
    if (IS_FILE) throw new Error('Link the folder that contains the .glb files first.');

    const res = await fetch(encodeURI(entry.file).replace(/#/g, '%23'), { signal });
    if (!res.ok) throw new Error(`Server returned ${res.status} for ${entry.file}. Is this page served from the folder with the models?`);
    const total = +res.headers.get('Content-Length') || 0;
    if (!res.body || !res.body.getReader) return res.arrayBuffer();
    const reader = res.body.getReader();
    // Some models are >150 MB: when the size is known, fill one buffer instead of collecting
    // chunks and copying (which would briefly need twice the memory).
    const out = total ? new Uint8Array(total) : null;
    let filled = 0, got = 0;
    const chunks = [];
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      // Once a chunk doesn't fit (wrong Content-Length, e.g. a compressing proxy) everything after it is kept aside to preserve order.
      if (out && !chunks.length && filled + value.length <= out.length) { out.set(value, filled); filled += value.length; }
      else chunks.push(value);
      got += value.length;
      onProgress(total ? got / total : null, total ? `${mb(got)} / ${mb(total)} MB` : `${mb(got)} MB`);
    }
    if (out && !chunks.length && filled === out.length) return out.buffer;
    const all = new Uint8Array(got);
    let o = 0;
    if (out) { all.set(out.subarray(0, filled), 0); o = filled; }
    for (const c of chunks) { all.set(c, o); o += c.length; }
    return all.buffer;
  }

  const loaderEl = $('#loader');
  const loaderBar = $('#loader-bar');
  // The loader card shows the vehicle's own picture while its 3D model streams in.
  function setLoaderImage(entry) {
    const img = $('#loader-img'), url = state.thumbs[entry.file];
    img.hidden = !url;
    if (url && img.dataset.file !== entry.file) { img.src = url; img.dataset.file = entry.file; }
  }
  function showLoader(entry, frac, sub) {
    loaderEl.hidden = false;
    loaderEl.classList.remove('error');
    setLoaderImage(entry);
    $('#loader-actions').hidden = true;
    $('#loader-title').textContent = `${entry.make} ${entry.name}`;
    $('#loader-sub').textContent = sub || 'Loading…';
    const bar = loaderBar.parentElement;
    bar.classList.toggle('indet', frac == null);
    if (frac != null) loaderBar.style.width = (clamp(frac, 0, 1) * 100).toFixed(1) + '%';
  }
  function hideLoader() { loaderEl.hidden = true; }
  function showError(entry, err) {
    loaderEl.hidden = false;
    loaderEl.classList.add('error');
    setLoaderImage(entry);
    $('#loader-title').textContent = `Couldn't load ${entry.make} ${entry.name}`;
    $('#loader-sub').textContent = err.message || String(err);
    $('#loader-actions').hidden = false;
    console.error('[autosphere]', entry.file, err);
  }

  async function loadVehicle(entry) {
    const token = ++loadToken;
    if (abortCtl) abortCtl.abort();
    abortCtl = new AbortController();
    const t0 = performance.now();

    setCurrent(entry);
    if (IS_FILE && !state.localFiles) {            // opened from disk: ask for the folder instead of failing
      hideLoader();
      pickerEl.hidden = false;
      return false;
    }
    showLoader(entry, 0, 'Starting…');
    try {
      const buf = await readGLB(entry, (f, s) => { if (token === loadToken) showLoader(entry, f, s); }, abortCtl.signal);
      if (token !== loadToken) return false;
      showLoader(entry, null, 'Preparing model…');
      await nextFrame();
      const gltf = await gltfLoader.parseAsync(buf, '');
      if (token !== loadToken) { disposeObject(gltf.scene); return false; }
      installModel(entry, gltf.scene, buf.byteLength, performance.now() - t0, gltf.animations);
      hideLoader();
      return true;
    } catch (err) {
      if (token !== loadToken || err.name === 'AbortError') return false;
      showError(entry, err);
      return false;
    }
  }

  /* ---------------------------------------------------------
   * 5. Model pipeline
   * ------------------------------------------------------- */
  function disposeObject(root) {
    root.traverse(o => {
      // The per-model shadow depth material (see installModel) must go too, or its
      // `map` uniform keeps pointing at a disposed texture and the next shadow pass re-uploads it.
      if (o.userData && o.userData.depthMat) o.userData.depthMat.dispose();
      if (o.geometry) o.geometry.dispose();
      if (o.isSkinnedMesh && o.skeleton) o.skeleton.dispose();
      const mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
      for (const m of mats) {
        for (const v of Object.values(m)) {
          if (v && v.isTexture) {
            v.dispose();
            if (v.image && typeof v.image.close === 'function') v.image.close();   // free ImageBitmaps
          }
        }
        m.dispose();
      }
    });
  }

  // Body-paint detection: "Paint"/"Carpaint" (and the odd "Paaint" typo), or Forza's *_PRIMARY / *Exterior_mm_ext1 body slots.
  const PAINT_INCLUDE = /pa+int|_PRIMARY|Exterior_mm_ext\d/i;
  // "rim" must be a standalone word - otherwise it matches inside "PRIMARY".
  const PAINT_EXCLUDE = /callip|calip|wheel|(^|[^a-z])rims?([^a-z]|$)|trim|plastic|black|brake|badge|mirror|normal|interior|glass|underbody/i;

  // Fallback for models whose paint material isn't called "paint": the biggest opaque, clear-coated
  // surface that isn't obviously trim/glass/tyre/interior is, in practice, the body.
  const BODY_SKIP = /glass|window|windscreen|light|lamp|lens|tire|tyre|rubber|carbon|chrome|interior|seat|leather|dash|engine|exhaust|logo|badge|grill|mesh|brake|disc|rotor|plate|underbody|chassis|caliper|calliper|wheel|rim|trim|plastic|black|steering|fabric|cloth|gauge|screen|decal|wing|splitter|diffuser/i;
  function guessBodyPaint(trisByMat, totalTris) {
    let best = null;
    for (const [m, n] of trisByMat) {
      if (m.transparent || (m.transmission || 0) > 0.01 || m.wireframe) continue;
      if (!(m.clearcoat > 0) || BODY_SKIP.test(m.name || '')) continue;
      if (!m.color || m.color.r + m.color.g + m.color.b < 0.02) continue;      // pure-black parts are never "the paint"
      if (!best || n > best.n) best = { m, n };
    }
    return best && best.n >= totalTris * 0.06 ? [best.m] : [];
  }

  // Flat (< 0.4% of the model's largest dimension), transparent, at floor level and covering at least
  // half of the footprint. Wings, splitters and underbody panels fail at least one of these tests.
  function stripGroundSheets(root) {
    root.updateMatrixWorld(true);
    const meshes = [];
    root.traverse(o => { if (o.isMesh) meshes.push([o, new THREE.Box3().setFromObject(o)]); });
    if (meshes.length < 3) return [];
    const all = new THREE.Box3();
    meshes.forEach(([, b]) => all.union(b));
    const S = all.getSize(new THREE.Vector3());
    const maxDim = Math.max(S.x, S.y, S.z);
    const names = [];
    for (const [o, b] of meshes) {
      const sz = b.getSize(new THREE.Vector3());
      const transparent = [].concat(o.material).some(m => m.transparent);
      if (transparent && sz.y < maxDim * 0.004 && b.min.y - all.min.y < S.y * 0.05 && sz.x * sz.z >= S.x * S.z * 0.5) {
        names.push(o.name || '(unnamed)');
        o.removeFromParent();
        disposeObject(o);
      } else if (sz.x + sz.y + sz.z < maxDim * 0.0015) {
        o.userData.degenerate = true;     // collapsed to a point at the first pose (e.g. animated trails): ignore for sizing, keep for playback
      }
    }
    return names;
  }

  // Precise bounds of a model, skipping meshes flagged as degenerate.
  function modelBounds(root) {
    const box = new THREE.Box3();
    root.traverse(o => { if (o.isMesh && !o.userData.degenerate) box.union(new THREE.Box3().setFromObject(o, true)); });
    return box;
  }

  function stopAnimation() {
    if (state.mixer) { state.mixer.stopAllAction(); state.mixer.uncacheRoot(state.mixer.getRoot()); state.mixer = null; }
    renderer.shadowMap.autoUpdate = false;
  }

  function installModel(entry, root, bytes, ms, clips = []) {
    // --- remove the previous vehicle -----------------------------------
    stopAnimation();
    if (mirror) { scene.remove(mirror); mirror = null; }          // shares the old model's geometry
    if (state.pivot) { scene.remove(state.pivot); disposeObject(state.pivot); state.pivot = null; }

    // --- clean up the imported scene -----------------------------------
    const strip = [];
    const materials = new Set();
    const trisByMat = new Map();
    let tris = 0, meshes = 0;
    // three.js shares ONE depth material across every shadow caster, and it keeps a stale texture
    // reference between models. Own a per-model one so it can be disposed with the model.
    const depthMat = new THREE.MeshDepthMaterial();
    root.userData.depthMat = depthMat;
    root.traverse(o => {
      if (o.isLight || o.isCamera) { strip.push(o); return; }
      if (!o.isMesh) return;
      meshes++;
      const g = o.geometry;
      const meshTris = (g.index ? g.index.count : g.attributes.position.count) / 3;
      tris += meshTris;
      if (o.isSkinnedMesh) o.frustumCulled = false;       // bind-pose bounds can wrongly cull posed meshes
      const list = Array.isArray(o.material) ? o.material : [o.material];
      let glassy = false;
      for (const m of list) {
        materials.add(m);
        trisByMat.set(m, (trisByMat.get(m) || 0) + meshTris / list.length);
        if ((m.transmission || 0) > 0.01 || m.transparent) glassy = true;
        for (const v of Object.values(m)) if (v && v.isTexture) v.anisotropy = MAX_ANISO;
      }
      o.castShadow = !glassy;                              // glass shouldn't throw a black shadow
      if (!glassy) o.customDepthMaterial = depthMat;
    });
    strip.forEach(o => o.removeFromParent());

    // Animated models (e.g. the hovercar) loop every clip. Pose them at t=0 *before* measuring,
    // otherwise the bounds come from the bind pose and the model ends up off-centre.
    if (clips.length) {
      state.mixer = new THREE.AnimationMixer(root);
      clips.forEach(c => state.mixer.clipAction(c).play());
      state.mixer.update(0);
      renderer.shadowMap.autoUpdate = true;                       // shadows must follow the moving parts
    }

    // Some models ship a "fake ground": a paper-thin, transparent sheet at floor level (underglow, baked
    // shadow). It inflates the bounds and fights the real floor, so drop it. (Runs on the posed model.)
    const stripped = stripGroundSheets(root);

    // --- fit: orient length onto Z, normalise scale, sit on the floor ---
    root.updateMatrixWorld(true);
    const raw = modelBounds(root);                                      // precise: honours skinning
    const rawSize = raw.getSize(new THREE.Vector3());
    if (!isFinite(rawSize.x + rawSize.y + rawSize.z) || rawSize.lengthSq() === 0) throw new Error('Model has no visible geometry.');

    const yaw = (rawSize.x > rawSize.z ? Math.PI / 2 : 0) + rad(entry.rot || 0);
    root.rotation.y = yaw;
    root.updateMatrixWorld(true);
    const rotated = raw.clone().applyMatrix4(root.matrixWorld);         // exact for 90° multiples
    const rsize = rotated.getSize(new THREE.Vector3());
    const targetLen = entry.len || CLASS_BY_ID[entry.cls].length;
    const s = targetLen / Math.max(rsize.z, 1e-6);
    const c = rotated.getCenter(new THREE.Vector3());
    root.scale.setScalar(s);
    root.position.set(-c.x * s, -rotated.min.y * s, -c.z * s);

    const pivot = new THREE.Group();
    pivot.add(root);
    state.pivot = pivot;
    state.size.copy(rsize).multiplyScalar(s);
    state.flipped = !!entry.flip;
    pivot.rotation.y = state.flipped ? Math.PI : 0;
    scene.add(pivot);
    updateMirror();
    syncReflectUI();

    // --- ground blob + shadow frustum ------------------------------------
    blob.scale.set(state.size.x * 1.25 + 0.4, 1, state.size.z * 1.12 + 0.4);
    const half = Math.max(6, state.size.z * 0.75 + 1.5);
    Object.assign(keyLight.shadow.camera, { left: -half, right: half, top: half, bottom: -half });
    keyLight.shadow.camera.updateProjectionMatrix();
    renderer.shadowMap.needsUpdate = true;

    // --- per-model UI state -------------------------------------------------
    state.wire = false;
    syncWire();
    // Paint target: manifest override > material named "paint" > biggest clear-coated surface.
    let paintMats;
    if (entry.paint) { const wanted = new Set(entry.paint); paintMats = [...materials].filter(m => wanted.has(m.name)); }
    else {
      paintMats = [...materials].filter(m => PAINT_INCLUDE.test(m.name || '') && !PAINT_EXCLUDE.test(m.name || ''));
      if (!paintMats.length) paintMats = guessBodyPaint(trisByMat, tris);
    }
    state.paint = paintMats.map(mat => ({ mat, color: mat.color.clone(), map: mat.map }));
    state.paintHex = null;
    refreshPaintUI();


    const textures = new Set();
    materials.forEach(m => Object.values(m).forEach(v => { if (v && v.isTexture) textures.add(v); }));
    state.stats = { tris: Math.round(tris), meshes, materials: materials.size, textures: textures.size, bytes, animations: clips.length };
    state.last = { file: entry.file, rawSize: rawSize.toArray(), size: state.size.toArray(), scale: s, ms: Math.round(ms), ...state.stats, hidden: stripped, paintMats: state.paint.map(p => p.mat.name) };
    renderInfo();
    $('#btn-flip').disabled = false;

    // --- camera ------------------------------------------------------------------
    updateLimits();
    setView('three', false);
    if (!REGEN && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      camera.position.sub(controls.target).multiplyScalar(1.14).add(controls.target);   // start a little further out…
      controls.update();
      setView('three');                                                                  // …and ease in
      tween.ms = 750;
    }
    renderer.render(scene, camera);
    if (!state.thumbs[entry.file] && !REGEN) captureThumb(entry);
    invalidate();

    pushRecent(entry.file);
    canvas.classList.remove('swap'); void canvas.offsetWidth; canvas.classList.add('swap');   // soft fade-in for every model change
    setTimeout(schedulePreviews, 900);
  }

  /* --- thumbnails --------------------------------------------------------------
   * Every vehicle is photographed the same way: a fixed 3/4 camera, a transparent background
   * (only the soft contact shadow is kept) and framing computed from the *projected mesh
   * vertices*, so long cars, tall trucks and narrow motorcycles all get balanced margins:
   *   8% left/right, 12% top, 14% bottom (a little extra for the contact shadow).
   * The crop is never clamped to the canvas: it is applied with setViewOffset on an
   * off-screen sized render, so a vehicle can't end up pushed against one edge.
   * ------------------------------------------------------------------------------ */
  const THUMB_W = 640, THUMB_H = 400, THUMB_SS = 2;        // output size, supersampling factor
  const PAD_X = 0.08, PAD_TOP = 0.12, PAD_BOTTOM = 0.14;
  const thumbCam = new THREE.PerspectiveCamera(26, THUMB_W / THUMB_H, 0.05, 400);
  const _v = new THREE.Vector3();

  // World-space sample of the model's vertices (strided for multi-million-vertex models).
  function samplePoints(root, max = 250000) {
    root.updateMatrixWorld(true);
    let total = 0;
    root.traverse(o => { if (o.isMesh && !o.userData.degenerate && o.geometry.attributes.position) total += o.geometry.attributes.position.count; });
    const stride = Math.max(1, Math.ceil(total / max));
    const out = [];
    root.traverse(o => {
      if (!o.isMesh || o.userData.degenerate || !o.geometry.attributes.position) return;
      if (o.isSkinnedMesh) {                       // posed vertices: use the precise (skinned) box corners
        const b = new THREE.Box3().setFromObject(o, true);
        for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) out.push(x, y, z);
        return;
      }
      const pos = o.geometry.attributes.position;
      for (let i = 0; i < pos.count; i += stride) { _v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld); out.push(_v.x, _v.y, _v.z); }
    });
    return out;
  }

  // Projected 2-D bounds (pixels of a W x H frame, y pointing down) of the sampled points.
  function projectedBounds(pts, cam, W, H) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (let i = 0; i < pts.length; i += 3) {
      _v.set(pts[i], pts[i + 1], pts[i + 2]).project(cam);
      const px = (_v.x * 0.5 + 0.5) * W, py = (1 - (_v.y * 0.5 + 0.5)) * H;
      if (px < x0) x0 = px; if (px > x1) x1 = px;
      if (py < y0) y0 = py; if (py > y1) y1 = py;
    }
    return { x0, y0, x1, y1 };
  }

  // Places thumbCam at the standard 3/4 angle (no crop yet). Returns the camera.
  function placeThumbCamera(W, H) {
    const s = state.size;
    const tgt = new THREE.Vector3(0, s.y * 0.42, 0);
    const r = 0.5 * Math.hypot(s.x, s.y, s.z);
    const dist = r / Math.sin(rad(thumbCam.fov) / 2) * 1.05;
    const az = rad(38), el = rad(12);
    thumbCam.clearViewOffset();
    thumbCam.aspect = W / H;
    thumbCam.position.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(dist).add(tgt);
    thumbCam.near = Math.max(0.05, dist - r * 2.5);
    thumbCam.far = dist + r * 4;
    thumbCam.lookAt(tgt);
    thumbCam.updateProjectionMatrix();
    thumbCam.updateMatrixWorld(true);
    return thumbCam;
  }

  // Crops thumbCam (setViewOffset) so that bounds b (pixels of the uncropped W x H frame) sit in the
  // padded inner box. Returns the crop so rendered pixels can be mapped back to the uncropped frame.
  function cropThumbCamera(b, W, H) {
    const bw = Math.max(1, b.x1 - b.x0), bh = Math.max(1, b.y1 - b.y0);
    const innerW = W * (1 - 2 * PAD_X), innerH = H * (1 - PAD_TOP - PAD_BOTTOM);
    const scale = Math.min(innerW / bw, innerH / bh);        // output px per uncropped px
    const cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2;
    const crop = {
      x: cx - (W / 2) / scale,                               // centred horizontally...
      y: cy - (H * PAD_TOP + innerH / 2) / scale,            // ...and inside the padded box vertically
      scale
    };
    thumbCam.setViewOffset(W, H, crop.x, crop.y, W / scale, H / scale);
    thumbCam.updateProjectionMatrix();
    return crop;
  }

  // Bounding box of the pixels that are actually drawn (alpha above a threshold), in output pixels.
  function alphaBounds(ctx, W, H, threshold = 40) {
    const d = ctx.getImageData(0, 0, W, H).data;
    let x0 = W, y0 = H, x1 = -1, y1 = -1;
    for (let y = 0; y < H; y++) {
      for (let x = 0, i = y * W * 4 + 3; x < W; x++, i += 4) {
        if (d[i] > threshold) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; y1 = y; }
      }
    }
    return x1 < 0 ? null : { x0, y0, x1: x1 + 1, y1: y1 + 1 };
  }

  // Neutral, theme-independent lighting for cut-outs (they sit on both light and dark card stages).
  const THUMB_LIGHT = { env: 'showroom', envIntensity: 1.1, key: [0xfff5e8, 2.3], rim: [0xc8d4e3, 1.1], exposure: 1.0 };

  function renderThumb(W = THUMB_W, H = THUMB_H) {
    if (!state.pivot) return null;
    const hide = [floor, under, pool, envRoot, mirror].filter(Boolean);
    const keepVis = hide.map(o => o.visible);
    const keep = {
      bg: scene.background, env: scene.environment, envI: scene.environmentIntensity, fog: scene.fog,
      key: [keyLight.color.getHex(), keyLight.intensity], rim: [rimLight.color.getHex(), rimLight.intensity],
      exp: renderer.toneMappingExposure, pr: renderer.getPixelRatio(), size: renderer.getSize(new THREE.Vector2()),
      blob: blob.visible, blobOp: blob.material.opacity, rig: lightRig.rotation.y,
      keyPos: keyLight.position.clone(), rimPos: rimLight.position.clone(), envRot: scene.environmentRotation.y
    };
    try {
      hide.forEach(o => { o.visible = false; });
      blob.visible = true;
      blob.material.opacity = 0.55;
      scene.background = null;
      scene.fog = null;
      scene.environment = envTexture(THUMB_LIGHT.env);
      scene.environmentIntensity = THUMB_LIGHT.envIntensity;
      keyLight.color.setHex(THUMB_LIGHT.key[0]); keyLight.intensity = THUMB_LIGHT.key[1];
      rimLight.color.setHex(THUMB_LIGHT.rim[0]); rimLight.intensity = THUMB_LIGHT.rim[1];
      lightRig.rotation.y = 0;
      keyLight.position.copy(KEY_POS); rimLight.position.copy(RIM_POS);
      scene.environmentRotation.set(0, 0, 0);
      renderer.toneMappingExposure = THUMB_LIGHT.exposure;
      renderer.setPixelRatio(1);
      renderer.setSize(W * THUMB_SS, H * THUMB_SS, false);
      const out = document.createElement('canvas');
      out.width = W; out.height = H;
      const g = out.getContext('2d', { willReadFrequently: true });
      g.imageSmoothingEnabled = true;
      g.imageSmoothingQuality = 'high';
      const grab = () => { g.clearRect(0, 0, W, H); g.drawImage(canvas, 0, 0, W * THUMB_SS, H * THUMB_SS, 0, 0, W, H); };

      // Pass 1: frame on the projected vertices (always contains everything that can be drawn).
      const cam = placeThumbCamera(W, H);
      const vb = projectedBounds(samplePoints(state.pivot), cam, W, H);
      let crop = cropThumbCamera(vb, W, H);
      // Pass 2: re-frame on the pixels actually drawn (ignores back-facing or fully transparent parts
      // that would otherwise leave a lopsided gap), measured without the contact shadow.
      blob.visible = false;
      renderer.render(scene, cam);
      grab();
      const ab = alphaBounds(g, W, H);
      if (ab) {
        const back = p => ({ x: crop.x + p.x / crop.scale, y: crop.y + p.y / crop.scale });
        const a = back({ x: ab.x0, y: ab.y0 }), b = back({ x: ab.x1, y: ab.y1 });
        crop = cropThumbCamera({ x0: a.x, y0: a.y, x1: b.x, y1: b.y }, W, H);
      }
      blob.visible = true;
      renderer.render(scene, cam);
      grab();
      let url = out.toDataURL('image/webp', 0.86);
      if (!url.startsWith('data:image/webp')) url = out.toDataURL('image/png');   // browsers without a WebP encoder
      return url;
    } finally {
      hide.forEach((o, i) => { o.visible = keepVis[i]; });
      blob.visible = keep.blob; blob.material.opacity = keep.blobOp;
      scene.background = keep.bg; scene.environment = keep.env; scene.environmentIntensity = keep.envI; scene.fog = keep.fog;
      keyLight.color.setHex(keep.key[0]); keyLight.intensity = keep.key[1];
      rimLight.color.setHex(keep.rim[0]); rimLight.intensity = keep.rim[1];
      lightRig.rotation.y = keep.rig;
      keyLight.position.copy(keep.keyPos); rimLight.position.copy(keep.rimPos);
      scene.environmentRotation.set(0, keep.envRot, 0);
      renderer.toneMappingExposure = keep.exp;
      renderer.setPixelRatio(keep.pr);
      renderer.setSize(keep.size.x, keep.size.y, false);
      renderer.render(scene, camera);            // never leave the visible canvas blank for a frame
      invalidate();
    }
  }

  function captureThumb(entry) {
    try {
      const url = renderThumb();
      if (!url) return null;
      state.thumbs[entry.file] = url;
      runtimeThumbs[entry.file] = url;
      if (!REGEN) store.set('thumbs2', runtimeThumbs);   // only runtime-captured ones; built-ins ship in thumbs/
      setThumb(entry.file, url);
      return url;
    } catch (err) { console.warn('[autosphere] thumbnail skipped', err); return null; }
  }

  // File-safe name for a vehicle's thumbnail ("2024_ford_f-150_raptor_r (1).glb" -> "2024_ford_f-150_raptor_r_1").
  const thumbStem = file => file.replace(/\.glb$/i, '').toLowerCase().replace(/[^a-z0-9._-]+/g, '_').replace(/[._]+$/, '');

  /* --- thumbnail studio: index.html?regen --------------------------------------
   * Loads every vehicle in turn, photographs it with renderThumb() and writes
   * thumbs/<stem>.webp plus the js/thumbs.js manifest straight into the project folder
   * (File System Access API), or downloads a self-contained thumbs.js as a fallback.
   * ------------------------------------------------------------------------------ */
  function thumbsManifest(map) {
    const lines = Object.keys(map).sort().map(f => `  ${JSON.stringify(f)}: ${JSON.stringify(map[f])}`);
    return '/* Generated by the AUTOSPHERE thumbnail studio (open index.html?regen).\n' +
      '   Maps each vehicle file to its transparent WebP cut-out in thumbs/ (640x400, balanced padding).\n' +
      '   The app captures a thumbnail at runtime for any vehicle missing here, so entries are optional. */\n' +
      'window.THUMBS = {\n' + lines.join(',\n') + '\n};\n';
  }
  async function regenOne(entry) {
    const ok = await loadVehicle(entry);
    if (!ok) return null;
    await nextFrame();
    return { file: entry.file, stem: thumbStem(entry.file), url: renderThumb() };
  }
  async function runRegen({ toFolder }) {
    const bar = $('#regen-bar'), log = $('#regen-log'), status = $('#regen-status');
    let root = null, thumbsDir = null;
    if (toFolder) {
      root = await window.showDirectoryPicker({ mode: 'readwrite' });
      thumbsDir = await root.getDirectoryHandle('thumbs', { create: true });
    }
    const map = {}, failed = [];
    const list = VEHICLES.filter(isAvailable);
    for (let i = 0; i < list.length; i++) {
      const v = list[i];
      status.textContent = `${i + 1} / ${list.length} · ${v.make} ${v.name}`;
      bar.style.width = (i / list.length * 100).toFixed(1) + '%';
      try {
        const r = await regenOne(v);
        if (!r || !r.url) { failed.push(v.file); continue; }
        if (thumbsDir) {
          const ext = r.url.startsWith('data:image/webp') ? 'webp' : 'png';
          const blob = await (await fetch(r.url)).blob();
          const w = await (await thumbsDir.getFileHandle(`${r.stem}.${ext}`, { create: true })).createWritable();
          await w.write(blob); await w.close();
          map[v.file] = `thumbs/${r.stem}.${ext}`;
        } else map[v.file] = r.url;
      } catch (err) { failed.push(v.file); console.warn('[autosphere] regen failed', v.file, err); }
    }
    bar.style.width = '100%';
    const text = thumbsManifest(map);
    if (root) {
      const js = await root.getDirectoryHandle('js', { create: true });
      const w = await (await js.getFileHandle('thumbs.js', { create: true })).createWritable();
      await w.write(text); await w.close();
    } else {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([text], { type: 'text/javascript' }));
      a.download = 'thumbs.js';
      document.body.appendChild(a); a.click(); a.remove();
    }
    status.textContent = `Done: ${Object.keys(map).length} thumbnails written${failed.length ? `, ${failed.length} failed` : ''}.`;
    log.textContent = failed.join('\n');
  }
  function initRegen() {
    const el = $('#regen');
    el.hidden = false;
    const canWrite = typeof window.showDirectoryPicker === 'function';
    $('#regen-folder').disabled = !canWrite;
    if (!canWrite) $('#regen-folder').title = 'Needs a Chromium browser on http://localhost';
    const start = toFolder => {
      $('#regen-folder').disabled = $('#regen-download').disabled = true;
      runRegen({ toFolder }).catch(err => { $('#regen-status').textContent = 'Stopped: ' + (err.message || err); })
        .finally(() => { $('#regen-folder').disabled = !canWrite; $('#regen-download').disabled = false; });
    };
    $('#regen-folder').addEventListener('click', () => start(true));
    $('#regen-download').addEventListener('click', () => start(false));
  }

  /* ---------------------------------------------------------
   * Vehicle specifications (js/specs.js)
   *   Published figures are shown as published. A value in another unit is a conversion and is
   *   marked with "≈" and a tooltip. Missing figures read "Not officially published".
   * ------------------------------------------------------- */
  const SPECS = window.VEHICLE_SPECS || {};
  const specOf = e => (e && SPECS[e.file]) || null;
  const NP = 'Not officially published';
  const NA = 'Not applicable';
  let units = store.get('units', 'metric') === 'imperial' ? 'imperial' : 'metric';

  const PS_KW = 0.73549875, HP_KW = 0.745699872, LBFT_NM = 1.3558179483, KM_MI = 1.609344, KG_LB = 2.2046226218;
  const BASIS = {
    'official':     ['Manufacturer figures', 'Figures as published by the manufacturer.'],
    'base-model':   ['Base-model figures', 'This model is modified or fictional; the figures are the factory figures of the car it is based on.'],
    'race':         ['Race specification', 'Race car: figures follow the series regulations or the team’s published data. Output may be set by Balance of Performance.'],
    'claimed':      ['Manufacturer claim', 'Figures announced by the manufacturer that have not been independently verified.'],
    'concept':      ['Concept', 'Concept or prototype: figures are the manufacturer’s targets or show-car data.'],
    'unidentified': ['Variant not identified', 'Several engines or generations are possible for this model, so only the facts common to all of them are listed.'],
    'fictional':    ['Design study', 'This is a design study, not a real vehicle, so it has no specifications.']
  };
  const isElectric = s => !!s && (s.powertrain === 'Electric' || s.powertrain === 'Fuel cell');
  const nf = (n, d = 0) => Number(n).toLocaleString('en-GB', { minimumFractionDigits: d, maximumFractionDigits: d });
  const qual = q => q ? q + ' ' : '';
  const decimals = n => (String(n).split('.')[1] || '').length;

  // Numeric accessors (also used for sorting). Missing data -> null, never zero.
  const specNum = {
    kw(s)     { if (!s) return null; if (s.power_kw != null) return s.power_kw; if (s.power_ps != null) return s.power_ps * PS_KW; if (s.power_hp != null) return s.power_hp * HP_KW; return null; },
    nm(s)     { if (!s) return null; if (s.torque_nm != null) return s.torque_nm; if (s.torque_lbft != null) return s.torque_lbft * LBFT_NM; return null; },
    top(s)    { return s && s.top_kmh != null ? s.top_kmh : null; },
    accel(s)  { return s && s.zero_100 != null ? s.zero_100 : null; },
    weight(s) { return s && s.weight_kg != null ? s.weight_kg : null; },
    cc(s)     { return s && s.displacement_cc != null ? s.displacement_cc : null; }
  };

  // A display value: { v: '730', u: 'PS', q: '<', conv: false, src: 'published figure if converted' }
  function powerVal(s) {
    if (!s) return null;
    const pub = { PS: s.power_ps, hp: s.power_hp, kW: s.power_kw };
    const pref = units === 'imperial' ? 'hp' : 'PS';
    if (pub[pref] != null) return { v: nf(pub[pref]), u: pref, q: s.power_q || '' };
    if (units === 'metric' && pub.kW != null) return { v: nf(pub.kW), u: 'kW', q: s.power_q || '' };
    const kw = specNum.kw(s);
    if (kw == null) return null;
    const from = ['PS', 'hp', 'kW'].find(k => pub[k] != null);
    return { v: nf(pref === 'PS' ? kw / PS_KW : kw / HP_KW), u: pref, q: s.power_q || '', conv: true, src: `${nf(pub[from])} ${from}` };
  }
  function torqueVal(s) {
    if (!s) return null;
    const q = s.torque_q || '';
    if (units === 'metric' && s.torque_nm != null) return { v: nf(s.torque_nm, decimals(s.torque_nm)), u: 'Nm', q };
    if (units === 'imperial' && s.torque_lbft != null) return { v: nf(s.torque_lbft), u: 'lb-ft', q };
    if (s.torque_nm != null) return { v: nf(s.torque_nm / LBFT_NM), u: 'lb-ft', q, conv: true, src: `${nf(s.torque_nm, decimals(s.torque_nm))} Nm` };
    if (s.torque_lbft != null) return { v: nf(s.torque_lbft * LBFT_NM), u: 'Nm', q, conv: true, src: `${nf(s.torque_lbft)} lb-ft` };
    return null;
  }
  // 0–100 km/h and 0–60 mph are different tests: never convert one into the other, only pick.
  function accelVal(s) {
    if (!s) return null;
    const a = { n: s.zero_100, label: '0–100 km/h', q: s.zero_100_q || '' };
    const b = { n: s.zero_60, label: '0–60 mph', q: '' };
    const pick = units === 'imperial' ? (b.n != null ? b : a) : (a.n != null ? a : b);
    return pick.n == null ? null : { v: nf(pick.n, Math.max(1, decimals(pick.n))), u: 's', q: pick.q, label: pick.label };
  }
  function topVal(s) {
    if (!s || s.top_kmh == null) return null;
    return units === 'imperial'
      ? { v: nf(s.top_kmh / KM_MI), u: 'mph', q: s.top_q || '', conv: true, src: `${nf(s.top_kmh)} km/h` }
      : { v: nf(s.top_kmh), u: 'km/h', q: s.top_q || '' };
  }
  const lenVal = mm => mm == null ? null : units === 'imperial' ? { v: nf(mm / 25.4, 1), u: 'in', conv: true, src: `${nf(mm)} mm` } : { v: nf(mm), u: 'mm' };
  const massVal = kg => kg == null ? null : units === 'imperial' ? { v: nf(kg * KG_LB), u: 'lb', conv: true, src: `${nf(kg)} kg` } : { v: nf(kg), u: 'kg' };
  const rangeVal = km => km == null ? null : units === 'imperial' ? { v: nf(km / KM_MI), u: 'mi', conv: true, src: `${nf(km)} km` } : { v: nf(km), u: 'km' };
  const valText = o => o ? `${o.conv ? '≈' : ''}${qual(o.q)}${o.v} ${o.u}` : null;

  // [label, text, value] pairs for cards (power · top speed) and the HUD strip (up to 4)
  function specBrief(s, max = 2) {
    if (!s || s.basis === 'fictional') return [];
    const out = [];
    const p = powerVal(s); if (p) out.push(['Power', valText(p), p]);
    if (max > 2) {
      const t = torqueVal(s); if (t) out.push(['Torque', valText(t), t]);
      const a = accelVal(s); if (a) out.push([a.label, valText(a), a]);
    }
    const v = topVal(s); if (v) out.push(['Top speed', valText(v), v]);
    return out.slice(0, max);
  }

  function mk(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function valNode(o, fallback = NP) {
    const span = mk('span', o ? 'sv' : 'sv none');
    if (!o) { span.textContent = fallback; return span; }
    if (o.conv) { span.classList.add('conv'); span.title = `Converted from the published ${o.src}`; }
    span.append(mk('b', null, `${o.conv ? '≈' : ''}${qual(o.q)}${o.v}`), mk('i', null, ' ' + o.u));
    return span;
  }
  function specRows(title, rows) {
    const sec = mk('section', 'spec-sec');
    sec.appendChild(mk('h4', null, title));
    const dl = mk('dl', 'spec-dl');
    for (const [k, v] of rows) {
      const dd = mk('dd');
      if (v instanceof Node) dd.appendChild(v);
      else if (v == null || v === '') { dd.textContent = NP; dd.className = 'none'; }
      else if (v === NA) { dd.textContent = NA; dd.className = 'none'; }
      else dd.textContent = v;
      dl.append(mk('dt', null, k), dd);
    }
    sec.appendChild(dl);
    return sec;
  }
  const wikiUrl = t => 'https://en.wikipedia.org/wiki/' + encodeURIComponent(t.replace(/ /g, '_'));

  function renderSpecSheet() {
    const host = $('#spec-sheet');
    if (!host) return;
    const e = state.entry, s = specOf(e);
    if (!e) { host.replaceChildren(); return; }
    const out = [];

    // Identity
    const id = mk('div', 'spec-id');
    id.append(mk('small', 'spec-make', e.make), mk('b', 'spec-name', e.name));
    const sub = [s && s.variant && s.variant !== e.name ? s.variant : null, e.year, CLASS_BY_ID[e.cls].label].filter(Boolean).join(' · ');
    if (sub) id.appendChild(mk('span', 'spec-sub', sub));
    if (s) {
      const tags = mk('div', 'spec-tags');
      if (s.basis && BASIS[s.basis]) { const b = mk('span', 'spec-badge b-' + s.basis, BASIS[s.basis][0]); b.title = BASIS[s.basis][1]; tags.appendChild(b); }
      if (s.status) tags.appendChild(mk('span', 'spec-status', s.status));
      id.appendChild(tags);
    }
    out.push(id);

    if (!s) {
      out.push(mk('p', 'spec-note', 'No specification record yet. Add one to js/specs.js under this model’s file name.'));
      host.replaceChildren(...out); return;
    }
    if (s.basis === 'fictional') {
      const perf0 = mk('div', 'spec-perf');
      perfFour(s).forEach(([k]) => { const t = mk('div', 'perf-tile is-missing'); t.append(mk('span', 'perf-label', k), valNode(null, NA)); perf0.appendChild(t); });
      out.push(perf0);
      out.push(mk('p', 'spec-note', BASIS.fictional[1] + (s.note ? ' ' + s.note : '')));
      host.replaceChildren(...out); return;
    }

    // Performance overview
    const tile = (label, o, foot) => {
      const t = mk('div', 'perf-tile' + (o ? '' : ' is-missing'));
      t.append(mk('span', 'perf-label', label), valNode(o));
      if (foot) t.appendChild(mk('span', 'perf-foot', foot));
      return t;
    };
    const p = powerVal(s), acc = accelVal(s);
    const pubPower = [['PS', s.power_ps], ['hp', s.power_hp], ['kW', s.power_kw]].filter(([, v]) => v != null).map(([u, v]) => `${qual(s.power_q)}${nf(v)} ${u}`);
    const powerFoot = p && p.conv ? `Published: ${pubPower.join(' · ')}`
      : [pubPower.filter(x => !x.endsWith(' ' + (p && p.u))).join(' · '), s.power_rpm ? `at ${nf(s.power_rpm)} rpm` : ''].filter(Boolean).join(' · ');
    const perf = mk('div', 'spec-perf');
    perf.append(
      tile('Power', p, powerFoot),
      tile('Torque', torqueVal(s), s.torque_rpm ? `at ${s.torque_rpm} rpm` : ''),
      tile(acc ? acc.label : (units === 'imperial' ? '0–60 mph' : '0–100 km/h'), acc),
      tile('Top speed', topVal(s), s.top_note || '')
    );
    out.push(perf);
    if (s.power_note) out.push(mk('p', 'spec-note small', s.power_note));

    // Powertrain
    const elec = isElectric(s);
    const pt = [
      ['Powertrain', s.powertrain],
      ['Engine', elec && !s.engine ? NA : s.engine],
      ['Displacement', elec ? NA : (s.displacement_cc != null ? `${nf(s.displacement_cc)} cc (${nf(s.displacement_cc / 1000, 1)} L)` : null)],
      ['Cylinders', elec ? NA : s.cylinders],
      ['Aspiration', elec ? NA : s.aspiration]
    ];
    if (s.motors || elec) pt.push(['Electric motors', s.motors]);
    pt.push(['Fuel / energy', s.fuel]);
    if (s.battery_kwh != null || elec) pt.push(['Battery', s.battery_kwh != null ? `${nf(s.battery_kwh, decimals(s.battery_kwh))} kWh` : null]);
    if (s.range_km != null || elec) {
      const r = s.range_km != null ? valNode(rangeVal(s.range_km)) : null;
      if (r && s.range_cycle) r.appendChild(mk('small', null, ' ' + s.range_cycle));
      pt.push(['Range', r]);
    }
    out.push(specRows('Powertrain', pt));

    // Transmission & chassis
    const weight = s.weight_kg != null ? valNode(massVal(s.weight_kg)) : null;
    if (weight && s.weight_type) weight.appendChild(mk('small', null, ' ' + s.weight_type));
    const tc = [['Transmission', s.transmission], ['Drivetrain', s.drivetrain], ['Weight', weight]];
    if (s.length_mm || s.width_mm || s.height_mm) {
      tc.push(['Length', s.length_mm ? valNode(lenVal(s.length_mm)) : null],
              ['Width', s.width_mm ? valNode(lenVal(s.width_mm)) : null],
              ['Height', s.height_mm ? valNode(lenVal(s.height_mm)) : null]);
    }
    if (s.wheelbase_mm) tc.push(['Wheelbase', valNode(lenVal(s.wheelbase_mm))]);
    out.push(specRows('Transmission & chassis', tc));

    if (s.series || s.production) {
      const r = [];
      if (s.series) r.push(['Series', s.series]);
      if (s.production) r.push(['Production', s.production]);
      out.push(specRows(s.series ? 'Competition' : 'Production', r));
    }
    if (s.note) out.push(mk('p', 'spec-note', s.note));

    // Sources
    const src = mk('p', 'spec-src');
    src.appendChild(document.createTextNode(`${BASIS[s.basis] ? BASIS[s.basis][1] + ' ' : ''}≈ marks a value converted from the published unit. `));
    if (s.wiki) {
      src.appendChild(document.createTextNode('Reference: '));
      const a = mk('a', null, `Wikipedia — ${s.wiki}`);
      a.href = wikiUrl(s.wiki); a.target = '_blank'; a.rel = 'noopener noreferrer';
      src.appendChild(a);
    }
    out.push(src);
    host.replaceChildren(...out);
  }

  // The four headline figures, in a fixed order, for every vehicle. A figure the manufacturer has not published is
  // shown as a dash (with the reason as its tooltip / screen-reader text) - never estimated.
  function perfFour(s) {
    const real = !!s && s.basis !== 'fictional';
    const acc = real ? accelVal(s) : null;
    return [
      ['Power', real ? powerVal(s) : null],
      ['Torque', real ? torqueVal(s) : null],
      [acc ? acc.label : (units === 'imperial' ? '0–60 mph' : '0–100 km/h'), acc],
      ['Top speed', real ? topVal(s) : null]
    ];
  }
  function renderHudSpecs() {
    const dl = $('#hud-specs');
    if (!dl) return;
    const s = specOf(state.entry);
    const why = s && s.basis === 'fictional' ? NA : NP;
    dl.hidden = !state.entry;
    dl.classList.toggle('nodata', !perfFour(s).some(([, o]) => o));
    dl.replaceChildren(...perfFour(s).map(([k, o]) => {
      const d = mk('div');
      const dd = mk('dd');
      if (o) dd.appendChild(valNode(o));
      else {
        const n = mk('span', 'sv none'); n.title = why;
        n.append(mk('b', null, '—'), mk('span', 'vh', why));
        dd.appendChild(n);
      }
      d.append(mk('dt', null, k), dd);
      return d;
    }));
    const note = $('#hud-basis');
    if (note) {
      const b = s && s.basis && s.basis !== 'official' && BASIS[s.basis];
      note.hidden = !b;
      if (b) { note.textContent = b[0]; note.title = b[1]; }
    }
  }

  function setUnits(u, announce = true) {
    units = u === 'imperial' ? 'imperial' : 'metric';
    store.set('units', units);
    document.querySelectorAll('.units [data-units]').forEach(b => b.setAttribute('aria-checked', String(b.dataset.units === units)));
    renderSpecSheet();
    renderHudSpecs();
    onUnitsChange();
    if (announce) toast(units === 'imperial' ? 'Imperial units' : 'Metric units');
  }
  let onUnitsChange = () => {};   // the catalogue hooks in here to refresh its card spec lines

  // ?speccheck: lists vehicles whose key figures are missing, plus records that don't match a model.
  function runSpecCheck() {
    const KEY = [['power', s => specNum.kw(s) != null], ['torque', s => specNum.nm(s) != null], ['0–100/0–60', s => s.zero_100 != null || s.zero_60 != null],
                 ['top speed', s => s.top_kmh != null], ['weight', s => s.weight_kg != null], ['transmission', s => !!s.transmission],
                 ['drivetrain', s => !!s.drivetrain], ['reference', s => !!s.wiki]];
    const rows = VEHICLES.map(v => {
      const s = SPECS[v.file];
      const r = { vehicle: `${v.make} ${v.name}`, file: v.file };
      if (!s) return { ...r, basis: '— no record —', missing: 'everything' };
      if (s.basis === 'fictional') return { ...r, basis: s.basis, missing: '' };
      return { ...r, basis: s.basis || '?', missing: KEY.filter(([, f]) => !f(s)).map(([k]) => k).join(', ') };
    });
    const orphans = Object.keys(SPECS).filter(f => !VEHICLES.some(v => v.file === f));
    const bad = [];
    for (const [f, s] of Object.entries(SPECS)) {
      if (!s.basis || !BASIS[s.basis]) bad.push(`${f}: unknown basis "${s.basis}"`);
      for (const k of ['power_q', 'torque_q', 'zero_100_q', 'top_q']) if (s[k] && !['<', '>', '≥', '≤', '≈'].includes(s[k])) bad.push(`${f}: ${k}="${s[k]}"`);
      if (s.power_ps != null && s.power_kw != null && Math.abs(s.power_ps * PS_KW - s.power_kw) / s.power_kw > 0.02) bad.push(`${f}: power_ps ${s.power_ps} and power_kw ${s.power_kw} disagree`);
      if (s.power_hp != null && s.power_kw != null && Math.abs(s.power_hp * HP_KW - s.power_kw) / s.power_kw > 0.02) bad.push(`${f}: power_hp ${s.power_hp} and power_kw ${s.power_kw} disagree`);
    }
    const gaps = rows.filter(r => r.missing).length;
    console.groupCollapsed(`[autosphere] spec check: ${gaps} of ${rows.length} vehicles have gaps, ${orphans.length} orphan records, ${bad.length} problems`);
    console.table(rows);
    if (orphans.length) console.warn('Spec records with no matching model:', orphans);
    if (bad.length) console.warn('Problems:', bad);
    console.groupEnd();

    const box = mk('div', 'speccheck');
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Specification check');
    const head = mk('header');
    head.append(mk('b', null, 'Spec check'), mk('span', null, `${VEHICLES.length} models · ${Object.keys(SPECS).length} records · ${gaps} with gaps · ${orphans.length} orphans · ${bad.length} problems`));
    const close = mk('button', 'btn-secondary btn-sm', 'Close'); close.type = 'button';
    close.addEventListener('click', () => box.remove());
    head.appendChild(close);
    const table = mk('table');
    const thead = mk('thead'); const hr = mk('tr');
    ['Vehicle', 'Basis', 'Missing'].forEach(t => hr.appendChild(mk('th', null, t)));
    thead.appendChild(hr);
    const tb = mk('tbody');
    for (const r of rows) {
      const tr = mk('tr', r.missing ? '' : 'ok');
      const a = mk('td'); a.append(mk('span', null, r.vehicle), mk('small', null, r.file));
      tr.append(a, mk('td', null, r.basis), mk('td', null, r.missing || (r.basis === 'fictional' ? 'none expected' : '✓ complete')));
      tb.appendChild(tr);
    }
    table.append(thead, tb);
    box.appendChild(head);
    if (orphans.length || bad.length) box.appendChild(mk('pre', null, [...orphans.map(o => 'orphan record: ' + o), ...bad].join('\n')));
    const body = mk('div', 'sc-body'); body.appendChild(table);
    box.appendChild(body);
    document.body.appendChild(box);
    return { rows, orphans, bad };
  }

  function renderInfo() {
    renderSpecSheet();
    const e = state.entry;
    const s = state.stats;
    const rows = [];
    if (e) rows.push(['Availability', isAvailable(e) ? '3D model ready' : 'Model file missing']);
    if (s) {
      rows.push(['Triangles', s.tris.toLocaleString()]);
      rows.push(['Meshes', s.meshes.toLocaleString()]);
      rows.push(['Materials', String(s.materials)]);
      rows.push(['Textures', String(s.textures)]);
      if (s.animations) rows.push(['Animations', `${s.animations} (playing)`]);
      rows.push(['File size', `${mb(s.bytes)} MB`]);
    }
    if (e) rows.push(['File', e.file]);
    const dl = $('#info');
    dl.replaceChildren(...rows.flatMap(([k, v]) => {
      const dt = document.createElement('dt'); dt.textContent = k;
      const dd = document.createElement('dd'); dd.textContent = v;
      return [dt, dd];
    }));
  }

  function syncWire() {
    const on = state.wire;
    if (state.pivot) state.pivot.traverse(o => {
      if (!o.isMesh) return;
      (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { m.wireframe = on; });
    });
    $('#btn-wire').setAttribute('aria-pressed', String(on));
    invalidate();
  }

  /* ---------------------------------------------------------
   * 6. Camera views
   * ------------------------------------------------------- */
  function fitDistance() {
    const s = state.size;
    const r = 0.5 * Math.hypot(s.x, s.y * 0.8, s.z);
    const vf = rad(camera.fov);
    const hf = 2 * Math.atan(Math.tan(vf / 2) * camera.aspect);
    // Tall-for-their-length vehicles (motorcycles, quads) fill the frame vertically and run into the HUD:
    // give them proportionally more room. Cars and trucks (height < 40% of length) are unchanged.
    const tall = s.y / Math.max(s.z, 1e-3);
    const room = tall > 0.4 ? 1 + (tall - 0.4) * 1.6 : 1;
    return (r / Math.sin(Math.min(vf, hf) / 2)) * 0.96 * room;
  }

  function updateLimits() {
    const d = fitDistance();
    const k = state.size.z / 4.6;
    controls.minDistance = Math.max(0.8, 1.2 * k);
    controls.maxDistance = d * 2.6;
  }

  function pose(name) {
    const s = state.size, L = s.z, k = L / 4.6, d = fitDistance();
    const tgt = new THREE.Vector3(0, s.y * 0.4, 0);
    const at = (az, el, dist, t = tgt) => new THREE.Vector3(
      Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(dist).add(t);
    switch (name) {
      case 'front': return { pos: at(0, rad(6), d * 0.92), target: tgt };
      case 'rear':  return { pos: at(Math.PI, rad(6), d * 0.92), target: tgt };
      case 'side':  return { pos: at(Math.PI / 2, rad(3), d * 0.98), target: tgt };
      case 'rear34': return { pos: at(rad(142), rad(13), d), target: tgt };                                  // the 3/4 view from behind
      case 'low':   return { pos: at(rad(24), rad(1.5), d * 0.9), target: new THREE.Vector3(0, s.y * 0.32, 0) };   // low, wide-stance hero angle
      case 'aerial': return { pos: at(rad(45), rad(40), d * 1.02), target: new THREE.Vector3(0, s.y * 0.25, 0) };  // high 3/4 looking down
      case 'top':   return { pos: at(0, rad(84), d), target: new THREE.Vector3(0, 0, 0) };
      case 'wheel': {
        const t = new THREE.Vector3(s.x * 0.42, Math.min(0.42 * k, s.y * 0.3), L * 0.31);
        return { pos: t.clone().add(new THREE.Vector3(1.7 * k, 0.55 * k, 1.2 * k)), target: t };
      }
      default:      return { pos: at(rad(38), rad(13), d), target: tgt };
    }
  }

  let tween = null;
  const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const _sa = new THREE.Spherical(), _sb = new THREE.Spherical(), _sv = new THREE.Spherical();

  function setView(name, animate = true) {
    state.view = name;
    document.querySelectorAll('#views button').forEach(b => b.classList.toggle('active', b.dataset.view === name));
    const p = pose(name);
    if (!animate) {
      tween = null;
      camera.position.copy(p.pos);
      controls.target.copy(p.target);
      controls.update();
      invalidate();
      return;
    }
    tween = {
      t0: performance.now(), ms: 900,
      fromTarget: controls.target.clone(), toTarget: p.target.clone(),
      fromOff: camera.position.clone().sub(controls.target), toOff: p.pos.clone().sub(p.target)
    };
    invalidate();
  }

  function stepTween(now) {
    const t = clamp((now - tween.t0) / tween.ms, 0, 1), k = ease(t);
    controls.target.lerpVectors(tween.fromTarget, tween.toTarget, k);
    // Interpolate in spherical coordinates so front -> rear swings around the car instead of through it.
    _sa.setFromVector3(tween.fromOff);
    _sb.setFromVector3(tween.toOff);
    let dTheta = tween.spin != null ? tween.spin
      : ((_sb.theta - _sa.theta + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
    _sv.set(
      _sa.radius + (_sb.radius - _sa.radius) * k,
      _sa.phi + (_sb.phi - _sa.phi) * k,
      _sa.theta + dTheta * k
    );
    camera.position.setFromSpherical(_sv).add(controls.target);
    if (t >= 1) tween = null;
  }

  // Swing the camera round the car by a fixed angle (+ = to the right, - = to the left), keeping distance and height.
  const UP = new THREE.Vector3(0, 1, 0);
  function orbit(deg, animate = true) {
    if (!state.pivot) return;
    const from = camera.position.clone().sub(controls.target);
    const to = from.clone().applyAxisAngle(UP, rad(deg));
    state.view = null;
    document.querySelectorAll('#views button[data-view]').forEach(b => b.classList.remove('active'));
    if (!animate || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      tween = null;
      camera.position.copy(controls.target).add(to);
      controls.update(); invalidate();
      return;
    }
    tween = { t0: performance.now(), ms: Math.abs(deg) > 120 ? 1100 : 700, fromTarget: controls.target.clone(), toTarget: controls.target.clone(), fromOff: from, toOff: to, spin: rad(deg) };
    invalidate();
  }

  // Lens: changing the field of view dollies the camera so the car keeps the same size in frame.
  const FOV_MIN = 20, FOV_MAX = 60, FOV_DEFAULT = 32;
  function setFov(v, { persist = true } = {}) {
    v = clamp(Math.round(+v) || FOV_DEFAULT, FOV_MIN, FOV_MAX);
    if (v !== camera.fov) {
      const k = Math.tan(rad(camera.fov) / 2) / Math.tan(rad(v) / 2);
      const off = camera.position.clone().sub(controls.target).multiplyScalar(k);
      camera.position.copy(controls.target).add(off);
      camera.fov = v;
      camera.updateProjectionMatrix();
      if (tween) { const keep = state.view; tween = null; if (keep) setView(keep, false); }
    }
    state.fov = v;
    if (persist) store.set('fov', v);
    updateLimits();
    controls.update();
    const out = $('#fov-out'); if (out) out.textContent = v + '°';
    const inp = $('#fov'); if (inp && +inp.value !== v) inp.value = v;
    invalidate();
  }
  function setSpin(v, { persist = true } = {}) {
    v = clamp(Math.round((+v || 1.4) * 10) / 10, 0.3, 4);
    state.spin = v; controls.autoRotateSpeed = v;
    if (persist) store.set('spin', v);
    const out = $('#spin-out'); if (out) out.textContent = v.toFixed(1);
    const inp = $('#spin'); if (inp && +inp.value !== v) inp.value = v;
  }

  controls.addEventListener('start', () => {
    tween = null;
    document.querySelectorAll('#views button').forEach(b => b.classList.remove('active'));
  });

  /* ---------------------------------------------------------
   * 7. Paint
   * ------------------------------------------------------- */
  const SWATCHES = ['#c8102e', '#f4f4f2', '#0b0b0d', '#1b4fb8', '#ffcf00', '#ff6a13', '#168a45', '#7d838c', '#6a2ca0', '#10b5c4'];

  function buildSwatches() {
    const host = $('#swatches');
    SWATCHES.forEach(hex => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'swatch'; b.dataset.hex = hex;
      b.style.background = hex; b.title = hex; b.setAttribute('aria-label', 'Paint ' + hex);
      b.addEventListener('click', () => applyPaint(hex));
      host.appendChild(b);
    });
    $('#paint-custom').addEventListener('input', e => applyPaint(e.target.value));
    $('#paint-reset').addEventListener('click', resetPaint);
  }

  function applyPaint(hex) {
    if (!state.paint.length) return;
    for (const rec of state.paint) {
      if (rec.mat.map) { rec.mat.map = null; rec.mat.needsUpdate = true; }   // flat colour reads as paint
      rec.mat.color.set(hex);
    }
    state.paintHex = hex;
    syncSwatches();
    invalidate();
  }

  function resetPaint() {
    for (const rec of state.paint) {
      rec.mat.color.copy(rec.color);
      if (rec.mat.map !== rec.map) { rec.mat.map = rec.map; rec.mat.needsUpdate = true; }
    }
    state.paintHex = null;
    syncSwatches();
    invalidate();
  }

  function syncSwatches() {
    document.querySelectorAll('.swatch').forEach(b => b.classList.toggle('active', b.dataset.hex === state.paintHex));
  }

  function refreshPaintUI() {
    const has = state.paint.length > 0;
    $('#paint-body').hidden = !has;
    $('#paint-none').hidden = has;
    syncSwatches();
  }

  /* ---------------------------------------------------------
   * 8. Sidebar, toolbar, panel, keyboard
   * ------------------------------------------------------- */
  const listEl = $('#list');
  const searchEl = $('#search');

  const isAvailable = v => !state.localFiles || state.localFiles.has(v.file.toLowerCase());

  // Shared by the sidebar and the home page: class / favourites filter + text search.
  // Search ignores accents ("citroen" finds Citroën), knows category words ("bike", "suv", "race"),
  // and also looks at the variant, engine and powertrain of the published specification ("v12", "hybrid").
  const fold = t => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const CLASS_WORDS = {
    hypercar: 'hyper', supercar: 'super exotic', sports: 'sport gt coupe', racing: 'race racing track motorsport lmp gt3 dtm',
    muscle: 'american pony', tuner: 'tuned jdm widebody modified', classic: 'vintage retro old', luxury: 'limousine grand tourer',
    compact: 'hatch small city', truck: 'suv pickup offroad off-road 4x4', bike: 'motorbike motorcycle bike superbike', concept: 'prototype show'
  };
  const hayCache = new Map();
  function searchHay(v) {
    let h = hayCache.get(v.file);
    if (!h) {
      const s = specOf(v) || {};
      h = fold([v.make, v.name, v.year || '', CLASS_BY_ID[v.cls].label, v.cls, CLASS_WORDS[v.cls] || '',
        v.file.replace(/\.glb$/i, '').replace(/[_-]+/g, ' '), s.variant || '', s.engine || '', s.powertrain || '', s.fuel || '', s.cylinders || '', s.drivetrain || ''].join(' '));
      hayCache.set(v.file, h);
    }
    return h;
  }
  function matches(v, filter, query) {
    if (filter === 'fav') { if (!favs.has(v.file)) return false; }
    else if (filter !== 'all' && v.cls !== filter) return false;
    const tokens = fold(query).split(/\s+/).filter(Boolean);
    if (!tokens.length) return true;
    const hay = searchHay(v);
    return tokens.every(t => hay.includes(t));
  }
  function visibleVehicles() { return VEHICLES.filter(v => matches(v, state.filter, state.query)); }

  // Collection index (sidebar + home): a text-led tab list with live counts. A "Favourites" entry appears
  // as soon as there is a favourite. Keyboard: one tab stop; arrows / Home / End move, Enter / Space select.
  function buildChipBar(host, getFilter, setFilter) {
    const hadFocus = host.contains(document.activeElement);
    const keepScroll = host.scrollLeft;
    host.replaceChildren();
    const cur = getFilter();
    const add = (id, label, n) => {
      const b = document.createElement('button');
      const on = id === cur;
      b.type = 'button'; b.className = 'chip' + (on ? ' active' : ''); b.dataset.cls = id;
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', String(on));
      b.setAttribute('aria-label', `${label}, ${n} ${n === 1 ? 'vehicle' : 'vehicles'}`);
      if (host.dataset.controls) b.setAttribute('aria-controls', host.dataset.controls);
      b.tabIndex = on ? 0 : -1;
      const nm = document.createElement('span'); nm.className = 'cx-name'; nm.textContent = label;
      const ct = document.createElement('span'); ct.className = 'cx-n'; ct.textContent = n; ct.setAttribute('aria-hidden', 'true');
      b.append(nm, ct);
      b.addEventListener('click', () => { setDirectory(host, false); setFilter(id); });
      host.appendChild(b);
    };
    add('all', 'All', VEHICLES.length);
    if (favs.size || cur === 'fav') add('fav', '\u2665 Favourites', favs.size);
    CLASSES.forEach(c => add(c.id, c.label, VEHICLES.filter(v => v.cls === c.id).length));
    const active = host.querySelector('.chip.active') || host.querySelector('.chip');
    active.tabIndex = 0;
    if (!host.dataset.roving) { host.dataset.roving = '1'; host.addEventListener('keydown', rovingKeys); }
    host.scrollLeft = keepScroll;
    if (host.scrollWidth > host.clientWidth + 1) {   // a scrolling row keeps the selection in view
      const l = active.offsetLeft - host.offsetLeft, r = l + active.offsetWidth;
      if (l < host.scrollLeft) host.scrollLeft = l - 16;
      else if (r > host.scrollLeft + host.clientWidth) host.scrollLeft = r - host.clientWidth + 32;
    }
    if (hadFocus) active.focus({ preventScroll: true });
  }
  function rovingKeys(e) {
    const chips = [...e.currentTarget.querySelectorAll('.chip')];
    const i = chips.indexOf(document.activeElement);
    if (i < 0) return;
    const n = chips.length;
    const j = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: n - 1 }[e.key];
    if (j == null) return;
    e.preventDefault();
    e.stopPropagation();                 // the viewer uses the arrow keys for previous / next vehicle
    const t = chips[(j + n) % n];
    chips.forEach(c => { c.tabIndex = -1; });
    t.tabIndex = 0;
    t.focus();
  }
  // The "Directory" button opens the index as a full list (phones, and the narrow sidebar).
  function setDirectory(host, open) {
    const btn = document.querySelector(`.cindex-dir[aria-controls="${host.id}"]`);
    if (!btn) return;
    host.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', String(open));
  }
  document.querySelectorAll('.cindex-dir').forEach(btn => btn.addEventListener('click', () => {
    const host = document.getElementById(btn.getAttribute('aria-controls'));
    const open = !host.classList.contains('open');
    setDirectory(host, open);
    if (open) (host.querySelector('.chip.active') || host.querySelector('.chip')).focus({ preventScroll: true });
  }));
  document.querySelectorAll('.cindex .chips').forEach(host => host.addEventListener('keydown', e => {
    if (e.key === 'Escape' && host.classList.contains('open')) {
      e.stopPropagation();
      setDirectory(host, false);
      document.querySelector(`.cindex-dir[aria-controls="${host.id}"]`).focus();
    }
  }));
  function buildChips() {
    buildChipBar($('#chips'), () => state.filter, id => { state.filter = id; buildChips(); renderList(); });
  }
  function syncChips() {   // kept for callers that only need the highlight refreshed
    document.querySelectorAll('#chips .chip').forEach(b => {
      const on = b.dataset.cls === state.filter;
      b.classList.toggle('active', on); b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1;
    });
  }

  const favSpan = on => {
    const s = document.createElement('span');
    s.className = 'fav' + (on ? ' on' : ''); s.setAttribute('role', 'button'); s.tabIndex = 0;
    s.setAttribute('aria-label', 'Favourite'); s.title = 'Favourite';
    s.innerHTML = '<svg class="ico"><use href="#i-heart"/></svg>';
    return s;
  };

  function renderList() {
    const items = visibleVehicles();
    const grouped = state.filter === 'all' && !state.query.trim();
    const frag = document.createDocumentFragment();
    let lastCls = null;
    for (const v of items) {
      if (grouped && v.cls !== lastCls) {
        lastCls = v.cls;
        const h = document.createElement('li');
        h.className = 'group'; h.textContent = CLASS_BY_ID[v.cls].label;
        frag.appendChild(h);
      }
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'item' + (state.entry && state.entry.file === v.file ? ' active' : '') + (isAvailable(v) ? '' : ' missing');
      b.dataset.file = v.file;
      const th = document.createElement('span'); th.className = 'thumb';
      const meta = document.createElement('span'); meta.className = 'meta';
      const n = document.createElement('b'); n.textContent = v.name;
      const sm = document.createElement('small'); sm.textContent = v.make;
      meta.append(n, sm);
      const yr = document.createElement('span'); yr.className = 'yr'; yr.textContent = v.year || '';
      b.append(th, meta, yr, favSpan(favs.has(v.file)));
      li.appendChild(b);
      frag.appendChild(li);
      if (state.thumbs[v.file]) paintThumb(th, state.thumbs[v.file]); else th.textContent = v.make.charAt(0);
    }
    listEl.replaceChildren(frag);
    $('#empty').hidden = items.length > 0;
  }

  function paintThumb(el, url) { el.style.backgroundImage = `url("${url}"), var(--stage)`; el.textContent = ''; }
  function setThumb(file, url) {
    const sel = `[data-file="${CSS.escape(file)}"]`;
    const el = listEl.querySelector(`.item${sel} .thumb`);
    if (el) paintThumb(el, url);
    document.querySelectorAll(`.card${sel} .card-img`).forEach(c => setCardImage(c, url));   // home cards (incl. the recent row)
  }

  // ---- favourites & recents ------------------------------------------------
  function toggleFav(file) {
    const v = VEHICLES.find(x => x.file === file);
    if (!v) return;
    const on = !favs.has(file);
    if (on) favs.add(file); else favs.delete(file);
    store.set('favs', [...favs]);
    home.dirty = true;
    syncFavUI();
    buildChips();
    if (home.built) { buildHomeChips(); if (home.filter === 'fav') renderHome(); }
    if (state.filter === 'fav') renderList();
    toast(on ? `Added ${v.make} ${v.name} to favourites` : `Removed ${v.make} ${v.name} from favourites`);
  }
  function syncFavUI() {
    document.querySelectorAll('.fav[data-fav-file], .item .fav, .card .fav').forEach(el => {
      const host = el.closest('[data-file]');
      if (host) el.classList.toggle('on', favs.has(host.dataset.file));
    });
    const hudOn = !!(state.entry && favs.has(state.entry.file));
    $('#btn-fav').setAttribute('aria-pressed', String(hudOn));
    for (const id of ['#nav-fav-count', '#mobile-fav-count']) {
      const badge = $(id);
      if (badge) { badge.textContent = favs.size; badge.hidden = favs.size === 0; }
    }
  }
  function pushRecent(file) {
    recent = [file, ...recent.filter(f => f !== file)].slice(0, 8);
    store.set('recent', recent);
    home.dirty = true;
  }

  // one delegated handler for the heart buttons everywhere (they sit inside clickable cards / rows)
  function favClick(e) {
    const f = e.target.closest('.fav');
    if (!f) return false;
    if (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ') return false;
    e.preventDefault(); e.stopPropagation();
    const host = f.closest('[data-file]');
    if (host) toggleFav(host.dataset.file);
    return true;
  }

  listEl.addEventListener('keydown', favClick);
  listEl.addEventListener('click', e => {
    if (favClick(e)) return;
    const b = e.target.closest('.item');
    if (!b) return;
    const v = VEHICLES.find(x => x.file === b.dataset.file);
    if (!v) return;
    if (window.matchMedia('(max-width: 900px)').matches) document.body.classList.remove('side-open');
    loadVehicle(v);
  });

  const searchClearEl = $('#search-clear');
  searchEl.addEventListener('input', () => {
    state.query = searchEl.value;
    if (searchClearEl) searchClearEl.hidden = !searchEl.value;
    renderList();
  });
  if (searchClearEl) {
    searchClearEl.addEventListener('click', () => {
      searchEl.value = ''; state.query = ''; searchClearEl.hidden = true; renderList(); searchEl.focus();
    });
  }
  searchEl.addEventListener('keydown', e => {
    if (e.key === 'Escape') { searchEl.value = ''; state.query = ''; if (searchClearEl) searchClearEl.hidden = true; renderList(); searchEl.blur(); }
    if (e.key === 'Enter') { const first = visibleVehicles().find(isAvailable); if (first) { loadVehicle(first); searchEl.blur(); } }
  });

  function setCurrent(entry) {
    state.entry = entry;
    store.set('last', entry.file);
    if (state.mode === 'viewer') {   // keep the URL shareable, without adding history entries
      try { history.replaceState(null, '', vehicleHash(entry)); } catch { /* file:// quirks */ }
    }
    $('#hud-make').textContent = entry.make;
    $('#hud-name').textContent = entry.name;
    $('#hud-meta').textContent = [entry.year, CLASS_BY_ID[entry.cls].label].filter(Boolean).join('  ·  ');
    renderHudSpecs();
    const shown = visibleVehicles();
    const idx = shown.findIndex(v => v.file === entry.file);
    $('#hud-index').textContent = idx >= 0 ? `${idx + 1} / ${shown.length}` : `– / ${shown.length}`;
    document.title = `${entry.make} ${entry.name} — AUTOSPHERE`;
    $('#btn-fav').setAttribute('aria-pressed', String(favs.has(entry.file)));
    listEl.querySelectorAll('.item.active').forEach(el => el.classList.remove('active'));
    const el = listEl.querySelector(`.item[data-file="${CSS.escape(entry.file)}"]`);
    if (el) { el.classList.add('active'); el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
    $('#btn-flip').disabled = !(state.pivot && state.last && state.last.file === entry.file);
    renderInfo();
  }

  function step(dir) {
    const shown = visibleVehicles().filter(isAvailable);
    if (!shown.length) return;
    const i = shown.findIndex(v => state.entry && v.file === state.entry.file);
    const next = shown[(i + dir + shown.length) % shown.length];   // i = -1 -> first / last
    loadVehicle(next);
  }

  /* --- panel & toolbar -------------------------------------------------- */
  // Environment filmstrip: rendered previews (placeholders until they are ready), radio semantics,
  // arrow keys move and select, grouped into studio rooms and locations.
  function buildEnvGrid() {
    const host = $('#env-grid');
    let group = null;
    ENV_ORDER.forEach(id => {
      const e = ENVS[id];
      if (e.group !== group) {
        group = e.group;
        const g = document.createElement('span'); g.className = 'env-group'; g.textContent = group === 'Studio' ? 'Studios' : 'Locations';
        g.setAttribute('aria-hidden', 'true');
        host.appendChild(g);
      }
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'env'; b.dataset.env = id;
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', String(id === state.env));
      b.tabIndex = id === state.env ? 0 : -1;
      b.title = e.label;
      const img = document.createElement('span'); img.className = 'env-img';
      img.style.background = e.accent ? `${e.accent} bottom / 100% 3px no-repeat, linear-gradient(170deg, ${e.swatch[0]}, ${e.swatch[1]})` : `linear-gradient(170deg, ${e.swatch[0]}, ${e.swatch[1]})`;
      if (envPreviews[id]) { img.style.backgroundImage = `url("${envPreviews[id]}")`; img.classList.add('ready'); }
      const lb = document.createElement('span'); lb.className = 'env-label'; lb.textContent = e.label;
      b.append(img, lb);
      b.addEventListener('click', () => setEnv(id));
      host.appendChild(b);
    });
    host.addEventListener('keydown', ev => {
      const keys = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
      if (ev.key in keys || ev.key === 'Home' || ev.key === 'End') {
        ev.preventDefault(); ev.stopPropagation();
        const i = ENV_ORDER.indexOf(state.env);
        const id = ev.key === 'Home' ? ENV_ORDER[0] : ev.key === 'End' ? ENV_ORDER[ENV_ORDER.length - 1] : ENV_ORDER[(i + keys[ev.key] + ENV_ORDER.length) % ENV_ORDER.length];
        setEnv(id);
        const btn = host.querySelector(`.env[data-env="${id}"]`);
        btn.focus(); btn.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }
    });
    const scrollBy = dir => host.scrollBy({ left: dir * host.clientWidth * 0.8, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    $('#env-prev').addEventListener('click', () => scrollBy(-1));
    $('#env-next').addEventListener('click', () => scrollBy(1));
    const lr = $('#light-rot');
    lr.value = state.lightRot;
    $('#light-rot-out').textContent = `${state.lightRot}°`;
    lr.addEventListener('input', () => setLightRotation(+lr.value));
    $('#light-rot-reset').addEventListener('click', () => setLightRotation(0));
    $('#chk-reflect').addEventListener('change', ev => setReflect(ev.target.checked));
  }

  function initPanelTabs() {
    const tabs = document.querySelectorAll('.panel-tab');
    const sections = document.querySelectorAll('.panel-section');
    tabs.forEach(tab => {
      tab.addEventListener('click', () => {
        const target = tab.dataset.tab;
        tabs.forEach(t => {
          const active = t.dataset.tab === target;
          t.classList.toggle('active', active);
          t.setAttribute('aria-selected', String(active));
        });
        sections.forEach(sec => {
          const active = sec.dataset.section === target;
          sec.classList.toggle('active', active);
          sec.hidden = !active;
        });
      });
    });
  }

  function setAutoRotate(on) {
    state.autoRotate = on;
    controls.autoRotate = on;
    $('#btn-rotate').setAttribute('aria-pressed', String(on));
    store.set('autoRotate', on);
    invalidate();
  }

  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toast.t);
    toast.t = setTimeout(() => t.classList.remove('show'), 1800);
  }

  function screenshot() {
    if (!state.entry) return;
    renderer.render(scene, camera);
    canvas.toBlob(blob => {
      if (!blob) return toast('Screenshot failed');
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = state.entry.file.replace(/\.glb$/i, '') + '.png';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      toast('Screenshot saved');
    }, 'image/png');
  }

  function toggleFullscreen() {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen && document.documentElement.requestFullscreen().catch(() => {});
  }

  function toggleHideUI() {
    const hidden = document.body.classList.toggle('ui-hidden');
    if (hidden) toast('Interface hidden – press H to bring it back');
  }

  // Studio Controls open on demand (closed by default so the vehicle is never covered); the choice is remembered.
  function setPanelOpen(open, { persist = true } = {}) {
    const panel = $('#panel');
    panel.classList.toggle('closed', !open);
    panel.inert = !open;                          // a closed panel must not be reachable with Tab
    $('#btn-panel').setAttribute('aria-pressed', String(open));
    $('#btn-panel').setAttribute('aria-expanded', String(open));
    if (persist) store.set('panel', open);
    if (open) setTimeout(schedulePreviews, 400);
  }
  function togglePanel() { setPanelOpen($('#panel').classList.contains('closed')); }

  // Vehicle library: a drawer on small screens, collapsible column on desktop.
  const mqMobile = window.matchMedia('(max-width: 900px)');
  function setSidebarCollapsed(collapsed, { persist = true } = {}) {
    document.body.classList.toggle('side-collapsed', collapsed);
    if (persist) store.set('sideCollapsed', collapsed);
  }
  function syncSidebarState() {
    const hidden = mqMobile.matches ? !document.body.classList.contains('side-open') : document.body.classList.contains('side-collapsed');
    $('#sidebar').inert = hidden;                 // off-screen/collapsed library is not focusable
    $('#btn-side').setAttribute('aria-expanded', String(!hidden));
    $('#btn-side-collapse').setAttribute('aria-expanded', String(!hidden));
  }
  new MutationObserver(syncSidebarState).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  mqMobile.addEventListener('change', syncSidebarState);

  /* --- light / dark theme ------------------------------------------------- */
  function setTheme(id, { announce = false } = {}) {
    const t = THEMES[id] || THEMES.light;
    state.theme = t.id;
    store.set('theme', t.id);
    document.documentElement.dataset.theme = t.id;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = t.meta;
    const nextLabel = t.id === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';
    document.querySelectorAll('.theme-toggle').forEach(b => b.setAttribute('aria-label', nextLabel));
    if (announce) toast(`Theme: ${t.label}`);
  }
  function toggleTheme() {
    setTheme(state.theme === 'dark' ? 'light' : 'dark', { announce: true });
  }
  $('#home-theme').addEventListener('click', toggleTheme);
  $('#btn-theme').addEventListener('click', toggleTheme);

  /* --- help, share, favourite --------------------------------------------- */
  // Shortcuts dialog: focus moves in, Tab stays inside, Esc/close returns focus to where it came from.
  let helpReturnFocus = null;
  function toggleHelp(show = $('#help').hidden) {
    const help = $('#help');
    if (show === !help.hidden) return;
    help.hidden = !show;
    if (show) { helpReturnFocus = document.activeElement; $('#help-close').focus(); }
    else if (helpReturnFocus && helpReturnFocus.focus) { helpReturnFocus.focus(); helpReturnFocus = null; }
  }
  $('#help').addEventListener('keydown', e => { if (e.key === 'Tab') { e.preventDefault(); $('#help-close').focus(); } });
  async function shareLink() {
    const url = location.href;
    try { await navigator.clipboard.writeText(url); toast('Link copied to clipboard'); }
    catch {
      const ta = document.createElement('textarea'); ta.value = url; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); toast('Link copied to clipboard'); } catch { toast('Copy failed – ' + url); }
      ta.remove();
    }
  }
  $('#btn-help').addEventListener('click', () => toggleHelp());
  $('#help-close').addEventListener('click', () => toggleHelp(false));
  $('#help').addEventListener('click', e => { if (e.target.id === 'help') toggleHelp(false); });
  $('#btn-share').addEventListener('click', shareLink);
  $('#btn-fav').addEventListener('click', () => state.entry && toggleFav(state.entry.file));

  $('#btn-prev').addEventListener('click', () => step(-1));
  $('#btn-next').addEventListener('click', () => step(1));
  $('#btn-rotate').addEventListener('click', () => setAutoRotate(!state.autoRotate));
  $('#btn-wire').addEventListener('click', () => { state.wire = !state.wire; syncWire(); });
  $('#btn-shot').addEventListener('click', screenshot);
  $('#btn-full').addEventListener('click', toggleFullscreen);
  $('#btn-panel').addEventListener('click', togglePanel);
  $('#panel-close').addEventListener('click', togglePanel);
  $('#btn-hide').addEventListener('click', toggleHideUI);
  $('#btn-side').addEventListener('click', () => {
    if (mqMobile.matches) { document.body.classList.toggle('side-open'); if (document.body.classList.contains('side-open')) setTimeout(() => $('#btn-side-close').focus(), 60); }
    else setSidebarCollapsed(false);                       // desktop: this button only shows while the library is collapsed
  });
  $('#btn-side-collapse').addEventListener('click', () => setSidebarCollapsed(true));
  $('#btn-side-close').addEventListener('click', () => { document.body.classList.remove('side-open'); $('#btn-side').focus(); });
  stage.addEventListener('click', e => { if (e.target === stage) document.body.classList.remove('side-open'); });   // scrim tap
  $('#btn-reset').addEventListener('click', () => setView('three'));
  $('#btn-flip').addEventListener('click', () => {
    if (!state.pivot) return;
    state.flipped = !state.flipped;
    state.pivot.rotation.y = state.flipped ? Math.PI : 0;
    renderer.shadowMap.needsUpdate = true;
    updateMirror();
    invalidate();
  });
  $('#views').addEventListener('click', e => { const b = e.target.closest('button[data-view]'); if (b) setView(b.dataset.view); });
  $('#exposure').addEventListener('input', e => setExposure(+e.target.value));
  $('#exposure-reset').addEventListener('click', () => setExposure(1));
  const viewsBar = $('#views');
  const syncViewsFade = () => viewsBar.classList.toggle('at-end', viewsBar.scrollLeft + viewsBar.clientWidth >= viewsBar.scrollWidth - 2);
  viewsBar.addEventListener('scroll', syncViewsFade, { passive: true });
  addEventListener('resize', syncViewsFade);
  syncViewsFade();
  document.querySelectorAll('[data-orbit]').forEach(b => b.addEventListener('click', () => orbit(+b.dataset.orbit)));
  $('#fov').addEventListener('input', e => setFov(+e.target.value));
  $('#fov-reset').addEventListener('click', () => setFov(FOV_DEFAULT));
  $('#spin').addEventListener('input', e => setSpin(+e.target.value));
  $('#spin-reset').addEventListener('click', () => setSpin(1.4));
  $('#chk-floor').addEventListener('change', e => { state.floor = e.target.checked; store.set('floor', state.floor); applyFloorVisibility(); });
  canvas.addEventListener('dblclick', () => setView('three'));
  document.addEventListener('fullscreenchange', () => setTimeout(resize, 60));

  document.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const typing = e.target instanceof HTMLInputElement && (e.target.type === 'search' || e.target.type === 'text');
    if (typing) return;
    const k = e.key.toLowerCase();
    if (state.mode === 'home') {
      if (k === '/') { $('#home-search').focus(); e.preventDefault(); }
      else if (k === 't') toggleTheme();
      else if (k === 'u') setUnits(units === 'metric' ? 'imperial' : 'metric');
      return;
    }
    if (k.startsWith('arrow') && e.target instanceof HTMLInputElement && e.target.type === 'range') return;
    const views = ['three', 'front', 'rear', 'side', 'top', 'wheel', 'rear34', 'low', 'aerial'];
    if (k === 'escape') {
      if (!$('#help').hidden) toggleHelp(false);
      else if (document.body.classList.contains('side-open')) document.body.classList.remove('side-open');
      else if (!$('#panel').classList.contains('closed')) setPanelOpen(false);
      else if (!document.fullscreenElement) go('#home');
    }
    else if (k === '?') toggleHelp();
    else if (k === 'l') { if (state.entry) toggleFav(state.entry.file); }
    else if (k === 't') toggleTheme();
    else if (k === 'u') setUnits(units === 'metric' ? 'imperial' : 'metric');
    else if (k === 'e') cycleEnv(e.shiftKey ? -1 : 1);
    else if (k === 'arrowright') step(1);
    else if (k === 'arrowleft') step(-1);
    else if (k === ' ' && !(e.target instanceof HTMLButtonElement)) { setAutoRotate(!state.autoRotate); e.preventDefault(); }
    else if (k === 'w') { state.wire = !state.wire; syncWire(); }
    else if (k === 'f') toggleFullscreen();
    else if (k === 'h') toggleHideUI();
    else if (k === 's') screenshot();
    else if (k === 'p') togglePanel();
    else if (k === 'b' && !mqMobile.matches) setSidebarCollapsed(!document.body.classList.contains('side-collapsed'));
    else if (k === '/') {
      if (document.body.classList.contains('side-collapsed') && !mqMobile.matches) setSidebarCollapsed(false);   // the search lives in the library
      setTimeout(() => searchEl.focus(), 0); e.preventDefault();
    }
    else if (k >= '1' && k <= '9') setView(views[+k - 1]);
    else if (k === '0') orbit(180);
    else if (k === '[') orbit(-90);
    else if (k === ']') orbit(90);
    else return;
  });

  /* --- linking a local folder (file:// or manual) -------------------------- */
  const pickerEl = $('#picker');
  const folderInput = $('#folder-input');

  function updateLinkState() {
    const n = state.localFiles ? VEHICLES.filter(isAvailable).length : null;
    $('#link-state').textContent = n == null ? '' : `${n}/${VEHICLES.length} linked`;
  }

  async function linkFiles(files) {
    const map = new Map();
    for (const f of files) if (/\.glb$/i.test(f.name)) map.set(f.name.toLowerCase(), f);
    if (!map.size) { toast('No .glb files found in that selection'); return; }
    state.localFiles = map;
    pickerEl.hidden = true;
    updateLinkState();
    renderList();
    if (home.built) renderHome();
    updateHomeNotice();
    const matched = VEHICLES.filter(isAvailable).length;
    $('#stat-models').textContent = matched;
    toast(`Linked ${matched} of ${VEHICLES.length} vehicles`);
    if (state.mode === 'viewer') {
      const target = state.entry && isAvailable(state.entry) ? state.entry : VEHICLES.find(isAvailable);
      if (target) loadVehicle(target);
    }
  }

  async function filesFromDrop(dt) {
    // Entries must be grabbed synchronously, before the first await.
    const entries = [...(dt.items || [])].map(i => i.webkitGetAsEntry && i.webkitGetAsEntry()).filter(Boolean);
    if (!entries.length) return [...dt.files];
    const out = [];
    const walk = async (entry, depth) => {
      if (entry.isFile) out.push(await new Promise((res, rej) => entry.file(res, rej)));
      else if (entry.isDirectory && depth < 3) {
        const reader = entry.createReader();
        let batch;
        do {
          batch = await new Promise((res, rej) => reader.readEntries(res, rej));
          for (const e of batch) await walk(e, depth + 1);
        } while (batch.length);
      }
    };
    for (const e of entries) await walk(e, 0);
    return out;
  }

  const chooseFolder = () => folderInput.click();
  $('#btn-folder').addEventListener('click', chooseFolder);
  $('#picker-choose').addEventListener('click', chooseFolder);
  $('#loader-folder').addEventListener('click', chooseFolder);
  $('#loader-home').addEventListener('click', () => go('#home'));
  $('#home-folder').addEventListener('click', chooseFolder);
  $('#loader-retry').addEventListener('click', () => state.entry && loadVehicle(state.entry));
  folderInput.addEventListener('change', () => { if (folderInput.files.length) linkFiles([...folderInput.files]); folderInput.value = ''; });

  const dropzone = $('#dropzone');
  ['dragenter', 'dragover'].forEach(t => document.addEventListener(t, e => { e.preventDefault(); dropzone.classList.add('drag'); }));
  ['dragleave', 'dragend'].forEach(t => document.addEventListener(t, e => { if (e.target === document.documentElement || !e.relatedTarget) dropzone.classList.remove('drag'); }));
  document.addEventListener('drop', async e => {
    e.preventDefault();
    dropzone.classList.remove('drag');
    linkFiles(await filesFromDrop(e.dataTransfer));
  });

  /* ---------------------------------------------------------
   * 9. Home page & routing
   *    #home (or no hash)  -> gallery of every vehicle
   *    #<file name>        -> viewer with that vehicle
   *    #free               -> viewer with the last vehicle ("free roam")
   * ------------------------------------------------------- */
  const homeEl = $('#home');
  const homeGrid = $('#home-grid');
  const home = { built: false, dirty: false, filter: 'all', query: '', sort: 'class' };

  const vehicleHash = v => '#' + encodeURIComponent(v.file.replace(/\.glb$/i, ''));
  function go(hash) { if (location.hash === hash) route(); else location.hash = hash; }

  // Sorting. Every order is deterministic: ties fall back to make, model, then file name.
  // Vehicles without the figure being sorted on go last (never treated as zero), in A–Z order.
  const collator = new Intl.Collator('en', { sensitivity: 'base', numeric: true });
  const byIdentity = (a, b) => collator.compare(a.make, b.make) || collator.compare(a.name, b.name) || collator.compare(a.file, b.file);
  const SORTS = [
    { group: 'Collection', items: [
      { id: 'class', label: 'Collection order' } ] },
    { group: 'Identity', items: [
      { id: 'new', label: 'Newest year', key: v => v.year || null, dir: -1 },
      { id: 'old', label: 'Oldest year', key: v => v.year || null, dir: 1 },
      { id: 'az', label: 'Make A–Z', cmp: byIdentity },
      { id: 'make-za', label: 'Make Z–A', cmp: (a, b) => byIdentity(b, a) },
      { id: 'model-az', label: 'Model A–Z', cmp: (a, b) => collator.compare(a.name, b.name) || byIdentity(a, b) },
      { id: 'model-za', label: 'Model Z–A', cmp: (a, b) => collator.compare(b.name, a.name) || byIdentity(a, b) } ] },
    { group: 'Performance', items: [
      { id: 'power', label: 'Highest power', key: v => specNum.kw(specOf(v)), dir: -1, metric: 'power' },
      { id: 'power-low', label: 'Lowest power', key: v => specNum.kw(specOf(v)), dir: 1, metric: 'power' },
      { id: 'torque', label: 'Highest torque', key: v => specNum.nm(specOf(v)), dir: -1, metric: 'torque' },
      { id: 'top', label: 'Highest top speed', key: v => specNum.top(specOf(v)), dir: -1, metric: 'top' },
      { id: 'accel', label: 'Fastest 0–100 km/h', key: v => specNum.accel(specOf(v)), dir: 1, metric: 'accel' },
      { id: 'weight', label: 'Lowest weight', key: v => specNum.weight(specOf(v)), dir: 1, metric: 'weight' },
      { id: 'cc', label: 'Largest displacement', key: v => specNum.cc(specOf(v)), dir: -1, metric: 'cc' } ] }
  ];
  const SORT_BY_ID = Object.fromEntries(SORTS.flatMap(g => g.items.map(i => [i.id, i])));
  // A sort's figure is missing (or not comparable): design studies have none, by definition.
  const sortKey = (s, v) => (specOf(v) && specOf(v).basis === 'fictional' && s.metric) ? null : s.key(v);
  function sortVehicles(list, id) {
    const s = SORT_BY_ID[id];
    if (!s || id === 'class') return { ranked: list, missing: [] };
    if (s.cmp) return { ranked: [...list].sort(s.cmp), missing: [] };
    const ranked = [], missing = [];
    for (const v of list) (sortKey(s, v) == null ? missing : ranked).push(v);
    ranked.sort((a, b) => (sortKey(s, a) - sortKey(s, b)) * s.dir || byIdentity(a, b));
    missing.sort(byIdentity);
    return { ranked, missing };
  }
  function homeVehicles() {
    const list = VEHICLES.filter(v => matches(v, home.filter, home.query));
    const { ranked, missing } = sortVehicles(list, home.sort);
    return [...ranked, ...missing];
  }

  function setCardImage(box, url) {
    let img = box.querySelector('img');
    if (!img) {
      img = document.createElement('img');
      img.alt = ''; img.decoding = 'async'; img.loading = 'lazy'; img.draggable = false;
      img.addEventListener('load', () => img.classList.add('loaded'));
      box.replaceChildren(img);
      box.classList.remove('empty');
    }
    img.src = url;
    if (img.complete && img.naturalWidth) img.classList.add('loaded');
  }

  // Card spec line: power · top speed, or — while sorting by a figure — that figure first.
  function cardSpecs(v) {
    const s = specOf(v);
    const brief = specBrief(s, 2);
    const sort = SORT_BY_ID[home.sort];
    if (!s || !sort || !sort.metric || sort.metric === 'power' || sort.metric === 'top' || s.basis === 'fictional') return brief;
    let lead = null;
    if (sort.metric === 'torque') { const t = torqueVal(s); if (t) lead = ['Torque', valText(t), t]; }
    if (sort.metric === 'accel' && s.zero_100 != null) { const o = { v: nf(s.zero_100, Math.max(1, decimals(s.zero_100))), u: 's', q: s.zero_100_q || '' }; lead = ['0–100', '0–100 ' + valText(o), o]; }
    if (sort.metric === 'weight') { const w = massVal(s.weight_kg); if (w) lead = ['Weight', valText(w), w]; }
    if (sort.metric === 'cc' && s.displacement_cc != null) { const o = { v: nf(s.displacement_cc), u: 'cc' }; lead = ['Displacement', valText(o), o]; }
    return lead ? [lead, ...brief.slice(0, 1)] : brief;
  }

  function cardEl(v) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'card' + (isAvailable(v) ? '' : ' missing') + (state.entry && state.entry.file === v.file ? ' current' : '');
    b.dataset.file = v.file;
    b.title = `${v.make} ${v.name}`;
    const box = document.createElement('span'); box.className = 'card-img empty';
    box.textContent = v.make.charAt(0);
    if (state.thumbs[v.file]) setCardImage(box, state.thumbs[v.file]);
    const info = document.createElement('span'); info.className = 'card-info';
    const mk = document.createElement('small'); mk.className = 'card-make'; mk.textContent = v.make;
    const nm = document.createElement('b'); nm.className = 'card-name'; nm.textContent = v.name;
    const meta = document.createElement('span'); meta.className = 'card-meta';
    if (v.year) { const y = document.createElement('span'); y.className = 'yr'; y.textContent = v.year; meta.appendChild(y); }
    const tag = document.createElement('span'); tag.className = 'tag'; tag.textContent = CLASS_BY_ID[v.cls].label;
    meta.appendChild(tag);
    info.append(mk, nm, meta);
    const brief = cardSpecs(v);
    if (!brief.length) {
      const sl = document.createElement('span'); sl.className = 'card-spec none';
      const fic = specOf(v) && specOf(v).basis === 'fictional';
      sl.textContent = fic ? 'Design study' : 'Specs not published';
      sl.title = fic ? NA : NP;
      info.appendChild(sl);
    }
    if (brief.length) {
      const sl = document.createElement('span'); sl.className = 'card-spec';
      sl.textContent = brief.map(x => x[1]).join('  ·  ');
      const tips = [];
      if (brief.some(x => x[2].conv)) tips.push('≈ converted from the published figure');
      if (specOf(v).basis === 'claimed') { sl.textContent += '  ·  claimed'; tips.push('Manufacturer claim, not independently verified'); }
      if (tips.length) sl.title = tips.join('. ');
      info.appendChild(sl);
    }
    b.append(box, info, favSpan(favs.has(v.file)));
    return b;
  }

  function renderHome() {
    home.dirty = false;
    const items = homeVehicles();
    const grouped = home.filter === 'all' && !home.query.trim() && home.sort === 'class';
    const frag = document.createDocumentFragment();
    const section = (title, count, cls = '') => {
      const sec = document.createElement('section'); sec.className = 'home-sec ' + cls;
      if (title) {
        const h = document.createElement('h2'); h.textContent = title;
        const c = document.createElement('small'); c.textContent = count;
        h.appendChild(c); sec.appendChild(h);
      }
      const grid = document.createElement('div'); grid.className = 'cards';
      sec.appendChild(grid); frag.appendChild(sec);
      return grid;
    };
    if (grouped) {
      const rec = recent.map(f => VEHICLES.find(v => v.file === f)).filter(v => v && isAvailable(v)).slice(0, 6);
      if (rec.length) { const grid = section('Recently viewed', rec.length, 'recent'); rec.forEach(v => grid.appendChild(cardEl(v))); }
      for (const c of CLASSES) {
        const inClass = items.filter(v => v.cls === c.id);
        if (!inClass.length) continue;
        const grid = section(c.label, inClass.length);
        inClass.forEach(v => grid.appendChild(cardEl(v)));
      }
    } else {
      const title = home.filter === 'fav' ? 'Your favourites' : null;
      const sort = SORT_BY_ID[home.sort];
      const { ranked, missing } = sortVehicles(VEHICLES.filter(v => matches(v, home.filter, home.query)), home.sort);
      if (sort && sort.metric && missing.length) {
        if (ranked.length) { const grid = section(title || sort.label, ranked.length); ranked.forEach(v => grid.appendChild(cardEl(v))); }
        const grid = section('No published figure', missing.length, 'unranked');
        missing.forEach(v => grid.appendChild(cardEl(v)));
      } else {
        const grid = section(title, items.length);
        items.forEach(v => grid.appendChild(cardEl(v)));
      }
    }
    homeGrid.replaceChildren(frag);
    const hasFilters = home.filter !== 'all' || home.query.trim() !== '' || home.sort !== 'class';
    $('#home-clear-filters').hidden = !hasFilters;
    $('#home-empty').hidden = items.length > 0;
    $('#home-empty-text').textContent = home.filter === 'fav' && !home.query ? 'No favourites yet — select the heart icon on any vehicle.' : 'No vehicles match your search.';
    $('#home-count').textContent = items.length === VEHICLES.length ? `${VEHICLES.length} vehicles` : `${items.length} of ${VEHICLES.length}`;
    const navFav = $('#nav-favourites'), navCol = $('#nav-collection'), navExp = $('#nav-explore');
    if (navFav && navCol && navExp) {
      const isFav = home.filter === 'fav';
      const isFiltered = !isFav && (home.filter !== 'all' || home.query.trim() !== '' || home.sort !== 'class');
      navFav.classList.toggle('active', isFav);
      navCol.classList.toggle('active', isFiltered);
      navExp.classList.toggle('active', !isFav && !isFiltered);
    }
  }

  function buildHomeChips() {
    buildChipBar($('#home-chips'), () => home.filter, id => {
      home.filter = id;
      buildHomeChips();
      renderHome();
      homeEl.scrollTo({ top: Math.min(homeEl.scrollTop, $('#home-toolbar').offsetTop), behavior: 'instant' });
    });
  }

  // ---- featured showcase (hero) ------------------------------------------------
  const FEATURED = ['2026_bugatti_tourbillon.glb', '2020_lamborghini_sian_fkp_37_ad_personam.glb', '2020_koenigsegg_jesko.glb', '2014_ferrari_laferrari.glb',
    '2021_mclaren_sabre.glb', '2025_pagani_huayra_r_evo_roadster.glb', '2026_aston_martin_valhalla.glb', '2023_porsche_mission_x_concept.glb', '2022_bmw_m4_gt3.glb'];
  const feature = { list: [], i: 0 };
  const featureEl = $('#feature');

  function showFeature(i, instant = false) {
    const v = feature.list[i];
    if (!v) return;
    feature.i = i;
    const apply = () => {
      $('#feature-img').src = state.thumbs[v.file];
      $('#feature-make').textContent = v.make;
      $('#feature-name').textContent = v.name;
      $('#feature-meta').textContent = [v.year, CLASS_BY_ID[v.cls].label].filter(Boolean).join('  ·  ');
      const fs = $('#feature-specs'), sp = specOf(v), hi = specBrief(sp, 4).filter(x => x[0] !== 'Torque').slice(0, 3);
      fs.replaceChildren(...hi.map(([k, , o]) => { const d = mk('span', 'fspec'); d.append(mk('small', null, k), valNode(o)); return d; }));
      fs.hidden = !hi.length;
      $('#feature-dots').querySelectorAll('button').forEach((b, k) => { b.classList.toggle('on', k === i); b.setAttribute('aria-selected', String(k === i)); });
      featureEl.classList.remove('swap');
    };
    if (instant) apply();
    else { featureEl.classList.add('swap'); setTimeout(apply, 320); }
  }
  function buildFeature() {
    feature.list = FEATURED.map(f => VEHICLES.find(v => v.file === f)).filter(v => v && state.thumbs[v.file]);
    featureEl.hidden = !feature.list.length;                // no thumbnails -> no showcase
    if (!feature.list.length) return;
    const dots = $('#feature-dots');
    feature.list.forEach((v, idx) => {
      const b = document.createElement('button');
      b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-label', `${v.make} ${v.name}`);
      b.addEventListener('click', () => showFeature(idx));
      dots.appendChild(b);
    });
    feature.i = Math.floor(Math.random() * feature.list.length);   // a different one first each visit
    showFeature(feature.i, true);                                  // no autoplay: the hero only changes when the visitor chooses
    $('#feature-card').addEventListener('click', () => go(vehicleHash(feature.list[feature.i])));
  }

  function countUp(el, to, ms = 1000) {
    const t0 = performance.now();
    const tick = now => {
      const k = Math.min(1, (now - t0) / ms);
      el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3)));
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  function updateHomeNotice() {
    const n = $('#home-notice');
    if (state.localFiles) {
      const have = VEHICLES.filter(isAvailable).length;
      n.hidden = have === VEHICLES.length;
      $('#home-notice-text').textContent = `${have} of ${VEHICLES.length} models found in the linked folder. Cards that are dimmed have no matching .glb.`;
    } else {
      n.hidden = !IS_FILE;
      $('#home-notice-text').textContent = 'This page was opened straight from disk, so browsers block reading the models until you link the folder that contains the .glb files. Thumbnails work without it.';
    }
    if (!GL_OK) {
      n.hidden = false;
      $('#home-notice-text').textContent = 'WebGL is unavailable in this browser, so the 3D viewer is switched off. The collection, search, sorting and published specifications all still work.';
    }
    $('#home-folder').hidden = !GL_OK;
  }

  function showHome() {
    state.mode = 'home';
    document.body.classList.add('mode-home');
    document.body.classList.remove('mode-viewer', 'side-open', 'ui-hidden');
    document.title = 'AUTOSPHERE — An immersive automotive collection';
    if (!home.built) { buildHomeChips(); renderHome(); home.built = true; }
    else if (home.dirty) renderHome();
    else homeGrid.querySelectorAll('.card.current').forEach(c => c.classList.remove('current'));
    if (state.entry) {
      homeGrid.querySelectorAll(`.card[data-file="${CSS.escape(state.entry.file)}"]`).forEach(c => c.classList.add('current'));
    }
    updateHomeNotice();
  }

  function showViewer(entry) {
    state.mode = 'viewer';
    document.body.classList.remove('mode-home');
    document.body.classList.add('mode-viewer');
    resize();                                   // the stage was hidden: refresh its size
    invalidate();
    const loaded = state.pivot && state.last && state.last.file === entry.file;
    if (loaded) { setCurrent(entry); hideLoader(); }
    else loadVehicle(entry);
  }

  function route() {
    let h = '';
    try { h = decodeURIComponent(location.hash.slice(1)); } catch { /* malformed escape -> home */ }
    if (!h || h === 'home') return showHome();
    const entry = h === 'free' ? (state.entry || lastViewed()) : VEHICLES.find(v => v.file.replace(/\.glb$/i, '').toLowerCase() === h.toLowerCase());
    if (!entry) return showHome();
    if (!GL_OK) {                               // no 3D without WebGL: stay on the catalogue and say why
      showHome();
      history.replaceState(null, '', location.pathname + location.search + '#home');
      toast('The 3D viewer needs WebGL, which is unavailable in this browser.');
      return;
    }
    showViewer(entry);
  }

  function lastViewed() {
    return VEHICLES.find(v => v.file === store.get('last', '')) || VEHICLES.find(v => v.file === '2014_ferrari_laferrari.glb') || VEHICLES[0];
  }

  // --- home page events
  window.addEventListener('hashchange', route);
  homeGrid.addEventListener('keydown', favClick);
  homeGrid.addEventListener('click', e => {
    if (favClick(e)) return;
    const c = e.target.closest('.card');
    if (!c) return;
    const v = VEHICLES.find(x => x.file === c.dataset.file);
    if (v) go(vehicleHash(v));
  });
  $('#home-free').addEventListener('click', () => go('#free'));
  $('#hero-studio').addEventListener('click', () => go('#free'));
  $('#hero-go').addEventListener('click', () => $('#home-toolbar').scrollIntoView({ behavior: 'smooth', block: 'start' }));
  // ---- sort menu: a grouped listbox popover ------------------------------------
  const sortBtn = $('#home-sort');
  const sortMenu = $('#sort-menu');
  function buildSortMenu() {
    const frag = document.createDocumentFragment();
    for (const g of SORTS) {
      const grp = document.createElement('div'); grp.className = 'sort-group'; grp.setAttribute('role', 'group');
      const h = document.createElement('div'); h.className = 'sort-group-label'; h.id = 'sortg-' + g.group.toLowerCase(); h.textContent = g.group;
      grp.setAttribute('aria-labelledby', h.id);
      grp.appendChild(h);
      for (const it of g.items) {
        const o = document.createElement('div');
        o.className = 'sort-opt'; o.id = 'sort-' + it.id; o.dataset.sort = it.id;
        o.setAttribute('role', 'option'); o.tabIndex = -1;
        const l = document.createElement('span'); l.textContent = it.label; o.appendChild(l);
        if (it.metric) { const n = VEHICLES.filter(v => sortKey(it, v) != null).length; const c = document.createElement('small'); c.textContent = n; c.title = `${n} vehicles have this figure`; o.appendChild(c); }
        else if (it.hint) { const c = document.createElement('small'); c.textContent = it.hint; o.appendChild(c); }
        o.addEventListener('click', () => { setSort(it.id); closeSortMenu(true); });
        grp.appendChild(o);
      }
      frag.appendChild(grp);
    }
    const reset = document.createElement('button');
    reset.type = 'button'; reset.className = 'sort-reset'; reset.id = 'sort-reset'; reset.textContent = 'Reset sorting';
    reset.addEventListener('click', () => { setSort('class'); closeSortMenu(true); });
    frag.appendChild(reset);
    sortMenu.replaceChildren(frag);
  }
  function syncSortUI() {
    const s = SORT_BY_ID[home.sort] || SORT_BY_ID.class;
    $('#sort-current').textContent = s.id === 'class' ? 'Collection' : s.label;
    sortBtn.classList.toggle('on', s.id !== 'class');
    sortMenu.querySelectorAll('.sort-opt').forEach(o => o.setAttribute('aria-selected', String(o.dataset.sort === s.id)));
    const r = $('#sort-reset'); if (r) r.hidden = s.id === 'class';
  }
  function setSort(id) {
    home.sort = SORT_BY_ID[id] ? id : 'class';
    store.set('sort', home.sort);
    syncSortUI();
    renderHome();
  }
  const sortOpts = () => [...sortMenu.querySelectorAll('.sort-opt'), ...(($('#sort-reset') && !$('#sort-reset').hidden) ? [$('#sort-reset')] : [])];
  function openSortMenu() {
    sortMenu.hidden = false;
    sortBtn.setAttribute('aria-expanded', 'true');
    const sel = sortMenu.querySelector('.sort-opt[aria-selected="true"]') || sortOpts()[0];
    sel.focus({ preventScroll: true });
    sel.scrollIntoView({ block: 'nearest' });
  }
  function closeSortMenu(returnFocus = false) {
    if (sortMenu.hidden) return;
    sortMenu.hidden = true;
    sortBtn.setAttribute('aria-expanded', 'false');
    if (returnFocus) sortBtn.focus({ preventScroll: true });
  }
  sortBtn.addEventListener('click', () => (sortMenu.hidden ? openSortMenu() : closeSortMenu()));
  sortBtn.addEventListener('keydown', e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); openSortMenu(); } });
  sortMenu.addEventListener('keydown', e => {
    const opts = sortOpts();
    const i = opts.indexOf(document.activeElement);
    const j = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: opts.length - 1 }[e.key];
    if (j != null) { e.preventDefault(); opts[Math.max(0, Math.min(opts.length - 1, j))].focus(); return; }
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (i >= 0) opts[i].click(); return; }
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeSortMenu(true); return; }
    if (e.key === 'Tab') closeSortMenu(false);
  });
  document.addEventListener('pointerdown', e => { if (!sortMenu.hidden && !e.target.closest('.sortbox')) closeSortMenu(); });
  buildSortMenu();
  home.sort = SORT_BY_ID[store.get('sort', 'class')] ? store.get('sort', 'class') : 'class';
  syncSortUI();

  const homeSearch = $('#home-search');
  const homeSearchClear = $('#home-search-clear');
  function resetHomeFilters() {
    home.filter = 'all';
    home.query = '';
    home.sort = 'class';
    store.set('sort', 'class');
    syncSortUI();
    homeSearch.value = '';
    if (homeSearchClear) homeSearchClear.hidden = true;
    buildHomeChips();
    renderHome();
  }
  $('#home-clear-filters').addEventListener('click', resetHomeFilters);
  $('#home-empty-reset').addEventListener('click', resetHomeFilters);
  const showFavourites = () => { home.filter = 'fav'; buildHomeChips(); renderHome(); $('#home-toolbar').scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  const showCollection = () => {
    if (home.filter === 'fav') { home.filter = 'all'; buildHomeChips(); renderHome(); }
    $('#home-toolbar').scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  $('#nav-favourites').addEventListener('click', showFavourites);
  $('#nav-collection').addEventListener('click', e => {
    e.preventDefault();
    showCollection();
    $('#nav-explore').classList.remove('active');
    $('#nav-collection').classList.add('active');
  });
  $('#nav-explore').addEventListener('click', e => {
    e.preventDefault();
    homeEl.scrollTo({ top: 0, behavior: 'smooth' });
    if (home.filter === 'fav') { home.filter = 'all'; buildHomeChips(); renderHome(); }
    $('#nav-explore').classList.add('active');
    $('#nav-collection').classList.remove('active');
    $('#nav-favourites').classList.remove('active');
  });

  // compact menu for tablets / phones
  const menuBtn = $('#nav-menu-btn'), mobileNav = $('#mobile-nav');
  function toggleMobileNav(show = mobileNav.hidden) {
    mobileNav.hidden = !show;
    menuBtn.setAttribute('aria-expanded', String(show));
    menuBtn.setAttribute('aria-label', show ? 'Close menu' : 'Open menu');
    menuBtn.querySelector('use').setAttribute('href', show ? '#i-close' : '#i-menu');
  }
  menuBtn.addEventListener('click', () => toggleMobileNav());
  mobileNav.addEventListener('click', e => {
    const b = e.target.closest('button[data-nav]');
    if (!b) return;
    toggleMobileNav(false);
    ({ explore: () => homeEl.scrollTo({ top: 0, behavior: 'smooth' }), collection: showCollection, favourites: showFavourites, studio: () => go('#free') })[b.dataset.nav]();
  });
  document.addEventListener('pointerdown', e => { if (!mobileNav.hidden && !e.target.closest('.home-top')) toggleMobileNav(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !mobileNav.hidden) { toggleMobileNav(false); menuBtn.focus(); } });
  homeSearch.addEventListener('input', () => {
    home.query = homeSearch.value;
    if (homeSearchClear) homeSearchClear.hidden = !homeSearch.value;
    renderHome();
  });
  if (homeSearchClear) {
    homeSearchClear.addEventListener('click', () => {
      homeSearch.value = ''; home.query = ''; homeSearchClear.hidden = true; renderHome(); homeSearch.focus();
    });
  }
  homeSearch.addEventListener('keydown', e => {
    if (e.key === 'Escape') { homeSearch.value = ''; home.query = ''; if (homeSearchClear) homeSearchClear.hidden = true; renderHome(); homeSearch.blur(); }
    if (e.key === 'Enter') { const first = homeVehicles().find(isAvailable); if (first) go(vehicleHash(first)); }
  });
  $('#btn-home').addEventListener('click', () => go('#home'));
  $('#btn-home-hud').addEventListener('click', () => go('#home'));

  /* ---------------------------------------------------------
   * 10. Boot
   * ------------------------------------------------------- */
  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    if (state.mode !== 'viewer') return;               // the gallery is plain DOM: no 3D work while it's showing
    if (state.mixer) { state.mixer.update(dt); needsRender = true; }
    if (tween) stepTween(now);
    const moved = controls.update(dt);
    if (needsRender || moved || tween) {
      needsRender = false;
      renderer.render(scene, camera);
    }
  }

  function boot() {
    buildChips();
    buildEnvGrid();
    initPanelTabs();
    buildSwatches();
    $('#count').textContent = VEHICLES.length;
    $('#count').title = `${VEHICLES.length} vehicles`;
    $('#stat-vehicles').textContent = VEHICLES.length;
    $('#stat-classes').textContent = CLASSES.length;
    $('#stat-models').textContent = VEHICLES.filter(isAvailable).length;
    setTheme(state.theme);
    syncFavUI();
    buildFeature();
    $('#chk-floor').checked = state.floor;
    setPanelOpen(!mqMobile.matches && store.get('panel', false) === true, { persist: false });   // closed unless the user left it open on desktop
    setSidebarCollapsed(!mqMobile.matches && store.get('sideCollapsed', false) === true, { persist: false });
    syncSidebarState();
    $('#btn-rotate').setAttribute('aria-pressed', String(state.autoRotate));
    setExposure(state.exposure);
    setFov(state.fov, { persist: false });
    setSpin(state.spin, { persist: false });
    renderList();
    resize();
    setEnv(state.env);
    renderInfo();
    refreshPaintUI();
    document.querySelectorAll('.units [data-units]').forEach(b => b.addEventListener('click', () => setUnits(b.dataset.units)));
    setUnits(units, false);
    onUnitsChange = () => { home.dirty = true; if (state.mode === 'home') renderHome(); };

    state.entry = lastViewed();                   // what "Free roam" opens, and the ring on the home grid
    hideLoader();
    requestAnimationFrame(frame);
    if (REGEN && GL_OK) { if (!location.hash || location.hash === '#home') location.hash = '#free'; initRegen(); }
    route();                                      // no hash -> home page; #<vehicle> -> straight into the viewer
    if (/[?&]speccheck\b/.test(location.search)) runSpecCheck();
  }

  // Small surface for debugging / automated checks.
  window.__showroom = {
    THREE, renderer, scene, camera, controls, state, VEHICLES, home,
    load: file => { if (state.mode !== 'viewer') { state.mode = 'viewer'; document.body.classList.replace('mode-home', 'mode-viewer'); resize(); } return loadVehicle(VEHICLES.find(v => v.file === file)); },
    go, route, perfFour, orbit, setFov, setSpin, setEnv, cycleEnv, setLightRotation, setReflect, renderEnvPreview, envCache, envPreviews, ENVS, setView, setUnits, runSpecCheck, SPECS, specNum, applyPaint, resetPaint, captureThumb, renderThumb, regenOne, thumbStem, thumbsManifest,
    memory: () => ({ ...renderer.info.memory })
  };
  window.__autosphere = window.__showroom;

  boot();
})();
