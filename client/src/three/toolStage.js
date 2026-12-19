// The 3D work-area tools of the marketing site (its assets/js/gl.js), as a module for the app.
// One canvas is laid over a grid of tiles; every [data-tool="slug"] child gets its own small object,
// drawn where that tile's .area__stage is. Nothing here loads until a page asks for it
// (see useToolStage.js), so the app pays for Three.js only on the screen that shows the tools.

import {
  WebGLRenderer, Scene, PMREMGenerator, NeutralToneMapping, OrthographicCamera, DirectionalLight,
  Group, Mesh, Vector2, Vector3, MeshStandardMaterial,
  CylinderGeometry, SphereGeometry, TorusGeometry, CapsuleGeometry, TubeGeometry, CatmullRomCurve3,
  ExtrudeGeometry, LatheGeometry, ConeGeometry, Shape, Path,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const TAU = Math.PI * 2;
const damp = (cur, target, k, dt) => cur + (target - cur) * (1 - Math.exp(-k * dt));
// the largest side a drawing buffer is given, in device pixels: every phone in use can hold it
const MAX_SIDE = 4096;

// ── the twelve tools, one per service category ──────────────────────────────
function makeKit() {
  const M = (color, o = {}) => new MeshStandardMaterial({ color, roughness: 0.5, metalness: 0, ...o });
  const m = {
    green: M(0x1b4c40, { roughness: 0.42 }), orange: M(0xff6a14, { roughness: 0.45 }), bone: M(0xf0eadb, { roughness: 0.62 }),
    steel: M(0xcfd5d3, { roughness: 0.26, metalness: 0.88 }), wood: M(0xdcab6e, { roughness: 0.72 }), dark: M(0x1d2b27, { roughness: 0.62 }),
    leaf: M(0x2f8a5f, { roughness: 0.55 }), water: M(0x9fd8e8, { roughness: 0.06, metalness: 0.1 }),
    glass: M(0xfff1d6, { roughness: 0.14, emissive: 0xffa033, emissiveIntensity: 0 }),
  };
  const mesh = (g, mat) => new Mesh(g, mat);
  const cyl = (rt, rb, h, mat, seg = 28) => mesh(new CylinderGeometry(rt, rb, h, seg), mat);
  const box = (w, h, d, mat, r = 0.03) => mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3)), mat);
  const sph = (r, mat) => mesh(new SphereGeometry(r, 28, 20), mat);
  const tor = (R, r, mat, arcLen = TAU) => mesh(new TorusGeometry(R, r, 16, 56, arcLen), mat);
  const cap = (r, len, mat) => mesh(new CapsuleGeometry(r, len, 8, 20), mat);
  const tube = (pts, r, mat) => mesh(new TubeGeometry(new CatmullRomCurve3(pts.map((p) => new Vector3(...p)), false, 'catmullrom', 0.4), 48, r, 14, false), mat);
  const at = (o, x, y, z = 0) => { o.position.set(x, y, z); return o; };
  const rot = (o, x, y, z) => { o.rotation.set(x, y, z); return o; };
  const grp = (...kids) => { const g = new Group(); kids.forEach((k) => g.add(k)); return g; };
  const ext = (shape, depth, mat, bevel = 0) => {
    const g = new ExtrudeGeometry(shape, bevel
      ? { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 3, curveSegments: 10 }
      : { depth, bevelEnabled: false, curveSegments: 10 });
    g.translate(0, 0, -depth / 2);
    return mesh(g, mat);
  };
  const rrect = (S, x0, y0, x1, y1, r) => {
    S.moveTo(x0 + r, y0); S.lineTo(x1 - r, y0); S.quadraticCurveTo(x1, y0, x1, y0 + r); S.lineTo(x1, y1 - r);
    S.quadraticCurveTo(x1, y1, x1 - r, y1); S.lineTo(x0 + r, y1); S.quadraticCurveTo(x0, y1, x0, y1 - r); S.lineTo(x0, y0 + r);
    S.quadraticCurveTo(x0, y0, x0 + r, y0);
    return S;
  };
  // base: the angle the tool rests at. act(t, a, dt): what it does as it wakes (a runs 0 to 1). k: its size.
  const out = (inner, base, act, k = 1) => { const g = grp(inner); g.userData = { base, act, k }; return g; };

  const tools = {
    canalizacao() {
      const handle = grp(at(cyl(0.03, 0.03, 0.1, m.steel), 0, 0.05, 0), at(rot(cap(0.034, 0.24, m.orange), 0, 0, Math.PI / 2), 0, 0.11, 0), at(rot(cap(0.034, 0.24, m.orange), Math.PI / 2, 0, 0), 0, 0.11, 0));
      at(handle, 0, 0.12, 0);
      const drop = at(sph(0.042, m.water), 0.375, -0.3, 0);
      const g = grp(
        at(cyl(0.17, 0.19, 0.09, m.steel), 0, -0.41, 0), at(cyl(0.085, 0.09, 0.5, m.steel), 0, -0.13, 0), at(sph(0.086, m.steel), 0, 0.12, 0),
        tube([[0.02, -0.02, 0], [0.2, 0.03, 0], [0.34, -0.01, 0], [0.375, -0.13, 0]], 0.056, m.steel), at(cyl(0.064, 0.064, 0.05, m.steel), 0.375, -0.15, 0), handle, drop);
      return out(g, [0.22, -0.5, 0], (t, a) => {
        handle.rotation.y = a * 1.3;
        // the drop swells at the spout, falls, and is gone before it reaches the base
        const p = a > 0.02 ? (t * 1.2) % 1 : 0;
        const s = a > 0.02 ? Math.min(1, p * 5) * Math.min(1, (1 - p) * 8) : 0.6;
        drop.position.y = -0.235 - p * p * 0.34;
        drop.scale.set(s, s * 1.4, s);
      });
    },
    eletricidade() {
      const profile = [[0, 0.44], [0.1, 0.43], [0.2, 0.38], [0.28, 0.28], [0.31, 0.16], [0.29, 0.04], [0.23, -0.08], [0.17, -0.17], [0.15, -0.24]].map(([x, y]) => new Vector2(x, y));
      const glass = mesh(new LatheGeometry(profile, 40), m.glass);
      const g = grp(glass, at(cyl(0.15, 0.14, 0.2, m.steel), 0, -0.34, 0), at(rot(tor(0.148, 0.018, m.steel), Math.PI / 2, 0, 0), 0, -0.29, 0),
        at(rot(tor(0.146, 0.018, m.steel), Math.PI / 2, 0, 0), 0, -0.35, 0), at(rot(tor(0.142, 0.018, m.steel), Math.PI / 2, 0, 0), 0, -0.41, 0), at(cyl(0.07, 0.05, 0.05, m.dark), 0, -0.465, 0));
      return out(g, [0.16, 0, 0.14], (t, a) => { m.glass.emissiveIntensity = a * (1.7 + Math.sin(t * 9) * 0.06); });
    },
    carpintaria() {
      const S = new Shape();
      S.moveTo(-0.52, 0); S.lineTo(0.16, 0.13); S.lineTo(0.16, -0.13);
      const n = 15, span = 0.68;
      for (let i = 1; i <= n; i++) { const x = 0.16 - span * i / n, y = -0.13 + 0.075 * i / n; S.lineTo(x + span / n / 2, y - 0.032); S.lineTo(x, y); }
      S.closePath();
      const H = rrect(new Shape(), 0.12, -0.2, 0.5, 0.18, 0.07);
      H.holes.push(rrect(new Path(), 0.24, -0.1, 0.39, 0.08, 0.045));
      const saw = grp(ext(S, 0.014, m.steel), ext(H, 0.07, m.orange, 0.014));
      saw.rotation.z = -0.38;
      return out(grp(saw), [0.12, -0.32, 0], (t, a) => { const s = Math.sin(t * 8) * 0.07 * a; saw.position.set(Math.cos(-0.38) * s, Math.sin(-0.38) * s, 0); });
    },
    pintura() {
      const roll = grp(rot(cyl(0.11, 0.11, 0.54, m.orange, 32), 0, 0, Math.PI / 2), at(rot(cyl(0.075, 0.075, 0.58, m.bone), 0, 0, Math.PI / 2), 0, 0, 0));
      at(roll, -0.04, 0.27, 0);
      const g = grp(roll, tube([[0.25, 0.27, 0], [0.37, 0.27, 0], [0.4, 0.22, 0], [0.4, 0.06, 0], [0.36, 0.02, 0], [0.02, 0.02, 0], [0, -0.02, 0], [0, -0.1, 0]], 0.022, m.steel),
        at(cap(0.055, 0.26, m.green), 0, -0.27, 0), at(cyl(0.06, 0.06, 0.04, m.dark), 0, -0.1, 0));
      return out(g, [0.16, -0.5, -0.1], (t, a, dt) => { roll.rotation.x += dt * 7 * a; g.position.y = Math.sin(t * 4.5) * 0.045 * a; });
    },
    montagem() {
      const drv = grp(at(cap(0.088, 0.24, m.orange), 0, 0.3, 0), at(cyl(0.05, 0.06, 0.07, m.dark), 0, 0.1, 0), at(cyl(0.024, 0.024, 0.46, m.steel), 0, -0.16, 0), at(box(0.066, 0.08, 0.014, m.steel, 0.004), 0, -0.42, 0));
      const tilt = grp(drv);
      tilt.rotation.z = 0.72;
      return out(tilt, [0.14, -0.3, 0], (t, a, dt) => { drv.rotation.y += dt * 6.5 * a; });
    },
    jardim() {
      const pot = mesh(new LatheGeometry([[0, -0.44], [0.17, -0.44], [0.26, -0.1], [0.3, -0.1], [0.3, -0.02], [0.24, -0.02], [0.235, -0.06], [0, -0.06]].map(([x, y]) => new Vector2(x, y)), 40), m.orange);
      const leaf = (len, x, y, rz) => { const l = at(sph(1, m.leaf), len, 0, 0); l.scale.set(len, len * 0.2, len * 0.52); const p = at(grp(l), x, y, 0); p.rotation.z = rz; p.userData.rz = rz; return p; };
      const leaves = [leaf(0.17, 0.01, 0.12, Math.PI - 0.5), leaf(0.19, 0.0, 0.22, 0.45), leaf(0.13, 0, 0.35, 1.35)];
      const g = grp(pot, at(cyl(0.236, 0.236, 0.02, m.dark), 0, -0.065, 0), tube([[0, -0.06, 0], [0.02, 0.1, 0], [-0.01, 0.24, 0], [0, 0.36, 0]], 0.02, m.leaf), ...leaves);
      return out(g, [0.3, -0.4, 0], (t, a) => { leaves.forEach((p, i) => { p.rotation.z = p.userData.rz + Math.sin(t * 3 + i * 1.7) * 0.16 * a; p.scale.setScalar(1 + 0.16 * a); }); });
    },
    reparacoes() {
      const sw = grp(at(cyl(0.04, 0.048, 0.72, m.wood), 0, 0.3, 0), at(cyl(0.056, 0.056, 0.26, m.orange), 0, 0.07, 0), at(box(0.3, 0.14, 0.14, m.steel, 0.03), 0, 0.68, 0),
        at(rot(cyl(0.082, 0.082, 0.07, m.steel), 0, 0, Math.PI / 2), 0.18, 0.68, 0), at(rot(box(0.18, 0.05, 0.12, m.steel, 0.02), 0, 0, -0.5), -0.2, 0.72, 0));
      at(sw, 0.16, -0.4, 0);
      sw.rotation.z = 0.5;
      return out(grp(sw), [0.14, -0.35, 0], (t, a) => { sw.rotation.z = 0.5 - Math.max(0, Math.sin(t * 8.5)) * 0.42 * a; });
    },
    instalacao() {
      const spin = grp(at(rot(cyl(0.05, 0.095, 0.14, m.dark), 0, 0, -Math.PI / 2), 0.28, 0, 0), at(rot(cyl(0.02, 0.02, 0.2, m.steel, 6), 0, 0, -Math.PI / 2), 0.44, 0, 0), at(rot(mesh(new ConeGeometry(0.02, 0.05, 6), m.steel), 0, 0, -Math.PI / 2), 0.565, 0, 0));
      at(spin, 0, 0.17, 0);
      const g = grp(at(rot(cap(0.125, 0.3, m.green), 0, 0, Math.PI / 2), -0.02, 0.17, 0), at(rot(cyl(0.1, 0.1, 0.05, m.dark), 0, 0, Math.PI / 2), -0.3, 0.17, 0), spin,
        at(rot(box(0.13, 0.36, 0.115, m.green, 0.04), 0, 0, 0.16), -0.1, -0.1, 0), at(box(0.036, 0.075, 0.05, m.orange, 0.012), -0.005, -0.005, 0), at(box(0.27, 0.1, 0.165, m.orange, 0.03), -0.14, -0.32, 0));
      at(g, -0.06, 0.04, 0);
      return out(grp(g), [0.18, 0.5, 0], (t, a, dt) => { spin.rotation.x += dt * 26 * a; g.position.x = -0.06 + Math.sin(t * 40) * 0.004 * a; });
    },
    manutencao() {
      const needle = grp(at(box(0.03, 0.27, 0.012, m.green, 0.004), 0, 0.1, 0), rot(cyl(0.04, 0.04, 0.03, m.dark), Math.PI / 2, 0, 0));
      at(needle, 0, 0.04, 0.066);
      const g = grp(at(rot(cyl(0.36, 0.36, 0.1, m.bone, 48), Math.PI / 2, 0, 0), 0, 0.04, 0), at(tor(0.36, 0.035, m.steel), 0, 0.04, 0.05), needle,
        at(cyl(0.06, 0.06, 0.12, m.steel), 0, -0.38, 0), at(cyl(0.09, 0.09, 0.05, m.steel, 6), 0, -0.45, 0));
      for (let i = 0; i < 9; i++) {
        const a = 2.09 - (4.18 * i) / 8;
        g.add(at(rot(box(i > 6 ? 0.022 : 0.014, i % 4 ? 0.05 : 0.075, 0.008, i > 6 ? m.orange : m.dark, 0.002), 0, 0, a), Math.sin(-a) * 0.27, 0.04 + Math.cos(a) * 0.27, 0.054));
      }
      return out(g, [0.1, -0.36, 0], (t, a) => { needle.rotation.z = 1.9 - a * 3.0 + Math.sin(t * 6) * 0.07 * a; });
    },
    explicacoes() {
      const book = (w, h, d, mat) => grp(at(box(w - 0.03, h - 0.03, d - 0.03, m.bone, 0.006), 0.008, h / 2, 0), at(box(w, 0.016, d, mat, 0.006), 0, 0.008, 0), at(box(w, 0.016, d, mat, 0.006), 0, h - 0.008, 0), at(box(0.018, h, d, mat, 0.006), -w / 2 + 0.009, h / 2, 0));
      const a = at(book(0.62, 0.13, 0.46, m.green), 0, -0.42, 0);
      const b = at(book(0.5, 0.11, 0.37, m.orange), 0.02, -0.29, 0);
      b.rotation.y = 0.3;
      const pencil = grp(rot(cyl(0.026, 0.026, 0.4, m.wood, 6), 0, 0, Math.PI / 2), at(rot(mesh(new ConeGeometry(0.026, 0.07, 6), m.bone), 0, 0, -Math.PI / 2), 0.235, 0, 0), at(rot(cyl(0.027, 0.027, 0.05, m.steel, 6), 0, 0, Math.PI / 2), -0.215, 0, 0), at(rot(cyl(0.026, 0.026, 0.03, m.green, 6), 0, 0, Math.PI / 2), -0.25, 0, 0));
      at(pencil, 0.0, -0.155, 0.03);
      pencil.rotation.y = -0.45;
      return out(grp(a, b, pencil), [0.44, -0.6, 0], (t, k) => { b.position.y = -0.29 + 0.07 * k; b.rotation.y = 0.3 + 0.55 * k; pencil.position.y = -0.155 + 0.07 * k; pencil.rotation.y = -0.45 - 0.7 * k; }, 1.22);
    },
    mecanica() {
      const wheel = grp(tor(0.3, 0.128, m.dark), rot(cyl(0.21, 0.21, 0.13, m.steel, 40), Math.PI / 2, 0, 0), rot(cyl(0.062, 0.062, 0.17, m.orange), Math.PI / 2, 0, 0));
      for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; wheel.add(at(rot(cyl(0.04, 0.04, 0.136, m.dark), Math.PI / 2, 0, 0), Math.cos(a) * 0.13, Math.sin(a) * 0.13, 0)); }
      return out(grp(wheel), [0.1, -0.58, 0], (t, a, dt) => { wheel.rotation.z -= dt * 5.5 * a; });
    },
    outros() {
      const flap = (side) => { const p = at(grp(at(box(0.3, 0.018, 0.48, m.wood, 0.006), side * -0.15, 0.009, 0)), side * 0.3, 0.06, 0); p.userData.side = side; return p; };
      const fl = [flap(-1), flap(1)];
      const cube = at(box(0.17, 0.17, 0.17, m.orange, 0.03), 0, -0.06, 0);
      const g = grp(at(box(0.6, 0.4, 0.48, m.wood, 0.02), 0, -0.14, 0), at(box(0.56, 0.012, 0.44, m.dark, 0.004), 0, 0.058, 0), at(box(0.11, 0.2, 0.012, m.bone, 0.004), 0, -0.04, 0.241), cube, ...fl);
      return out(g, [0.44, -0.62, 0], (t, a) => { fl.forEach((p) => { p.rotation.z = p.userData.side * -2.1 * a; }); cube.position.y = -0.06 + 0.26 * a; cube.rotation.y = t * 1.2 * a; cube.visible = a > 0.04; }, 1.12);
    },
  };

  return { tools, materials: m };
}

/**
 * Draws the tools over `host`.
 *   host  the element that holds the tiles; its [data-tool] children are the tiles
 *   slot  an empty element laid over the grid; the canvas goes in it
 *   reduce   true under prefers-reduced-motion: a still frame, redrawn only when something changes
 *   onLive   called once the first frame is on screen
 *   onLost   called if the drawing is lost or the stage is disposed, so the flat icons can come back
 * Returns { sync, dispose }. Call sync() after the tiles are added, removed or reordered.
 */
export function createToolStage(host, slot, { reduce = false, onLive, onLost } = {}) {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  slot.appendChild(canvas);

  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 1;

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const env = pmrem.fromScene(room, 0.04);
  scene.environment = env.texture;
  scene.environmentIntensity = 0.62;
  pmrem.dispose();
  if (room.dispose) room.dispose();

  const camera = new OrthographicCamera(0, 1, 0, -1, 0.1, 4000);
  camera.position.z = 2000;
  const key = new DirectionalLight(0xffffff, 1.5);
  key.position.set(-0.6, 1, 0.9);
  scene.add(key);

  const kit = makeKit();
  const built = new Map();   // slug -> its object, built the first time that tile is shown
  let items = [];

  let raf = 0;
  let last = performance.now();
  let disposed = false, dead = false, live = false;
  let visible = false, dirty = true, needsResize = true;
  let w = 0, h = 0;

  const groupFor = (slug) => {
    if (!built.has(slug)) built.set(slug, kit.tools[slug]());
    return built.get(slug);
  };

  const bind = (cell) => {
    const it = { cell, spot: cell.querySelector('.area__stage') || cell, g: groupFor(cell.dataset.tool), h: 0, s: 0, hot: false, ph: 0, size: 0, x: 0, y: 0 };
    const on = () => { it.hot = true; dirty = true; };
    const off = () => { it.hot = false; dirty = true; };
    const enter = (e) => { if (e.pointerType !== 'touch') on(); };
    cell.addEventListener('pointerenter', enter);
    cell.addEventListener('pointerleave', off);
    cell.addEventListener('focus', on);
    cell.addEventListener('blur', off);
    it.unbind = () => {
      cell.removeEventListener('pointerenter', enter);
      cell.removeEventListener('pointerleave', off);
      cell.removeEventListener('focus', on);
      cell.removeEventListener('blur', off);
    };
    return it;
  };

  const measure = () => {
    const base = canvas.getBoundingClientRect();
    for (const it of items) {
      const r = it.spot.getBoundingClientRect();
      it.size = Math.min(r.width, r.height);
      it.x = r.left - base.left + r.width / 2;
      it.y = -(r.top - base.top + r.height / 2);
    }
  };

  // match the objects to the tiles that are in the page now
  const sync = () => {
    if (disposed) return;
    const cells = [...host.querySelectorAll('[data-tool]')].filter((c) => kit.tools[c.dataset.tool]);
    const next = cells.map((cell, i) => {
      const it = items.find((x) => x.cell === cell) || bind(cell);
      it.ph = i * 1.31;
      return it;
    });
    for (const it of items) {
      if (!next.includes(it)) { it.unbind(); scene.remove(it.g); }
    }
    items = next;
    for (const it of items) scene.add(it.g);
    needsResize = true;
    dirty = true;
  };

  const size = () => {
    const cw = canvas.clientWidth, ch = canvas.clientHeight;
    if (!cw || !ch) return false;
    if (cw !== w || ch !== h) {
      w = cw; h = ch;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2, MAX_SIDE / w, MAX_SIDE / h));
      renderer.setSize(w, h, false);
      Object.assign(camera, { left: 0, right: w, top: 0, bottom: -h });
      camera.updateProjectionMatrix();
    }
    measure();
    needsResize = false;
    return true;
  };

  const update = (t, dt) => {
    for (const it of items) {
      const sel = it.cell.getAttribute('aria-pressed') === 'true' || it.cell.hasAttribute('data-on') ? 1 : 0;
      if (reduce) { it.h = it.hot ? 1 : 0; it.s = sel; } else { it.h = damp(it.h, it.hot ? 1 : 0, 9, dt); it.s = damp(it.s, sel, 7, dt); }
      const a = Math.max(it.h, it.s * 0.55);
      const [bx, by, bz] = it.g.userData.base;
      const tt = reduce ? 0 : t;
      it.g.rotation.set(bx + Math.sin(tt * 0.9 + it.ph) * 0.05 - a * 0.08, by + Math.sin(tt * 0.7 + it.ph) * 0.2 + a * 0.3 * Math.sin(tt * 1.9 + it.ph), bz);
      it.g.position.set(it.x, it.y + it.size * (0.02 + a * 0.06 + Math.sin(tt * 1.3 + it.ph) * 0.012), 0);
      it.g.scale.setScalar(it.size * 0.9 * it.g.userData.k * (1 + 0.1 * it.h + 0.06 * it.s));
      it.g.userData.act(reduce ? 0.4 : t, a, reduce ? 0 : dt);
    }
  };

  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; dirty = true; }, { rootMargin: '160px' });
  io.observe(host);
  const ro = new ResizeObserver(() => { needsResize = true; dirty = true; });
  ro.observe(host);
  const mo = new MutationObserver(() => { dirty = true; });
  mo.observe(host, { attributes: true, subtree: true, attributeFilter: ['aria-pressed', 'data-on'] });

  const flat = () => {
    if (!live) return;
    live = false;
    if (onLost) onLost();
  };
  const onContextLost = (e) => {
    e.preventDefault();
    dead = true;
    flat();
  };
  canvas.addEventListener('webglcontextlost', onContextLost);

  // one clock: a single requestAnimationFrame loop, idle while the grid is off screen or the tab is hidden
  const frame = (now) => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.25, (now - last) / 1000);   // a quarter of a second at most, for a tab that was away
    last = now;
    if (dead || !visible || document.hidden) return;
    if (needsResize && !size()) return;
    if (reduce && !dirty) return;
    update(now / 1000, dt);
    renderer.render(scene, camera);
    dirty = false;
    if (!live) { live = true; if (onLive) onLive(); }
  };

  sync();
  raf = requestAnimationFrame(frame);

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(raf);
    io.disconnect();
    ro.disconnect();
    mo.disconnect();
    canvas.removeEventListener('webglcontextlost', onContextLost);
    items.forEach((it) => it.unbind());
    items = [];
    built.forEach((g) => g.traverse((o) => { if (o.geometry) o.geometry.dispose(); }));
    built.clear();
    Object.values(kit.materials).forEach((mat) => mat.dispose());
    env.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
    flat();
  };

  return { sync, dispose };
}
