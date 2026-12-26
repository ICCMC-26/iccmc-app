// FACTORY VIEW — the flow at the real pace. The floor: files in at the scanner's screen, one scanner, a sorter, two roads (direct · via the legal machine), the warehouse.
// Visual layer: Al-Amin's own shapes (the logo's column, the stepped stone, the gold line) on the house of law and the floor.
// Flat style only (the owner's choice after S0). Fake data only. No backend call, no app file touched.
// See _guide/FACTORY-VIEW-PLAN.md.
import * as THREE from 'three';
import { MapControls } from 'three/addons/controls/MapControls.js';

const $ = s => document.querySelector(s);
const canvas = $('#c'), stage = $('#stage'), hud = $('#hud'), labelsEl = $('#labels'), readsEl = $('#reads');
const coarse = matchMedia('(pointer:coarse)').matches;
const clamp = THREE.MathUtils.clamp, rad = THREE.MathUtils.degToRad;

/* ---------- options (the temporary test switches) ---------- */
const saved = (() => { try { return JSON.parse(localStorage.getItem('factory.opt') || localStorage.getItem('factory.s0') || '{}'); } catch (e) { return {}; } })();
// public (owner, 2026-12-23): the test switches are gone — the look is fixed (true isometric · dark · names on · full frame rate); only the data switch stays
const opt = { cam: 'plain', theme: 'light',   // light by default (owner, 2026-12-23)
              fps: '165', names: saved.names === 'off' ? 'off' : 'on',   // names: the one look choice a visitor keeps (its own clean switch)
              data: saved.data === 'live' ? 'live' : 'demo' };
let calm = matchMedia('(prefers-reduced-motion: reduce)').matches;   // reduced motion: the camera jumps instead of gliding
let booting = true;
const keep = () => { try { localStorage.setItem('factory.opt', JSON.stringify(opt)); } catch (e) {} };

/* ---------- renderer ---------- */
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });   // see-through: the page shows Al-Amin's own backdrop
renderer.setPixelRatio(1);                            // the drawing size is set in DEVICE pixels by resize(): exactly the box the page shows it in
// THE BLUR (owner, 2026-12-19, measured): Three.js sized the drawing as clientWidth × dpr, but clientWidth is a rounded
// number — a window 543.2 px tall at 1.25 gave a drawing 678 rows tall shown in a 679-row box, so the browser stretched
// the whole frame by one row and blended every row with its neighbour = everything soft. Now the drawing is exactly the
// device pixels of the box (the browser's own count where it gives one), so no frame is ever stretched.
const DEV = { w: 0, h: 0 };
function devBox(entry) {
  const r = stage.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  // a phone draws at least as finely as a real phone's screen (3×): the machines — the scanner most — keep their detail at phone size
  // (owner, 2026-12-23). A real phone is 3× already, so nothing changes there; a PC is never touched (its own rule below).
  const ph = isPhone(r.width / Math.max(1, r.height), r.width), k = ph ? Math.max(dpr, 3) : dpr;
  DEV.w = Math.round(r.width * k); DEV.h = Math.round(r.height * k);
  const d = entry && entry.devicePixelContentBoxSize && entry.devicePixelContentBoxSize[0];   // the browser's own count settles a half pixel —
  if (!ph && d && Math.abs(d.inlineSize - DEV.w) <= 1 && Math.abs(d.blockSize - DEV.h) <= 1) { DEV.w = d.inlineSize; DEV.h = d.blockSize; }   // only when it agrees (a phone emulator reports a different one)
}   // never draw finer and let the browser shrink it either: that SMOOTHED every flat edge (owner, 2026-12-19: 'blurry, it was not before')
renderer.toneMapping = THREE.NoToneMapping;          // the colour chosen is the colour shown

/* ---------- screens painted at the size they show (owner, 2026-12-19: 'still blurry'). A big picture shrunk by the
   graphics card is soft, so each wall screen is REPAINTED whenever its size on the display changes by more than 8%:
   one canvas pixel per display pixel along each edge, shown as is (no mip-maps, no shrinking). Paint code works in
   fixed units, 1024 wide; the canvas transform maps them to the real size. ---------- */
const SCREENS = [], _frus = new THREE.Frustum(), _pm = new THREE.Matrix4(), _sp = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
function liveScreen(w, h, at, faceX, paint) {           // a screen w×h centred at `at`, on a wall facing +x (faceX) or +z
  const geo = new THREE.PlaneGeometry(w, h); if (faceX) geo.rotateY(Math.PI / 2);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: darker(T.beltTop, 0.35), polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  m.position.set(...at); world.add(m);
  const [x, y, z] = at, ax = faceX ? 0 : w / 2, az = faceX ? w / 2 : 0;
  const sc = { m, w, h, paint, W: 0, H: 0, cv: null, tex: null, dirty: true, L: [1024, 1024 * h / w],
    c: [new THREE.Vector3(x - ax, y - h / 2, z - az), new THREE.Vector3(x + ax, y - h / 2, z + az), new THREE.Vector3(x - ax, y + h / 2, z - az)] };
  SCREENS.push(sc); return sc;
}
function sizeScreens() {
  if (!SCREENS.length || !camera) return;
  const cw = DEV.w / 2, ch = DEV.h / 2;
  camera.updateMatrixWorld(); _pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); _frus.setFromProjectionMatrix(_pm);
  for (const sc of SCREENS) {
    if (sc.tex && !_frus.intersectsObject(sc.m)) continue;   // out of view: keep what it has
    for (let i = 0; i < 3; i++) { _sp[i].copy(sc.c[i]).project(camera); _sp[i].x *= cw; _sp[i].y *= ch; }
    const W = clamp(Math.ceil(Math.hypot(_sp[1].x - _sp[0].x, _sp[1].y - _sp[0].y)), 16, 2048);
    const H = clamp(Math.ceil(Math.hypot(_sp[2].x - _sp[0].x, _sp[2].y - _sp[0].y)), 16, 2048);
    if (sc.hold) continue;                             // walking up to it / away from it: it keeps the picture made for the walk
    const tol = sc.exact ? 0 : 0.08;                   // seen up close as THE page: to the pixel
    if (!sc.dirty && sc.tex && !!sc.texMip === !!sc.mip && Math.abs(W - sc.W) <= sc.W * tol && Math.abs(H - sc.H) <= sc.H * tol) continue;
    repaintScreen(sc, W, H);
  }
}
function repaintScreen(sc, W, H) {
  const tol = sc.exact ? 0 : 0.08;
  if (!sc.cv || !!sc.texMip !== !!sc.mip || Math.abs(W - sc.W) > sc.W * tol || Math.abs(H - sc.H) > sc.H * tol) {   // a new size: a new canvas + texture (a GPU texture keeps its size)
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    tex.generateMipmaps = !!sc.mip;                     // only for a walk: the close-up picture shrinks smoothly while still far
    tex.minFilter = sc.mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; tex.magFilter = THREE.LinearFilter;
    if (sc.tex) sc.tex.dispose();
    sc.cv = cv; sc.tex = tex; sc.W = W; sc.H = H; sc.texMip = !!sc.mip;
    sc.m.material.map = tex; sc.m.material.color.setRGB(1, 1, 1); sc.m.material.needsUpdate = true;
  }
  const g = sc.cv.getContext('2d'); g.setTransform(sc.W / sc.L[0], 0, 0, sc.H / sc.L[1], 0, 0);
  sc.paint(sc, g, sc.L[0], sc.L[1]); sc.tex.needsUpdate = true; sc.dirty = false;
}
if (document.fonts) document.fonts.ready.then(() => SCREENS.forEach(sc => { sc.dirty = true; }));   // repaint once the page's fonts are in
const scene = new THREE.Scene();

/* ---------- the floor plan (world units) ----------
   The camera sits at +x +z. Flow runs toward −x, so it reads right-to-left on screen.
   Far side = −z (tall things live there). Near side = +z (low things only).
   ONE door → ONE belt → ONE scanner → a sorter splits it into two roads:
     road A (near): straight to the warehouse — visas, منح, "save only" passports
     road B (far):  into the legal machine, then on to the warehouse — passports of a new معاملة   */
const FLOOR = { x0: -12.9, x1: 12.1, z0: -7.0, z1: 5.4 };
const ZM = 0.4, ZA = 2.4, ZB = -1.6;                   // the main belt · road A (direct) · road B (legal)
const BW = 1.9, BH = 0.5, SW = 1.5, SY = 0.54;         // belt frame width/height · running surface width/height
const BELT_A = 10.95, BELT_B = -6.7;                    // the belt's head (files appear on it); the roads end inside the warehouse
const DOCK = { x0: 10.5, x1: 11.5, z0: ZM - 1.5, z1: ZM + 1.5, h: 1.0 };            // where files come in (the door block itself is no longer drawn: owner, 2026-12-19)
const GX = 8.2, GH = 1.95, ARM = 0.35;                 // the scanner: arm position, arm height, arm half-thickness
const COL = { z0: ZM - BW / 2 - 0.8, z1: ZM - BW / 2 - 0.1 };                    // its one column, behind the belt
const INTAKE_SCREEN = false;   // the scanner's screen (the intake door) is OFF (owner, 2026-12-25: "the warehouse one is enough"); its code stays, true brings it back
const KIOSK = { x: GX + 0.7 + 0.045, z: (COL.z0 + COL.z1) / 2, w: 0.44, y0: 0.62, y1: 1.5 };   // the intake screen, on the scanner column's face (+x)
// the intake screen's face, ONE layout for both the far picture and the close-up page (owner, 2026-12-19: 'make it consistent'):
// canvas units, 1024 wide; the HTML buttons sit on the same boxes in % of the same face
const KFACE = { sw: KIOSK.w - 0.04, sh: KIOSK.y1 - KIOSK.y0 - 0.04, W: 1024 };
KFACE.H = Math.round(KFACE.W * KFACE.sh / KFACE.sw);
KFACE.title = 0.2; KFACE.bx = 0.14; KFACE.bh = 260; KFACE.t1 = 112; KFACE.t2 = 92; KFACE.line = 6; KFACE.frame = [30, 10];
KFACE.doors = [['emp', 'الموظفون', 0.45], ['dos', 'المعاملات', 0.64]];   // just the two names: no small notes (owner, 2026-12-19)
const SCAN_X = GX + 0.5;                               // a tray stops just in front of the arm, where the camera sees its top
const ARM_BAR = { z0: COL.z1 + 0.12, y0: GH + 0.2, y1: GH + 0.34 }; ARM_BAR.len = ZM + SW / 2 + 0.18 - ARM_BAR.z0;   // the progress bar along the arm
// on a PHONE the scanner stands bigger (owner, 2026-12-23: "the scanner clearer in the phone version"): built SCAN_K times its size about the
// belt's middle under its arm, so it still straddles the same belt; the belt, the trays and every PC view are untouched (SCAN_K = 1 there)
const SCAN_PHONE = 1.35;
let SCAN_K = 1, XF = null;                              // XF: while the scanner is drawn, every corner goes through it
const scanMap = (x, y, z) => [GX + (x - GX) * SCAN_K, y * SCAN_K, ZM + (z - ZM) * SCAN_K];
const scanFlat = (x, y, z) => [GX + (x - GX) * SCAN_K, y, ZM + (z - ZM) * SCAN_K];   // on the belt: wider, not higher
const SEAL_SEG = 48;
const XJ = 3.0, JW = 0.95;                             // the sorter: where the belt splits, and its half-length
const LEGAL = { x0: -3.5, x1: 2.5, z0: -6.0, z1: -3.9, h: 2.5, inX: 0.9, outX: -1.9 };   // the hall behind the columns; passports turn in at inX, folders come out at outX
const LR = { x0: LEGAL.x0 - 0.32, x1: LEGAL.x1 + 0.32, z0: LEGAL.z0 - 0.32, z1: LEGAL.z1 + 0.32 };               // its ring of columns
const LE = { x0: LR.x0 - 0.3, x1: LR.x1 + 0.3, z0: LR.z0 - 0.3, z1: LR.z1 + 0.3, y0: 2.5, y1: 2.88, top: 3.55 };   // the beam over them · the roof ridge
const WH = { x0: -12.2, x1: -6.4, z0: ZB - 1.4, z1: ZA + 1.4, h: 2.7, rise: 0.75 };  // the warehouse: a long, low shed, deep along the roads; both roads go in
const WR = { x0: WH.x0 - 0.15, x1: WH.x1 + 0.15, z0: WH.z0 - 0.2, z1: WH.z1 + 0.2, zm: (WH.z0 + WH.z1) / 2, top: WH.h + WH.rise };   // its roof
const MON = { y: 1.48, z: (ZA + ZB) / 2, w: 1.6, h: 1.0, d: 0.13, b: 0.055, bb: 0.11 };   // the warehouse monitor: a real screen standing out from the wall between the doors (16:10 glass) · depth · bezel · chin
MON.x = WH.x1 + MON.d + 0.004;                          // the glass, on the front of the bezel
const MFACE = { W: 1024, H: 640 };                      // the glass in canvas units: V3, edge to edge (no title, no painted frame)
// on a PHONE the monitor stands upright (owner, 2026-12-26: "make the screen look vertical too ONLY in the phone version, so the transition feels real"):
// a tall glass, so walking up to it lands on a screen shaped like the phone, and V3 opens ON that glass in its own phone layout. PC: the 16:10 original.
const MON_LAND = { y: MON.y, w: MON.w, h: MON.h }, MON_PORT = { y: 1.42, w: 0.62, h: 1.24 };
const IN_DX = 0.33;                                    // a tray has two halves: parcels waiting (+x) · items read (−x)
const BOX = { w: 0.9, h: 0.62, d: 0.9 };
const SPAWN_X = DOCK.x0 - 0.55, EXIT_X = -7.4, T_POP = 0.3;
const SHADOW_K = 0.42;                                 // shadow length per unit of height

/* ---------- colour ---------- */
let T = {};                                            // theme tokens, read at build time
function readTokens() {
  const cs = getComputedStyle(document.documentElement);
  const c = n => new THREE.Color(cs.getPropertyValue(n).trim());
  T = { sky: c('--f-sky'), floor: c('--f-floor'), belt: c('--f-belt'), beltTop: c('--f-belt-top'), slat: c('--f-slat'),
        machine: c('--f-machine'), box: c('--f-box'), lamp: c('--f-lamp'), accent: c('--f-accent'), ok: c('--f-ok'),
        fix: c('--f-fix'), wait: c('--f-wait'), laser: c('--f-laser'), passport: c('--f-passport'), paper: c('--f-paper') };
}
// tones are mixed in screen (sRGB) space, the way a designer would pick them, not in linear light
const _a = { r: 0, g: 0, b: 0 }, _b = { r: 0, g: 0, b: 0 }, SRGB = THREE.SRGBColorSpace;
function blend(c, d, k) {
  c.getRGB(_a, SRGB); d.getRGB(_b, SRGB);
  return new THREE.Color().setRGB(_a.r + (_b.r - _a.r) * k, _a.g + (_b.g - _a.g) * k, _a.b + (_b.b - _a.b) * k, SRGB);
}
const WHITE = new THREE.Color(1, 1, 1), BLACK = new THREE.Color(0, 0, 0);
const lighter = (c, k) => blend(c, WHITE, k), darker = (c, k) => blend(c, BLACK, k);
const alpha = (c, a) => c.getStyle().replace(/^rgb\((.*)\)$/, `rgba($1,${a})`);   // a theme colour, see-through
const topTone = c => lighter(c, 0.10);

/* ---------- building blocks: everything that never moves is baked into two meshes ---------- */
const newBatch = () => ({ p: [], c: [], i: [] });
function fan(B, pts, col) {                            // a flat convex shape, one colour
  const n = B.p.length / 3;
  for (let q of pts) { if (XF) q = XF(q[0], q[1], q[2]); B.p.push(q[0], q[1], q[2]); B.c.push(col.r, col.g, col.b); }
  for (let k = 1; k < pts.length - 1; k++) B.i.push(n, n + k, n + k + 1);
}
let LOOK = null;                                        // while the floor is being built: { S, foot: [], ln: {p, c} }
function solid(B, x0, x1, y0, y1, z0, z1, color) {      // a block: one flat tone per face
  const back = darker(color, 0.34);
  if (LOOK && B === LOOK.S) ((x0, x1, y0, y1, z0, z1) => {   // (the phone's bigger scanner: its shade and lines at its true size)
    const h = y1 - y0, dx = x1 - x0, dz = z1 - z0;
    if (y0 > -0.001 && y0 < 0.02 && h >= 0.1) LOOK.foot.push([x0, x1, z0, z1, h]);   // stands on the floor: it presses a soft shade into it
    if (dx >= 0.2 && dz >= 0.2 && h >= 0.05) {                                          // the isometric line: a lit edge where the top meets the faces you see
      const e = 0.004, L = LOOK.ln, top = lighter(topTone(color), 0.3), up = lighter(color, 0.16);
      const seg = (a, b, c) => { L.p.push(...a, ...b); L.c.push(c.r, c.g, c.b, c.r, c.g, c.b); };
      const run = color === T.belt ? (dx > dz ? 'x' : 'z') : '';   // a belt frame: only its long edge — its ends meet the next piece (no seam lines, 2026-12-23)
      if (run !== 'x') seg([x1 + e, y1 + e, z0], [x1 + e, y1 + e, z1 + e], top);
      if (run !== 'z') seg([x0, y1 + e, z1 + e], [x1 + e, y1 + e, z1 + e], top);
      if (!run) seg([x1 + e, y0, z1 + e], [x1 + e, y1 + e, z1 + e], up);
    }
  })(...(XF ? ((a, b) => [a[0], b[0], a[1], b[1], a[2], b[2]])(XF(x0, y0, z0), XF(x1, y1, z1)) : [x0, x1, y0, y1, z0, z1]));
  fan(B, [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], color);               // +x  lit side
  fan(B, [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], darker(color, 0.22)); // +z  shaded side
  fan(B, [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], topTone(color));      // +y  top
  fan(B, [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], back);                // −x
  fan(B, [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], back);                // −z
}
const rectY = (B, x0, x1, z0, z1, y, col) => fan(B, [[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]], col);   // lying flat
const rectX = (B, x, z0, z1, y0, y1, col) => fan(B, [[x, y0, z1], [x, y0, z0], [x, y1, z0], [x, y1, z1]], col);   // on a wall facing +x
const rectZ = (B, z, x0, x1, y0, y1, col) => fan(B, [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], col);   // on a wall facing +z
function hull(pts) {                                   // convex hull (monotone chain) of [x,z] points
  pts = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const p of pts) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (const p of pts.slice().reverse()) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}
function shadow(B, x0, x1, z0, z1, h, col, y = 0.012) { // the footprint slid along the light = a clean flat shadow
  const sx = -0.30 * SHADOW_K * h, sz = SHADOW_K * h;
  const pts = hull([[x0, z0], [x1, z0], [x1, z1], [x0, z1], [x0 + sx, z0 + sz], [x1 + sx, z0 + sz], [x1 + sx, z1 + sz], [x0 + sx, z1 + sz]]);
  fan(B, pts.map(p => [p[0], y, p[1]]), col);
}
function toGeometry(B) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(B.c, 3));
  g.setIndex(B.i); return g;
}

/* ---------- the isometric finish: contact shade at every foot, lit edges, the board's shadow on the table ---------- */
function isoFinish(K) {
  CORE.length = 0; FIT.slice(12).forEach(p => CORE.push(p));   // the tall tops, plus every standing block's corners
  for (const [x0, x1, z0, z1, h] of K.foot) for (const x of [x0, x1]) for (const z of [z0, z1]) CORE.push(new THREE.Vector3(x, 0, z), new THREE.Vector3(x, h, z));
  // contact shade: a soft dark band round each footprint, darkest at the wall, gone a little way out (corners fade both ways)
  const P = [], C = [], I = [], Y = 0.016;
  const quad = (pts, al) => { const n = P.length / 3; pts.forEach((q, k) => { P.push(q[0], Y, q[1]); C.push(0, 0, 0, al[k]); }); I.push(n, n + 1, n + 2, n, n + 2, n + 3); };
  for (const [x0, x1, z0, z1, h] of K.foot) {
    const w = clamp(0.07 + 0.09 * h, 0.08, 0.3), a = clamp(0.16 + 0.07 * h, 0.16, 0.34), o = 0;
    quad([[x1, z0], [x1 + w, z0], [x1 + w, z1], [x1, z1]], [a, o, o, a]);            // +x
    quad([[x0 - w, z0], [x0, z0], [x0, z1], [x0 - w, z1]], [o, a, a, o]);            // −x
    quad([[x0, z1], [x1, z1], [x1, z1 + w], [x0, z1 + w]], [a, a, o, o]);            // +z
    quad([[x0, z0 - w], [x1, z0 - w], [x1, z0], [x0, z0]], [o, o, a, a]);            // −z
    for (const [cx, cz, sx, sz] of [[x1, z1, 1, 1], [x0, z1, -1, 1], [x1, z0, 1, -1], [x0, z0, -1, -1]])
      quad([[cx, cz], [cx + sx * w, cz], [cx + sx * w, cz + sz * w], [cx, cz + sz * w]], [a, o, o, o]);
  }
  if (P.length) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 4)); g.setIndex(I);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
    m.renderOrder = 1; world.add(m); R.ao = m;
  }
  // lit edges: one crisp line along each top edge you can see, and up the front corner
  { const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(K.ln.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K.ln.c, 3));
    R.edges = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.85 })); world.add(R.edges); }
  // the board is a model on a table: its soft shadow falls on the page, the way the floor's own shadows fall (toward +z)
  { const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; const x = cv.getContext('2d');
    x.shadowColor = alpha(BLACK, 0.62); x.shadowBlur = 34; x.shadowOffsetX = 2000; x.fillStyle = alpha(BLACK, 1);
    x.fillRect(64 - 2000, 52, 512 - 128, 256 - 104);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
    const F = FLOOR, wx = (F.x1 - F.x0) * 1.28, wz = (F.z1 - F.z0) * 1.6;
    const geo = new THREE.PlaneGeometry(wx, wz); geo.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
    m.position.set((F.x0 + F.x1) / 2 - 0.35, -0.9, (F.z0 + F.z1) / 2 + 1.1); m.renderOrder = -1; world.add(m); R.table = m; }
}

/* ---------- the belts (slats show which way each one runs) ---------- */
const SLAT_GAP = 0.8;
// Each belt is ONE path through its points; every corner is a rounded turn (radius = half the running surface), so the
// slats fan round the corner like a curved conveyor instead of two straight belts crossing in the corner square
// (owner, 2026-12-19). The sorter is a real cross belt now, not painted lines.
const TURN_R = SW / 2;
function beltPath(pts, w) {
  const segs = []; let len = 0, from = pts[0];
  const dirOf = (p, q) => { const dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz); return [dx / l, dz / l]; };
  const line = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l > 1e-6) { segs.push({ k: 'l', p, d: dirOf(p, q), l }); len += l; } };
  for (let i = 1; i < pts.length - 1; i++) {
    const c = pts[i], d1 = dirOf(pts[i - 1], c), d2 = dirOf(c, pts[i + 1]), r = TURN_R;
    const A = [c[0] - r * d1[0], c[1] - r * d1[1]], B = [c[0] + r * d2[0], c[1] + r * d2[1]], O = [A[0] + r * d2[0], A[1] + r * d2[1]];
    const a0 = Math.atan2(A[1] - O[1], A[0] - O[0]); let sw = Math.atan2(B[1] - O[1], B[0] - O[0]) - a0;
    if (sw > Math.PI) sw -= 2 * Math.PI; if (sw < -Math.PI) sw += 2 * Math.PI;
    line(from, A); segs.push({ k: 'a', O, r, a0, sw, l: r * Math.abs(sw) }); len += r * Math.abs(sw); from = B;
  }
  line(from, pts[pts.length - 1]);
  return { segs, len, w, n: Math.ceil(len / SLAT_GAP) + 1 };
}
function onPath(b, d, out) {                             // where a slat d along the path sits: [x, z, angle about y]
  for (const g of b.segs) {
    if (d > g.l && g !== b.segs[b.segs.length - 1]) { d -= g.l; continue; }
    if (g.k === 'l') { out[0] = g.p[0] + g.d[0] * d; out[1] = g.p[1] + g.d[1] * d; out[2] = Math.atan2(-g.d[1], g.d[0]); return out; }
    const t = g.a0 + g.sw * (d / g.l), sg = Math.sign(g.sw);
    out[0] = g.O[0] + g.r * Math.cos(t); out[1] = g.O[1] + g.r * Math.sin(t);
    out[2] = Math.atan2(-(sg * Math.cos(t)), sg * -Math.sin(t)); return out;     // across the travel = along the radius
  }
  return out;
}
// the sorter's middle is a TURNTABLE (owner, 2026-12-23: "the belt feels buggy"): both cross belts used to start at its centre, so slats
// were born in pairs out of the middle of the belt and split apart. Now every belt starts or ends at the turntable's rim, and it turns in step.
const TURN_DISC = SW / 2 - 0.03;
const BELTS = [
  beltPath([[BELT_A, ZM], [XJ + SW / 2, ZM]]),                                         // the main belt: head → scanner → into the sorter
  beltPath([[XJ, ZM + SW / 2], [XJ, ZA], [BELT_B, ZA]]),                                        // the sorter's cross belt → turn → road A → warehouse
  beltPath([[XJ, ZM - SW / 2], [XJ, ZB], [LEGAL.inX, ZB], [LEGAL.inX, LEGAL.z1 - 0.05]]),       //            → turn → road B → turn → into the legal machine
  beltPath([[LEGAL.outX, LEGAL.z1 - 0.05], [LEGAL.outX, ZB], [BELT_B, ZB]]),           // folders back out → turn → on to the warehouse
];
let SLAT_N = 0;
for (const b of BELTS) { b.at = SLAT_N; SLAT_N += b.n; }

/* ---------- the scene ---------- */
let world = null;
const R = {};                                           // the parts the animation moves
const _m4 = new THREE.Matrix4(), _pos = new THREE.Vector3(), _scl = new THREE.Vector3(), _q0 = new THREE.Quaternion();
const _q90 = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2);

function build() {
  if (world) {
    scene.remove(world);
    world.traverse(o => { if (o.geometry) o.geometry.dispose(); const m = o.material; if (m) (Array.isArray(m) ? m : [m]).forEach(x => { if (x.map) x.map.dispose(); x.dispose(); }); });
  }
  readTokens();
  world = new THREE.Group(); scene.add(world);
  renderer.setClearColor(T.sky, 0);

  { const w = stage.clientWidth || innerWidth, h = stage.clientHeight || innerHeight; SCAN_K = isPhone(w / Math.max(1, h), w) ? SCAN_PHONE : 1; scanPlace(); monPlace(SCAN_K !== 1); }
  const S = newBatch(), D = newBatch();                // S = blocks · D = flat marks lying on them (shadows, openings, pads)
  LOOK = { S, foot: [], ln: { p: [], c: [] } };
  const floorTop = topTone(T.floor), floorShade = darker(floorTop, 0.24);
  const beltShade = darker(topTone(T.beltTop), 0.35), dark = darker(T.beltTop, 0.3);
  const cast = (x0, x1, z0, z1, h) => shadow(D, x0, x1, z0, z1, h, floorShade);

  // floor slab on two receding steps with a gold line under its edge — the stepped stone of Al-Amin's backdrop
  const F = FLOOR;
  solid(S, F.x0 + 0.7, F.x1 - 0.7, -0.86, -0.58, F.z0 + 0.7, F.z1 - 0.7, darker(T.floor, 0.16));
  solid(S, F.x0 + 0.35, F.x1 - 0.35, -0.58, -0.3, F.z0 + 0.35, F.z1 - 0.35, darker(T.floor, 0.08));
  solid(S, F.x0, F.x1, -0.3, 0, F.z0, F.z1, T.floor);
  solid(S, F.x0 - 0.014, F.x1 + 0.014, -0.08, -0.045, F.z0 - 0.014, F.z1 + 0.014, T.accent);
  const stone = blend(T.machine, T.floor, 0.32);          // the stone of steps and plinths

  // belts: a frame and a dark running surface, along x or along z
  const beltX = (x0, x1, z, sx0 = x0, sx1 = x1) => {
    solid(S, x0, x1, 0, BH, z - BW / 2, z + BW / 2, T.belt);
    solid(S, sx0, sx1, BH, SY, z - SW / 2, z + SW / 2, T.beltTop);
    cast(x0, x1, z - BW / 2, z + BW / 2, BH);
  };
  const beltZ = (x, z0, z1, sz0 = z0, sz1 = z1) => {
    solid(S, x - BW / 2, x + BW / 2, 0, BH, z0, z1, T.belt);
    solid(S, x - SW / 2, x + SW / 2, BH, SY, sz0, sz1, T.beltTop);
  };
  beltX(XJ + JW, BELT_A, ZM);                                                     // main
  beltX(BELT_B, XJ - JW, ZA);                                                     // road A
  beltX(LEGAL.inX - BW / 2, XJ - JW, ZB, LEGAL.inX - SW / 2, XJ - JW);             // road B, first part
  beltX(BELT_B, LEGAL.outX + BW / 2, ZB, BELT_B, LEGAL.outX + SW / 2);             // road B, after the machine
  for (const c of [LEGAL.inX, LEGAL.outX]) {
    beltZ(c, LEGAL.z1 - 0.1, ZB - BW / 2, LEGAL.z1 - 0.1, ZB - SW / 2);
    rectY(D, c - SW / 2, c + SW / 2, LEGAL.z1, LEGAL.z1 + 0.9, SY + 0.014, beltShade);    // the machine's shade on the belt
  }

  // THE SORTER — where the belt splits: a cross belt runs both ways from the main belt, each turning onto its road (its slats, not painted lines)
  solid(S, XJ - JW, XJ + JW, 0, BH, ZB - BW / 2, ZA + BW / 2, T.belt);
  solid(S, XJ - JW, XJ + JW, BH, SY, ZB - SW / 2, ZA + SW / 2, T.beltTop);
  cast(XJ - JW, XJ + JW, ZB - BW / 2, ZA + BW / 2, BH);

  // THE SCANNER — one machine: a column behind the belt and one arm over it
  XF = SCAN_K !== 1 ? scanMap : null;
  solid(S, GX - 0.82, GX + 0.82, 0, 0.16, COL.z0 - 0.1, COL.z1 + 0.05, stone);
  solid(S, GX - 0.7, GX + 0.7, 0, GH + 0.45, COL.z0, COL.z1, T.machine);
  for (const z of [COL.z0 + 0.23, COL.z0 + 0.47]) rectX(D, GX + 0.704, z - 0.015, z + 0.015, 0.3, GH - 0.15, darker(T.machine, 0.1));
  for (const [k, e, t] of [[0.36, 0.1, 0.006], [0.62, 0.045, 0.012]]) {   // dark edges down both sides of the column's face (thin raised strips):
    solid(S, GX + 0.7, GX + 0.7 + t, 0.16, GH + 0.45, COL.z0, COL.z0 + e, darker(T.machine, k));   // up close, the screen reads as ON the column
    solid(S, GX + 0.7, GX + 0.7 + t, 0.16, GH + 0.45, COL.z1 - e, COL.z1, darker(T.machine, k)); }
  if (INTAKE_SCREEN) { const K = KIOSK, z0 = K.z - K.w / 2, z1 = K.z + K.w / 2;           // THE INTAKE SCREEN — files go in here
    solid(S, GX + 0.7, K.x, K.y0 - 0.04, K.y1 + 0.04, z0 - 0.03, z1 + 0.03, darker(T.belt, 0.18)); }
  solid(S, GX - ARM - 0.02, GX + ARM + 0.02, GH, GH + 0.1, COL.z1, ZM + SW / 2 + 0.3, T.accent);
  solid(S, GX - ARM, GX + ARM, GH + 0.1, GH + 0.45, COL.z1, ZM + SW / 2 + 0.3, T.machine);
  rectX(D, GX + ARM + 0.004, ARM_BAR.z0, ARM_BAR.z0 + ARM_BAR.len, ARM_BAR.y0, ARM_BAR.y1, dark);   // the progress bar's track
  cast(GX - 0.7, GX + 0.7, COL.z0, COL.z1, GH + 0.45);
  XF = SCAN_K !== 1 ? scanFlat : null;
  rectY(D, GX - 1.25, GX - ARM, ZM - SW / 2, ZM + SW / 2, SY + 0.014, beltShade);  // the arm's shade on the belt
  XF = null;

  // THE LEGAL MACHINE — a house of law in Al-Amin's own shapes: a stepped plinth, a ring of the logo's columns,
  // a gold frieze, and a pediment with the seal in it. Passports turn in at one door; one folder comes out of the other.
  const column = (cx, cz, y0, y1) => {                   // base · fluted shaft · gold band · capital
    solid(S, cx - 0.25, cx + 0.25, y0, y0 + 0.12, cz - 0.25, cz + 0.25, T.machine);
    solid(S, cx - 0.15, cx + 0.15, y0 + 0.12, y1 - 0.22, cz - 0.15, cz + 0.15, T.machine);
    solid(S, cx - 0.18, cx + 0.18, y1 - 0.22, y1 - 0.16, cz - 0.18, cz + 0.18, T.accent);
    solid(S, cx - 0.27, cx + 0.27, y1 - 0.16, y1, cz - 0.27, cz + 0.27, T.machine);
    for (const d of [-0.055, 0.055]) {
      rectX(D, cx + 0.154, cz + d - 0.013, cz + d + 0.013, y0 + 0.22, y1 - 0.3, darker(T.machine, 0.12));
      rectZ(D, cz + 0.154, cx + d - 0.013, cx + d + 0.013, y0 + 0.22, y1 - 0.3, darker(T.machine, 0.34));
    }
  };
  const P = 0.3;                                          // plinth height
  solid(S, LR.x0 - 0.55, LR.x1 + 0.55, 0, 0.15, LR.z0 - 0.3, LR.z1 + 0.45, darker(stone, 0.05));
  solid(S, LR.x0 - 0.3, LR.x1 + 0.3, 0.15, P, LR.z0 - 0.15, LR.z1 + 0.25, stone);
  solid(S, LEGAL.x0, LEGAL.x1, P, LEGAL.h, LEGAL.z0, LEGAL.z1, T.machine);                  // the hall
  for (const c of [LEGAL.inX, LEGAL.outX]) rectZ(D, LEGAL.z1 + 0.004, c - 0.8, c + 0.8, P, 1.85, dark);
  for (const x of [LR.x0, (LR.x0 + LR.x1) / 2, LR.x1]) column(x, LR.z1, P, LE.y0);           // front row, between the two roads
  for (const z of [(LR.z0 + LR.z1) / 2, LR.z0]) column(LR.x1, z, P, LE.y0);                  // the side that faces the door
  solid(S, LE.x0, LE.x1, LE.y0, LE.y1, LE.z0, LE.z1, T.machine);                              // the beam
  solid(S, LE.x0 - 0.012, LE.x1 + 0.012, 2.63, 2.7, LE.z0 - 0.012, LE.z1 + 0.012, T.accent);  // its gold frieze
  { // the pitched roof and the pediment on the side facing the door
    const zm = (LE.z0 + LE.z1) / 2, y0 = LE.y1, y1 = LE.top;
    fan(S, [[LE.x0, y0, LE.z1], [LE.x1, y0, LE.z1], [LE.x1, y1, zm], [LE.x0, y1, zm]], darker(T.machine, 0.1));
    fan(S, [[LE.x1, y0, LE.z0], [LE.x0, y0, LE.z0], [LE.x0, y1, zm], [LE.x1, y1, zm]], darker(T.machine, 0.02));
    fan(S, [[LE.x1, y0, LE.z1], [LE.x1, y0, LE.z0], [LE.x1, y1, zm]], T.accent);             // gold edge of the pediment …
    fan(S, [[LE.x0, y0, LE.z0], [LE.x0, y0, LE.z1], [LE.x0, y1, zm]], darker(T.machine, 0.34));
    const b = 0.075, hw = (LE.z1 - LE.z0) / 2, th = Math.atan2(y1 - y0, hw);
    const iy0 = y0 + b, iy1 = y1 - b / Math.cos(th), iw = hw * (1 - b / (y1 - y0)) - b / Math.sin(th);
    fan(D, [[LE.x1 + 0.004, iy0, zm + iw], [LE.x1 + 0.004, iy0, zm - iw], [LE.x1 + 0.004, iy1, zm]], T.machine);   // … around its face
    const sy = y0 + (y1 - y0) * 0.4, ring = [];
    for (let k = 0; k < 28; k++) { const a = Math.PI * 2 * k / 28; ring.push([LE.x1 + 0.008, sy + 0.25 * Math.sin(a), zm - 0.25 * Math.cos(a)]); }
    fan(D, ring, T.accent);                                // the seal's gold ring (the seal itself lights up: see below)
    R.sealAt = [LE.x1 + 0.014, sy, zm];
  }
  cast(LE.x0, LE.x1, LE.z0, LE.z1, LE.top - 0.4);
  // … and its details: gold door frames with a cornice and the scales of justice over each door, arched windows
  // down the lit side, a row of dentils under the beam, gold acroteria on the pediment, roof tiles, two lanterns
  { const zf = LEGAL.z1 + 0.006, gold = T.accent, zm = (LE.z0 + LE.z1) / 2, line = darker(T.machine, 0.18);
    const scales = at => {                               // the scales of justice, drawn flat; at(u, v) places a point on the wall
      const q = (pts, col) => fan(D, pts.map(([u, v]) => at(u, v)), col);
      q([[-0.012, 0.03], [0.012, 0.03], [0.012, 0.34], [-0.012, 0.34]], gold);                 // the post
      q([[-0.07, 0], [0.07, 0], [0.07, 0.03], [-0.07, 0.03]], gold);                           // its foot
      q([[-0.2, 0.3], [0.2, 0.3], [0.2, 0.322], [-0.2, 0.322]], gold);                         // the beam
      for (const s of [-1, 1]) {
        const p = s * 0.18;
        q([[p - 0.075, 0.13], [p + 0.075, 0.13], [p, 0.3]], gold);                              // cords
        q([[p - 0.085, 0.13], [p + 0.085, 0.13], [p + 0.05, 0.09], [p - 0.05, 0.09]], gold);  // pan
      }
    };
    for (const c of [LEGAL.inX, LEGAL.outX]) {
      rectZ(D, zf, c - 0.92, c - 0.8, P, 1.97, gold); rectZ(D, zf, c + 0.8, c + 0.92, P, 1.97, gold); rectZ(D, zf, c - 0.92, c + 0.92, 1.85, 1.97, gold);
      solid(S, c - 1.0, c + 1.0, 1.97, 2.06, LEGAL.z1, LEGAL.z1 + 0.1, T.machine);       // cornice over the door
    }
    for (const z of [LEGAL.z0 + 0.48, (LEGAL.z0 + LEGAL.z1) / 2 - 0.15, LEGAL.z1 - 0.45]) {   // arched windows on the lit side
      const x = LEGAL.x1 + 0.004, r = 0.2, arch = [];
      rectX(D, x, z - r, z + r, 0.72, 1.75, dark);
      for (let k = 0; k <= 12; k++) { const a = Math.PI * k / 12; arch.push([x, 1.75 + r * Math.sin(a), z - r * Math.cos(a)]); }
      fan(D, arch, dark);
      rectX(D, x + 0.003, z - 0.012, z + 0.012, 0.72, 1.75 + r, T.machine);           // mullion
      rectX(D, x + 0.003, z - r - 0.06, z + r + 0.06, 0.66, 0.72, gold);              // gold sill
    }
    for (let x = LE.x0 + 0.12; x < LE.x1 - 0.06; x += 0.2) solid(S, x - 0.045, x + 0.045, LE.y0 - 0.07, LE.y0, LE.z1 - 0.07, LE.z1, T.machine);   // dentils, front
    for (let z = LE.z0 + 0.12; z < LE.z1 - 0.06; z += 0.2) solid(S, LE.x1 - 0.07, LE.x1, LE.y0 - 0.07, LE.y0, z - 0.045, z + 0.045, T.machine);   // … and down the lit side
    for (let x = LE.x0 + 0.2; x < LE.x1 - 0.1; x += 0.28)                                                                                           // roof tiles
      fan(D, [[x - 0.012, LE.y1, LE.z1], [x + 0.012, LE.y1, LE.z1], [x + 0.012, LE.top, zm], [x - 0.012, LE.top, zm]], line);
    solid(S, LE.x0, LE.x1 + 0.02, LE.top - 0.04, LE.top + 0.05, zm - 0.06, zm + 0.06, T.machine);   // ridge cap
    const acro = (x, y, z, s) => { solid(S, x - s, x + s, y, y + 0.06, z - s, z + s, gold); fan(S, [[x + s, y + 0.06, z + s], [x + s, y + 0.06, z - s], [x + s * 0.2, y + 0.06 + s * 2.2, z]], gold); };
    for (const d of [-0.78, 0.78]) scales((u, v) => [LE.x1 + 0.01, LE.y1 + 0.1 + v * 0.62, zm + d - u * 0.62]);   // in the pediment, either side of the seal
    acro(LE.x1 - 0.1, LE.top + 0.02, zm, 0.11); acro(LE.x1 - 0.1, LE.y1, LE.z1 - 0.1, 0.08); acro(LE.x1 - 0.1, LE.y1, LE.z0 + 0.1, 0.08);
    for (const lx of [LR.x0 - 0.35, LR.x1 + 0.35]) {      // two lanterns at the front corners
      const lz = LR.z1 + 0.55;
      solid(S, lx - 0.1, lx + 0.1, 0, 0.12, lz - 0.1, lz + 0.1, stone);
      solid(S, lx - 0.035, lx + 0.035, 0.12, 1.2, lz - 0.035, lz + 0.035, dark);
      solid(S, lx - 0.11, lx + 0.11, 1.2, 1.44, lz - 0.11, lz + 0.11, gold);
      rectX(D, lx + 0.114, lz - 0.07, lz + 0.07, 1.24, 1.4, lighter(T.machine, 0.4));
      rectZ(D, lz + 0.114, lx - 0.07, lx + 0.07, 1.24, 1.4, lighter(T.machine, 0.4));
      solid(S, lx - 0.14, lx + 0.14, 1.44, 1.5, lz - 0.14, lz + 0.14, dark);
      cast(lx - 0.1, lx + 0.1, lz - 0.1, lz + 0.1, 1.5);
    }
  }

  // THE WAREHOUSE — a long, low steel shed: deep along the roads, its ridge running front to back. The broad, low
  // gable faces the roads (two shutter doors + the screen = the two choices); down the long side a steel frame,
  // a band of high windows and a loading dock; a ribbed roof with skylights and turbine vents; stock and a forklift outside.
  { const roof = blend(T.machine, T.belt, 0.5), zm = WR.zm, H = WR.top, k = WH.rise / ((WH.z1 - WH.z0) / 2);
    const eave = WH.h - (WR.z1 - WH.z1) * k, conc = darker(T.machine, 0.14), glass = lighter(dark, 0.14);
    solid(S, WH.x0 - 0.03, WH.x1 + 0.03, 0, 0.3, WH.z0 - 0.03, WH.z1 + 0.03, conc);                       // base course
    solid(S, WH.x0, WH.x1, 0, WH.h, WH.z0, WH.z1, T.machine);                                             // walls
    fan(S, [[WH.x1, WH.h, WH.z1], [WH.x1, WH.h, WH.z0], [WH.x1, H, zm]], T.machine);                     // gable, front
    fan(S, [[WH.x0, WH.h, WH.z0], [WH.x0, WH.h, WH.z1], [WH.x0, H, zm]], darker(T.machine, 0.34));       // gable, back
    solid(S, WH.x0 - 0.02, WH.x1 + 0.02, WH.h - 0.17, WH.h - 0.09, WH.z0 - 0.02, WH.z1 + 0.02, T.accent); // gold band at the eaves

    // the long side: steel posts every bay, cladding between them, high windows, a loading dock
    const bay = (WH.x1 - WH.x0) / 4, posts = [0, 1, 2, 3, 4].map(i => WH.x0 + i * bay);
    for (const px of posts) solid(S, px - 0.07, px + 0.07, 0.3, WH.h - 0.17, WH.z1, WH.z1 + 0.06, T.machine);
    for (let x = WH.x0 + 0.18; x < WH.x1 - 0.1; x += 0.3)
      if (posts.every(px => Math.abs(x - px) > 0.13)) rectZ(D, WH.z1 + 0.004, x - 0.014, x + 0.014, 0.32, 1.72, darker(T.machine, 0.3));
    for (let i = 0; i < 4; i++) {                                                                         // a band of high windows
      const a = posts[i] + 0.16, b = posts[i + 1] - 0.16;
      rectZ(D, WH.z1 + 0.004, a, b, 1.84, 2.3, glass);
      for (let m = a + 0.36; m < b - 0.1; m += 0.36) rectZ(D, WH.z1 + 0.008, m - 0.02, m + 0.02, 1.84, 2.3, darker(T.machine, 0.22));
    }
    const DK = { x0: WH.x0 + 0.55, x1: WH.x0 + 3.45, z1: WH.z1 + 0.85, h: 0.55 };                    // loading dock
    solid(S, DK.x0, DK.x1, 0, DK.h, WH.z1, DK.z1, conc);
    solid(S, DK.x1, DK.x1 + 0.4, 0, DK.h / 2, WH.z1 + 0.25, DK.z1, conc);                               // its step
    for (const c of [DK.x0 + 0.75, DK.x1 - 0.75]) {
      rectZ(D, WH.z1 + 0.006, c - 0.55, c + 0.55, DK.h, 1.66, darker(T.machine, 0.36));
      rectZ(D, WH.z1 + 0.010, c - 0.47, c + 0.47, DK.h, 1.6, darker(T.machine, 0.12));               // shutters down
      for (let y = DK.h + 0.1; y < 1.58; y += 0.11) rectZ(D, WH.z1 + 0.014, c - 0.47, c + 0.47, y, y + 0.022, darker(T.machine, 0.3));
      for (const d of [-0.42, 0.42]) solid(S, c + d - 0.07, c + d + 0.07, 0.12, 0.46, DK.z1, DK.z1 + 0.06, dark);   // bumpers
    }
    solid(S, DK.x0 - 0.1, DK.x1 + 0.1, 1.74, 1.79, WH.z1, WH.z1 + 0.42, T.machine);                     // dock canopy
    for (const bx of [DK.x1 + 0.6, DK.x1 + 0.95]) solid(S, bx - 0.05, bx + 0.05, 0, 0.6, DK.z1 - 0.05, DK.z1 + 0.05, T.accent);  // bollards
    cast(DK.x0, DK.x1 + 0.4, WH.z1, DK.z1, DK.h);

    // the front gable: cladding, the clock near the top, the two shutter doors, the screen
    for (let z = WH.z0 + 0.3; z < WH.z1 - 0.2; z += 0.3) {
      const top = H - k * Math.abs(z - zm) - 0.12;
      if (top > WH.h + 0.08 && Math.abs(z - zm) > 0.52) rectX(D, WH.x1 + 0.004, z - 0.014, z + 0.014, WH.h + 0.02, top, darker(T.machine, 0.08));
    }
    rectX(D, WH.x1 + 0.004, zm - 0.52, zm + 0.52, WH.h + 0.02, WH.h + 0.56, darker(T.machine, 0.3));   // the clock's frame, where the louvre was
    for (const c of [ZA, ZB]) {
      rectX(D, WH.x1 + 0.004, c - 1.02, c + 1.02, 0.28, 2.2, darker(T.machine, 0.16));
      rectX(D, WH.x1 + 0.008, c - 0.92, c + 0.92, 0.28, 2.12, dark);
      rectX(D, WH.x1 + 0.012, c - 0.92, c + 0.92, 1.5, 2.12, darker(T.machine, 0.12));
      for (let y = 1.62; y < 2.1; y += 0.11) rectX(D, WH.x1 + 0.016, c - 0.92, c + 0.92, y, y + 0.022, darker(T.machine, 0.3));
      rectX(D, WH.x1 + 0.016, c - 0.92, c + 0.92, 1.5, 1.56, darker(T.machine, 0.4));
      { const cx = WH.x1 + 0.56, cz0 = c - 1.16, cz1 = c + 1.16, canopy = lighter(T.beltTop, 0.06);    // its canopy: slate, a gold edge, two brackets, a lamp under it (owner, 2026-12-23: "more visible and distinguishable")
        rectX(D, WH.x1 + 0.006, cz0, cz1, 2.1, 2.24, darker(T.machine, 0.26));                           // the shade it throws on the wall under it
        solid(S, WH.x1, cx, 2.24, 2.35, cz0, cz1, canopy);
        rectX(D, cx + 0.004, cz0, cz1, 2.278, 2.31, T.accent);                                            // gold along its front edge
        for (const zb of [c - 1.02, c + 1.02]) fan(D, [[WH.x1, 2.24, zb], [WH.x1 + 0.44, 2.24, zb], [WH.x1, 1.9, zb]], darker(canopy, 0.15));   // brackets
        solid(S, cx - 0.2, cx - 0.08, 2.19, 2.24, c - 0.08, c + 0.08, lighter(T.lamp, 0.35));            // the lamp
        R.doorLamps = (R.doorLamps || []).concat([[cx - 0.14, 2.18, c]]);
      }
    }
    { const { z, y, w, h, d, b, bb } = MON, x1 = WH.x1 + d;   // the monitor: a housing off the wall, a black bezel with a chin, the glass on its face
      const z0 = z - w / 2 - b, z1 = z + w / 2 + b, y0 = y - h / 2 - bb, y1 = y + h / 2 + b, body = darker(T.beltTop, 0.45);
      rectX(D, WH.x1 + 0.004, z0 + 0.05, z1 + 0.05, y0 - 0.07, y1 - 0.05, darker(T.machine, 0.2));          // its shadow on the wall: light from above, a touch to the side
      solid(S, WH.x1, WH.x1 + 0.05, y - 0.2, y + 0.2, z - 0.3, z + 0.3, darker(body, 0.2));                  // the wall mount
      solid(S, WH.x1 + 0.05, x1 - 0.025, y0 + 0.03, y1 - 0.03, z0 + 0.03, z1 - 0.03, darker(body, 0.12));   // the back of the housing, tapered
      solid(S, x1 - 0.025, x1, y0, y1, z0, z1, body);                                                         // the bezel
      rectX(D, x1 + 0.001, z0, z1, y1 - 0.008, y1, lighter(body, 0.22));                                     // a lit edge along its top
      rectX(D, x1 + 0.002, z - w / 2 - 0.008, z + w / 2 + 0.008, y - h / 2 - 0.008, y + h / 2 + 0.008, darker(body, 0.6));   // the glass's black rim
      rectX(D, x1 + 0.002, z - 0.05, z + 0.05, y - h / 2 - bb * 0.56, y - h / 2 - bb * 0.48, T.accent);    // the maker's mark on the chin: a fine gold line
    }

    // the roof: two long slopes, ribs, a row of skylights, a ridge cap with turbine vents, a gutter and downpipes
    fan(S, [[WR.x0, eave, WR.z1], [WR.x1, eave, WR.z1], [WR.x1, H, zm], [WR.x0, H, zm]], darker(roof, 0.08));
    fan(S, [[WR.x1, eave, WR.z0], [WR.x0, eave, WR.z0], [WR.x0, H, zm], [WR.x1, H, zm]], lighter(roof, 0.06));
    for (const ze of [WR.z1, WR.z0]) fan(D, [[WR.x1, eave - 0.12, ze], [WR.x1, H - 0.12, zm], [WR.x1, H, zm], [WR.x1, eave, ze]], roof);   // roof edge over the gable
    const onSlope = (x, u, side) => [x, eave + (H - eave) * u + 0.012, side > 0 ? WR.z1 + (zm - WR.z1) * u : WR.z0 + (zm - WR.z0) * u];
    for (let x = WR.x0 + 0.2; x < WR.x1 - 0.1; x += 0.27)
      for (const side of [1, -1]) fan(D, [onSlope(x - 0.015, 0, side), onSlope(x + 0.015, 0, side), onSlope(x + 0.015, 1, side), onSlope(x - 0.015, 1, side)], darker(roof, side > 0 ? 0.24 : 0.14));
    for (let x = WR.x0 + 0.45; x < WR.x1 - 0.6; x += 1.1) {                                              // skylights
      fan(D, [onSlope(x, 0.3, 1), onSlope(x + 0.55, 0.3, 1), onSlope(x + 0.55, 0.66, 1), onSlope(x, 0.66, 1)].map(p => [p[0], p[1] + 0.004, p[2]]), lighter(roof, 0.32));
    }
    solid(S, WR.x0, WR.x1, H - 0.05, H + 0.04, zm - 0.12, zm + 0.12, darker(roof, 0.04));               // ridge cap
    for (const x of [WR.x0 + 1.2, (WR.x0 + WR.x1) / 2, WR.x1 - 1.2]) {                                   // turbine vents
      solid(S, x - 0.13, x + 0.13, H, H + 0.2, zm - 0.13, zm + 0.13, roof);
      R.ventAt = (R.ventAt || []).concat([[x, H + 0.2, zm, lighter(roof, 0.12), darker(roof, 0.18)]]);   // its turning head is built live (it spins)
    }
    solid(S, WR.x0, WR.x1, eave - 0.14, eave - 0.02, WR.z1 - 0.02, WR.z1 + 0.08, darker(roof, 0.2));    // gutter
    for (const px of [WH.x1 - 0.2, WH.x0 + bay * 2]) solid(S, px - 0.05, px + 0.05, 0.3, eave - 0.1, WH.z1 + 0.07, WH.z1 + 0.15, darker(roof, 0.15));
    cast(WR.x0, WR.x1, WR.z0, WR.z1, WH.h + WH.rise * 0.5);

    // the yard between the warehouse and the house of law: stock on pallets and a forklift
    const pallet = (cx, cz, layers) => {
      solid(S, cx - 0.55, cx + 0.55, 0, 0.13, cz - 0.55, cz + 0.55, darker(T.belt, 0.05));
      for (const d of [-0.3, 0.3]) { rectX(D, cx + 0.554, cz + d - 0.1, cz + d + 0.1, 0.02, 0.09, dark); rectZ(D, cz + 0.554, cx + d - 0.1, cx + d + 0.1, 0.02, 0.09, dark); }
      for (let l = 0; l < layers; l++) for (const dx of [-0.25, 0.25]) for (const dz of [-0.25, 0.25])
        solid(S, cx + dx - 0.235, cx + dx + 0.235, 0.13 + l * 0.42, 0.13 + l * 0.42 + 0.4, cz + dz - 0.235, cz + dz + 0.235, T.box);
      cast(cx - 0.55, cx + 0.55, cz - 0.55, cz + 0.55, 0.13 + layers * 0.42);
    };
    pallet(-5.35, -4.1, 2); pallet(-5.35, -5.45, 1); pallet(-6.75, -5.45, 2);
    { const cx = -6.75, cz = -3.72;                        // a forklift, forks toward the pallets
      solid(S, cx - 0.3, cx + 0.3, 0.14, 0.55, cz - 0.2, cz + 0.45, T.accent);
      solid(S, cx - 0.3, cx + 0.3, 0.55, 0.66, cz + 0.2, cz + 0.45, darker(T.accent, 0.18));
      for (const dx of [-0.27, 0.23]) for (const dz of [-0.16, 0.26]) solid(S, cx + dx, cx + dx + 0.04, 0.55, 1.18, cz + dz, cz + dz + 0.04, dark);
      solid(S, cx - 0.3, cx + 0.3, 1.18, 1.23, cz - 0.18, cz + 0.32, dark);
      solid(S, cx - 0.26, cx + 0.26, 0.08, 1.3, cz - 0.3, cz - 0.24, dark);
      for (const dx of [-0.2, 0.14]) solid(S, cx + dx, cx + dx + 0.06, 0.1, 0.14, cz - 0.9, cz - 0.3, dark);
      for (const dz of [-0.16, 0.28]) solid(S, cx - 0.33, cx + 0.33, 0, 0.2, dz + cz - 0.08, dz + cz + 0.08, dark);
      cast(cx - 0.3, cx + 0.3, cz - 0.3, cz + 0.45, 1.2);
    }
  }

  // no review bays: an item that needs a person is saved as a DRAFT and goes into the warehouse like any other (owner, 2026-12-23)

  const paint = () => new THREE.MeshBasicMaterial({ vertexColors: true });
  const mark = () => new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  world.add(new THREE.Mesh(toGeometry(S), paint()));
  world.add(new THREE.Mesh(toGeometry(D), mark()));
  isoFinish(LOOK); LOOK = null;

  // moving parts ---------------------------------------------------------------------------
  R.slats = new THREE.InstancedMesh(new THREE.BoxGeometry(0.07, 0.012, SW - 0.22), new THREE.MeshBasicMaterial({ color: T.slat }), SLAT_N);
  R.slats.frustumCulled = false; world.add(R.slats);
  { const g = new THREE.Group(); g.position.set(XJ, SY, ZM); world.add(g); R.disc = g;   // the sorter's turntable: a plate, its rim, six ribs, a hub
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(TURN_DISC, TURN_DISC, 0.008, 48), new THREE.MeshBasicMaterial({ color: blend(T.beltTop, T.slat, 0.12) }));
    plate.position.y = 0.004; g.add(plate);
    const rim = new THREE.Mesh(new THREE.RingGeometry(TURN_DISC - 0.035, TURN_DISC, 48), new THREE.MeshBasicMaterial({ color: T.slat, side: THREE.DoubleSide }));
    rim.rotation.x = -Math.PI / 2; rim.position.y = 0.0085; g.add(rim);
    const ribM = new THREE.MeshBasicMaterial({ color: T.slat });
    for (let i = 0; i < 6; i++) { const r = new THREE.Mesh(new THREE.BoxGeometry(TURN_DISC - 0.2, 0.01, 0.055), ribM); const a = i * Math.PI / 3;
      r.position.set(Math.cos(a) * (TURN_DISC + 0.08) / 2, 0.012, -Math.sin(a) * (TURN_DISC + 0.08) / 2); r.rotation.y = a; g.add(r); }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.02, 24), new THREE.MeshBasicMaterial({ color: topTone(T.machine) }));
    hub.position.y = 0.014; g.add(hub); }
  const inst = (B, n, mat = paint()) => { const m = new THREE.InstancedMesh(toGeometry(B), mat, n); m.frustumCulled = false; m.count = 0; world.add(m); return m; };
  { const g = newBatch(), w = TRAY.w / 2, d = TRAY.d / 2, t = 0.035, h = TRAY.h;   // a tray: floor, low walls, a gold divider (waiting | read)
    solid(g, -w, w, 0, TRAY.floor, -d, d, T.machine);
    solid(g, -w, w, 0, h, d - t, d, T.machine); solid(g, -w, w, 0, h, -d, -d + t, T.machine);
    solid(g, w - t, w, 0, h, -d, d, T.machine); solid(g, -w, -w + t, 0, h, -d, d, T.machine);
    solid(g, -0.015, 0.015, 0, h * 0.75, -d, d, T.accent);
    R.trays = inst(g, N_TRAY);
    const s = newBatch(); shadow(s, -w, w, -d, d, 0.35, beltShade, 0.016); R.trayShadows = inst(s, N_TRAY, mark()); }
  { const W = CARD.w / 2, Z = CARD.d / 2, up = 0.003;
    { const g = newBatch(), hh = ITEM_H.o - 0.004;           // an unknown parcel: nobody knows yet what is inside
      solid(g, -W, W, 0, hh, -Z, Z, T.box);
      solid(g, -W - 0.004, W + 0.004, 0, hh + 0.002, -0.055, 0.055, darker(T.box, 0.25));   // tape
      R.oCards = inst(g, N_CARD); }
    { const g = newBatch(), hh = ITEM_H.p - 0.004, cov = T.passport;   // a passport: black cover, cream page edges, gold emblem
      solid(g, -W, W, 0, 0.008, -Z, Z, cov);
      solid(g, -W + 0.016, W - 0.012, 0.008, hh - 0.008, -Z + 0.012, Z - 0.012, lighter(T.paper, 0.1));
      solid(g, -W, W, hh - 0.008, hh, -Z, Z, cov);
      const disc = []; for (let k = 0; k < 22; k++) { const a = Math.PI * 2 * k / 22; disc.push([0.115 * Math.cos(a), hh + up, -0.05 - 0.115 * Math.sin(a)]); }
      fan(g, disc, T.accent);
      rectY(g, -0.13, 0.13, 0.15, 0.185, hh + up, T.accent);
      rectY(g, -0.09, 0.09, -0.26, -0.24, hh + up, T.accent);
      R.pCards = inst(g, N_CARD); }
    { const g = newBatch(), hh = ITEM_H.d - 0.002;            // a paper (visa · منح): a white sheet, lines of text, a stamp
      solid(g, -W, W, 0, hh, -Z, Z, T.paper);
      [[-0.25, 0.3], [-0.17, 0.36], [-0.09, 0.36], [-0.01, 0.36], [0.07, 0.22]].forEach(([z, w]) => rectY(g, -W + 0.07, -W + 0.07 + w, z, z + 0.028, hh + up, darker(T.paper, 0.42)));
      const ring = []; for (let k = 0; k < 18; k++) { const a = Math.PI * 2 * k / 18; ring.push([0.12 + 0.075 * Math.cos(a), hh + up, 0.22 - 0.075 * Math.sin(a)]); }
      fan(g, ring, T.accent);
      R.dCards = inst(g, N_CARD); }
    const flat = (g, pts, col) => {                          // a flat shape lying face-up, whichever way its points were listed (same winding as rectY)
      let A = 0; for (let k = 0; k < pts.length; k++) { const p = pts[k], q = pts[(k + 1) % pts.length]; A += p[0] * q[2] - q[0] * p[2]; }
      fan(g, A > 0 ? pts.slice().reverse() : pts, col);
    };
    const bar = (g, x0, z0, x1, z1, t, y, col) => { const L = Math.hypot(x1 - x0, z1 - z0), nx = -(z1 - z0) / L * t / 2, nz = (x1 - x0) / L * t / 2;
      flat(g, [[x0 + nx, y, z0 + nz], [x1 + nx, y, z1 + nz], [x1 - nx, y, z1 - nz], [x0 - nx, y, z0 - nz]], col); };
    const SEAL = { x: -0.135, z: 0.262, r: 0.075 };          // the paper's free corner: clear of its text, its stamp and the passport's gold band
    const seal = (g, col) => { const ring = []; for (let k = 0; k < 20; k++) { const a = Math.PI * 2 * k / 20; ring.push([SEAL.x + SEAL.r * Math.cos(a), 0, SEAL.z - SEAL.r * Math.sin(a)]); } flat(g, ring, col); };
    { const g = newBatch(), y = 0.0015, { x, z } = SEAL;     // «جاهز»: a small green seal with a tick on a file the registry has ALREADY saved, while it still rides (owner, 2026-12-25: the old slab hid the paper)
      seal(g, T.ok); bar(g, x - 0.028, z + 0.030, x + 0.028, z + 0.020, 0.02, y, T.paper); bar(g, x + 0.028, z + 0.020, x - 0.029, z - 0.052, 0.02, y, T.paper);   // a ✓ as the home camera sees it
      R.ready = inst(g, N_CARD); }
    { const g = newBatch(), y = 0.0015, { x, z } = SEAL;     // «مسودة»: a small amber seal with a dash on a file saved as a draft (waits for a person, never blocks the line)
      seal(g, T.wait); bar(g, x - 0.016, z + 0.038, x + 0.016, z - 0.038, 0.022, y, T.paper);   // a dash, level as the home camera sees it
      R.draft = inst(g, N_CARD); }
  }
  { const g = newBatch(), w = FOLDER.w / 2, d = FOLDER.d / 2;                     // a legal folder: one box, a gold band
    solid(g, -w, w, 0, FOLDER.h, -d, d, darker(T.machine, 0.04));
    solid(g, -w - 0.012, w + 0.012, 0.11, 0.18, -d - 0.012, d + 0.012, T.accent);
    R.folders = inst(g, N_FOLDER);
    const s = newBatch(); shadow(s, -w, w, -d, d, FOLDER.h, beltShade, 0.016); R.folderShadows = inst(s, N_FOLDER, mark()); }

  const lampMesh = (x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.16, 0.3), new THREE.MeshBasicMaterial({ color: T.lamp })); m.position.set(x, y, z); world.add(m); return m; };
  R.lamp = lampMesh(...scanMap(GX, GH + 0.53, ZM)); R.lamp.scale.setScalar(SCAN_K);
  // ---- the living layer: turning vents, the lamps' light, the monitor's glow (owner, 2026-12-23: "so it feels a living factory") ----
  const glowTex = (col, top, ring) => {                 // a soft light: from the centre (or from the top edge, for a lamp shining down; ring = strong out to its rim)
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d');
    const gr = top ? g.createRadialGradient(64, 0, 0, 64, 0, 128) : g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, alpha(col, 1)); gr.addColorStop(ring ? 0.72 : 0.4, alpha(col, ring ? 0.55 : 0.38)); gr.addColorStop(1, alpha(col, 0));
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
  };
  const light = (w, h, at, col, op, top, add) => {      // a glow lying on a wall facing +x (add: real light, it brightens what it falls on)
    const geo = new THREE.PlaneGeometry(w, h); geo.rotateY(Math.PI / 2);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: glowTex(col, top, !top && !add), transparent: true, opacity: op, depthWrite: false,
      blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
    m.position.set(...at); m.renderOrder = 2; m.base = op; world.add(m); return m;
  };
  const halo = (at, size, col, op) => {                 // a lamp's glow, always facing the eye
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(col), transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending }));
    m.position.set(...at); m.scale.set(size, size, 1); m.renderOrder = 3; m.base = op; m.ph = Math.random() * 6; world.add(m); return m;
  };
  R.vents = (R.ventAt || []).map(([x, y, z, col, rib]) => {
    const g = new THREE.Group(); g.position.set(x, y, z);
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.17, 0.1, 14), new THREE.MeshBasicMaterial({ color: col })); drum.position.y = 0.05; g.add(drum);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.07, 14), new THREE.MeshBasicMaterial({ color: topTone(col) })); cap.position.y = 0.135; g.add(cap);
    for (let i = 0; i < 8; i++) {                       // its vanes: what shows it turning
      const v = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.1, 0.05), new THREE.MeshBasicMaterial({ color: rib }));
      const a = i / 8 * Math.PI * 2; v.position.set(Math.cos(a) * 0.168, 0.05, Math.sin(a) * 0.168); v.rotation.y = -a + 0.5; g.add(v);
    }
    g.spin = 0.7 + Math.random() * 0.5; world.add(g); return g;
  });
  R.ventAt = null;
  R.halos = [];
  for (const at of R.doorLamps || []) {                 // each door's lamp: its glow, and its warm light down the door
    R.halos.push(halo([at[0] + 0.24, at[1] - 0.03, at[2]], 0.5, lighter(T.accent, 0.2), 0.7));   // just in front of the canopy's edge: the eye sees it from above
    light(1.95, 1.5, [WH.x1 + 0.03, 1.47, at[2]], lighter(T.accent, 0.25), 0.42, true, true);
  }
  R.doorLamps = null;
  for (const lx of [LR.x0 - 0.35, LR.x1 + 0.35]) R.halos.push(halo([lx, 1.32, LR.z1 + 0.55], 0.8, lighter(T.accent, 0.2), 0.62));   // the house of law's two lanterns
  R.monGlow = light(MON.w + 0.62, MON.h + 0.56, [WH.x1 + 0.03, MON.y - 0.02, MON.z], T.accent, 0.42);   // the monitor is ON: a soft light on the wall round it
  { const geo = new THREE.CircleGeometry(0.009, 12); geo.rotateY(Math.PI / 2);   // its power light, on the chin, breathing
    R.monLed = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: T.ok, transparent: true, opacity: 1 }));
    R.monLed.position.set(MON.x + 0.002, MON.y - MON.h / 2 - MON.bb * 0.52, MON.z + MON.w / 2 - 0.05); world.add(R.monLed); }
  { const y = MON.y + MON.h / 2 + MON.b + 0.21, hw = Math.min(0.44, MON.w / 2 + MON.b), hh = 0.085, dx = 0.11, x = WH.x1, fr = 0.022;   // the REVIEW lamp over the monitor: the slab, made a lamp — a graphite frame round a glass lens that lights in the review colour while V3's review button shows (owner, 2026-12-25)
    const box = new THREE.Mesh(new THREE.BoxGeometry(dx, hh * 2, hw * 2), new THREE.MeshBasicMaterial({ color: darker(T.machine, 0.42) }));
    box.position.set(x + dx / 2, y, MON.z); world.add(box);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(dx + 0.01, 0.008, hw * 2 + 0.01), new THREE.MeshBasicMaterial({ color: darker(T.machine, 0.18) }));   // its top edge catching the light
    cap.position.set(x + dx / 2, y + hh + 0.004, MON.z); world.add(cap);
    const W = 512, H = Math.round(W * (hh - fr) / (hw - fr));
    const tex = lit => {                                   // the lens: lit = a bright core fading to the edges + LED segments; dark = smoked glass + one glint
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
      const lin = (a, b, stops) => { const q = g.createLinearGradient(...a, ...b); stops.forEach(([k, c]) => q.addColorStop(k, c)); return q; };
      if (lit) {
        g.fillStyle = lin([0, 0], [W, 0], [[0, darker(T.wait, 0.06).getStyle()], [0.5, lighter(T.wait, 0.28).getStyle()], [1, darker(T.wait, 0.06).getStyle()]]); g.fillRect(0, 0, W, H);
        g.fillStyle = lin([0, 0], [0, H], [[0, alpha(WHITE, 0.22)], [0.45, alpha(WHITE, 0.03)], [1, alpha(darker(T.wait, 0.3), 0.3)]]); g.fillRect(0, 0, W, H);
        g.fillStyle = alpha(darker(T.wait, 0.25), 0.28); for (let k = W / 16; k < W; k += W / 16) g.fillRect(k - 1, 0, 2, H);
      } else {
        g.fillStyle = lin([0, 0], [0, H], [[0, blend(darker(T.machine, 0.12), T.wait, 0.14).getStyle()], [1, blend(darker(T.machine, 0.4), T.wait, 0.1).getStyle()]]); g.fillRect(0, 0, W, H);
        g.fillStyle = alpha(darker(T.machine, 0.5), 0.35); for (let k = W / 16; k < W; k += W / 16) g.fillRect(k - 1, 0, 2, H);
        g.fillStyle = lin([W * 0.3, 0], [W * 0.55, H], [[0, alpha(WHITE, 0)], [0.5, alpha(WHITE, 0.3)], [1, alpha(WHITE, 0)]]);
        g.beginPath(); g.moveTo(W * 0.32, 0); g.lineTo(W * 0.42, 0); g.lineTo(W * 0.3, H); g.lineTo(W * 0.2, H); g.fill();
      }
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
    };
    const on = tex(true), off = tex(false);
    const geo = new THREE.PlaneGeometry((hw - fr) * 2, (hh - fr) * 2); geo.rotateY(Math.PI / 2);
    const lens = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: off })); lens.position.set(x + dx + 0.002, y, MON.z); world.add(lens);
    const bg = new THREE.PlaneGeometry(hw * 2 + 0.1, hh * 2 + 0.1); bg.rotateY(Math.PI / 2);   // its bloom: a soft rim of light round the frame
    const hal = new THREE.Mesh(bg, new THREE.MeshBasicMaterial({ map: glowTex(T.wait), transparent: true, opacity: 0.28, depthWrite: false, blending: THREE.AdditiveBlending }));
    hal.position.set(x + dx + 0.003, y, MON.z); hal.renderOrder = 3; hal.base = 0.28; world.add(hal);
    const glow = light(2.0, 0.85, [x + 0.03, y, MON.z], T.wait, 0.3);   // the wash it throws on the wall (bright, never a fire: owner, 2026-12-25)
    const spr = halo([x + dx + 0.12, y, MON.z], 0.75, T.wait, 0.25);   // and the glow in the air from far away
    R.revLamp = { lens, glow, hal, spr, on, off, lit: null }; }
  const front = c => new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  { const g = new THREE.PlaneGeometry(1, ARM_BAR.y1 - ARM_BAR.y0 - 0.04); g.rotateY(Math.PI / 2); g.translate(0, 0, 0.5);   // the arm's progress bar
    R.armFill = new THREE.Mesh(g, front(T.accent)); R.armFill.position.set(...scanMap(GX + ARM + 0.008, (ARM_BAR.y0 + ARM_BAR.y1) / 2, ARM_BAR.z0)); R.armFill.scale.y = SCAN_K; world.add(R.armFill); }
  const seal = new THREE.CircleGeometry(0.17, 28); seal.rotateY(Math.PI / 2);   // the seal in the pediment
  R.legalLamp = new THREE.Mesh(seal, new THREE.MeshBasicMaterial({ color: T.lamp })); R.legalLamp.position.set(...R.sealAt); world.add(R.legalLamp);
  { const g = new THREE.CircleGeometry(0.17, SEAL_SEG, Math.PI / 2); g.rotateY(Math.PI / 2);     // … and the clock that fills it
    R.sealFill = new THREE.Mesh(g, front(T.accent)); R.sealFill.position.set(R.sealAt[0] + 0.004, R.sealAt[1], R.sealAt[2]); world.add(R.sealFill); }
  for (const sc of SCREENS) if (sc.tex) sc.tex.dispose(); SCREENS.length = 0;   // a rebuild (theme) starts the screens afresh
  R.mon = Object.assign(liveScreen(MON.w, MON.h, [MON.x, MON.y, MON.z], true, paintMon),   // the warehouse monitor = V3's own home, drawn; up close, V3 itself
    { on: [false, false], n: 0, bg: darker(T.beltTop, 0.35).getStyle(), gold: T.accent.getStyle(), ink: T.machine.getStyle(), dim: T.lamp.getStyle(),
      ok: T.ok.getStyle(), wait: T.wait.getStyle(), okTint: alpha(T.ok, 0.2), line: alpha(T.accent, 0.34), muted: alpha(T.machine, 0.55), ink2: alpha(T.machine, 0.86),
      card: lighter(darker(T.beltTop, 0.35), 0.045).getStyle(), panel: lighter(darker(T.beltTop, 0.35), 0.07).getStyle(), shade: alpha(BLACK, 0.35),
      sheen: alpha(T.machine, 0.2), sheen2: alpha(T.machine, 0.09), sheen3: alpha(T.machine, 0.05), rim: alpha(T.machine, 0.18), clear: alpha(T.machine, 0) });
  { const mp = $('#mon').style;                                            // the close-up wears the very same colours
    mp.setProperty('--k-bg', R.mon.bg); mp.setProperty('--k-gold', R.mon.gold); mp.setProperty('--k-ink', R.mon.ink); mp.setProperty('--k-dim', R.mon.dim); }
  { const { sw, sh, W, H } = KFACE;                                       // the intake screen's face: portrait
    R.face = INTAKE_SCREEN ? liveScreen(sw * SCAN_K, sh * SCAN_K, scanMap(KIOSK.x + 0.004, (KIOSK.y0 + KIOSK.y1) / 2, KIOSK.z), true, paintFace) : null;
    const bg = darker(T.beltTop, 0.35).getStyle(), gold = T.accent.getStyle(), ink = T.machine.getStyle(), dim = T.lamp.getStyle();
    const kp = $('#kiosk').style;                                         // the close-up page wears the very same colours
    kp.setProperty('--k-bg', bg); kp.setProperty('--k-gold', gold); kp.setProperty('--k-ink', ink); kp.setProperty('--k-dim', dim);
    for (const [k, , cy] of KFACE.doors) {
      const b = $(`#k-home .k-door[data-door=${k}]`);                     // the real button lies exactly on its painted box
      b.style.top = ((H * cy - KFACE.bh / 2) / H * 100).toFixed(3) + '%'; b.style.height = (KFACE.bh / H * 100).toFixed(3) + '%';
      b.style.left = (KFACE.bx * 100) + '%'; b.style.width = ((1 - 2 * KFACE.bx) * 100) + '%';
    }
    const t = $('#k-face-title'); t.style.top = (KFACE.title * 100) + '%';   // the close-up draws the same face as real text: crisp at any size
  }
  R.clock = liveScreen(0.94, 0.46, [WH.x1 + 0.012, WH.h + 0.29, WR.zm], true, paintClock);   // the ONE time, on the warehouse's gable (owner, 2026-12-19)
  Object.assign(R.clock, { bg: darker(T.beltTop, 0.35).getStyle(), gold: T.accent.getStyle(), dim: T.lamp.getStyle(), fix: T.fix.getStyle(), key: '' });
  // the scanning light: a bar just above the passport, a faint curtain under it, a bright line across it
  R.scan = new THREE.Group(); R.scan.visible = false; world.add(R.scan);   // the laser (owner, 2026-12-25: "more like a laser"): a dark emitter head, a thin fan of light down to the page, a hot thin line on it
  const LZ = T.laser, lzCore = lighter(LZ, 0.6);
  const gradTex = (stops, vertical) => {                 // a strip of light: stops = [[k, alpha]] along its length (vertical) or across it
    const cv = document.createElement('canvas'); cv.width = vertical ? 4 : 64; cv.height = vertical ? 64 : 4; const g = cv.getContext('2d');
    const q = vertical ? g.createLinearGradient(0, 0, 0, 64) : g.createLinearGradient(0, 0, 64, 0); stops.forEach(([k, a]) => q.addColorStop(k, alpha(LZ, a)));
    g.fillStyle = q; g.fillRect(0, 0, cv.width, cv.height); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
  };
  const add = (map, op) => new THREE.MeshBasicMaterial({ map, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
  R.scanBar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, CARD.d + 0.24), new THREE.MeshBasicMaterial({ color: darker(T.machine, 0.45) })); R.scan.add(R.scanBar);   // the emitter head
  R.scanEye = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.012, CARD.d + 0.16), new THREE.MeshBasicMaterial({ color: lzCore })); R.scan.add(R.scanEye);   // its slit, glowing
  { const g = new THREE.BufferGeometry(), a = 0.04, b = CARD.d / 2 + 0.02;   // the fan: narrow at the slit, as wide as the page where it lands
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.5, -a, 0, 0.5, a, 0, -0.5, b, 0, -0.5, -b], 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 1, 0, 0, 0], 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
    R.scanCurtain = new THREE.Mesh(g, add(gradTex([[0, 0.8], [0.5, 0.28], [1, 0.75]], true), 0.75)); R.scan.add(R.scanCurtain); }
  { const lg = new THREE.PlaneGeometry(0.1, CARD.d + 0.1); lg.rotateX(-Math.PI / 2);   // the line's glow on the page
    R.scanGlow = new THREE.Mesh(lg, add(gradTex([[0, 0], [0.5, 1], [1, 0]], false), 0.8)); R.scanGlow.renderOrder = 3; R.scan.add(R.scanGlow); }
  { const lg = new THREE.PlaneGeometry(0.014, CARD.d + 0.04); lg.rotateX(-Math.PI / 2);   // and its hot thin core
    R.scanLine = new THREE.Mesh(lg, new THREE.MeshBasicMaterial({ color: lzCore })); R.scanLine.renderOrder = 4; R.scan.add(R.scanLine); }
  R.lampOkHalo = halo(R.lamp.position.toArray(), 0.95 * SCAN_K, T.ok, 0.85); R.lampOkHalo.visible = false;   // the scanner's lamp: a green glow for each file it finishes reading
  layoutSlats(beltShift); drawState();
}
const _sl = [0, 0, 0], _qs = new THREE.Quaternion(), _yAxis = new THREE.Vector3(0, 1, 0);
function layoutSlats(shift) {                           // every slat rides its belt's path (round the turns too) and fades at the two ends
  for (const b of BELTS) for (let i = 0; i < b.n; i++) {
    const d = i * SLAT_GAP + shift, s = clamp(Math.min(d, b.len - d) / 0.25, 0.0001, 1), ws = b.w ? b.w / (SW - 0.22) : 1;
    onPath(b, Math.min(d, b.len), _sl); _qs.setFromAxisAngle(_yAxis, _sl[2]);
    _m4.compose(_pos.set(_sl[0], SY + 0.006, _sl[1]), _qs, _scl.set(s, 1, ws));
    R.slats.setMatrixAt(b.at + i, _m4);
  }
  R.slats.instanceMatrix.needsUpdate = true;
  if (R.disc) R.disc.rotation.y = shift / SLAT_GAP * Math.PI / 3;   // the turntable turns with the belts (its rim moves at about belt speed)
}

/* ---------- the story (S2): batches at the REAL measured pace (×1) ----------
   Measured from the live registry on 2026-12-13 (see the plan): a passport takes ≈ 8 s in the scanner,
   a legal folder ≈ 2.3 s per person, the copy on the way to the warehouse ≈ 3 s. Moving data between
   machines is instant in real life, so the belts are quick: the time lives in the machines and the line.
   What comes in is UNKNOWN (a plain parcel); the scanner's light turns it into what it is — a black
   passport or a white paper. Nothing jumps: every move is a slide along a belt.
   Demo data only. A person fixing a review or typing a منح number is shortened to 20 s. */
let seed = 11;
const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const PACE = { card: 8 };                               // the average the scanner's estimate uses
// The legal trip runs on the REAL clock (measured on the 19 real folders, 2026-12-19): from the moment the last
// passport of a batch is ready, the folder build takes ≈ 3 s + 1.85 s per person (1 person ≈ 5 s · 20 ≈ 40 s) and
// the OneDrive copy 1.8–4.0 s (size barely matters). The belt INTO the legal machine carries part of the build
// (never more than 80 % of it), the machine does the rest, and the belt to the warehouse is the OneDrive copy —
// so the folder reaches the warehouse the second the real one would be ready.
const buildTime = N => (3 + 1.85 * N) * (0.88 + 0.24 * rnd());
const copyTime = () => 1.8 + 2.2 * rnd();
const cardTime = () => 6.5 + 5 * rnd() ** 2;            // one item in the scanner: 6.5–11.5 s, ≈ 8 on average
const V = 2.8;                                          // belt speed: the road from the legal machine to the warehouse takes ≈ 3 s
const LAMP_OK = 0.7;                                     // the scanner lamp's green per file read, s (owner, 2026-12-25)
const SLIDE = 0.45, REVEAL = 1.3, MOVE_V = 1.6, REVIEW_P = 0.15, GRANT_P = 0.35, T_FIX = 20;
const TRAY = { w: 1.3, d: 1.0, h: 0.15, floor: 0.04 }, CARD = { w: 0.5, d: 0.7 }, FOLDER = { w: 0.8, h: 0.3, d: 0.6 };
const ITEM_H = { o: 0.04, p: 0.034, d: 0.012 };         // unknown parcel · passport · paper
const Q_GAP = 1.45, TRAY_IN = SCAN_X + Q_GAP;           // the next tray waits half out of the door
const N_TRAY = 8, N_CARD = 140, N_FOLDER = 8;
const IN_LEGAL = LEGAL.z1 - 0.7;                        // deep enough inside the machine to be out of sight
const mkRoute = pts => { let L = 0; pts.len = pts.map((p, i, a) => i ? (L += Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1])) : 0); return pts; };
const routeEnd = r => r.len[r.length - 1];
const ROUTE = {
  A: mkRoute([[SCAN_X, ZM], [XJ, ZM], [XJ, ZA], [EXIT_X, ZA]]),                                         // straight to the warehouse
  B: mkRoute([[SCAN_X, ZM], [XJ, ZM], [XJ, ZB], [LEGAL.inX, ZB], [LEGAL.inX, IN_LEGAL]]),              // into the legal machine
  B2: mkRoute([[LEGAL.outX, IN_LEGAL], [LEGAL.outX, ZB], [EXIT_X, ZB]]),                                // the folder, on to the warehouse
};
// Visas and منح are saved the second their scan ends. So each paper leaves the tray on its own and the LAST part
// of its scan time is its ride: it lands in the warehouse the second it is really saved (a منح that needs a person = a draft).
const RIDE_A = 3.2;
const offTray = (tr, y0) => [[tr.x + IN_DX, y0, ZM], [tr.x - TRAY.w / 2 - 0.05, Math.max(y0, OVER), ZM], [tr.x - TRAY.w / 2 - 0.4, RIDE, ZM], [XJ, RIDE, ZM], [XJ, RIDE, ZA]];
const pathLen = pts => pts.reduce((L, p, i) => i ? L + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1], p[2] - pts[i - 1][2]) : 0, 0);
const say = (kind, isNew) => {                          // the warehouse tells what just landed (demo: new or existing record)
  ST.event = { kind, isNew, t: 2.6 };
  ST.flash[kind === 'folder' ? 1 : 0] = 0.6;
  ST.saves[kind === 'folder' ? 'folders' : 'records']++;
};
function along(r, d) {                                  // the point at distance d along a route
  const L = r.len; let i = 1; while (i < r.length - 1 && L[i] < d) i++;
  const u = clamp((d - L[i - 1]) / (L[i] - L[i - 1]), 0, 1), a = r[i - 1], b = r[i];
  return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
}
function along3(m) {                                    // the point reached along a slide
  const L = m.len; let i = 1; while (i < m.pts.length - 1 && L[i] < m.d) i++;
  const u = clamp((m.d - L[i - 1]) / ((L[i] - L[i - 1]) || 1), 0, 1), a = m.pts[i - 1], b = m.pts[i];
  return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
}
const easeIO = u => u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
const ST = { t: 0, nextIn: 2, id: 0, door: [], trays: [], moves: [], loose: [], legal: [], folders: [], drafts: 0, fixq: [], machineFree: 0, log: [], event: null, saves: { records: 0, folders: 0 },
             stored: 0, lampOk: 0, sealOk: 0, flash: [0, 0] };
const COPY_EST = 2.9;                                   // the measured median OneDrive copy, used until the real one is known
const LIVE = { on: false, poll: true, manual: false, D: 7, epoch: 0, startMs: 0, since: 0, jobs: new Map(), batches: new Map(), folders: new Map(),
               queue: [], timer: 0, busy: false, err: '', okAt: 0, lastAct: null };
function resetFloor() {
  Object.assign(ST, { t: 0, nextIn: 2, door: [], trays: [], moves: [], loose: [], legal: [], folders: [], drafts: 0, fixq: [], machineFree: 0, log: [],
    event: null, saves: { records: 0, folders: 0 }, stored: 0, lampOk: 0, sealOk: 0, flash: [0, 0] });
}
let beltShift = 0;

function makeBatch() {                                  // a new معاملة (passports → legal machine) or a few visas / منح (→ straight on)
  const legal = rnd() < 0.6, N = legal ? 6 + Math.floor(rnd() * 7) : 1 + Math.floor(rnd() * 3);
  const b = { id: ++ST.id, kind: legal ? 'B' : 'A', N, cards: [] };
  let flagged = 0;
  for (let i = 0; i < N; i++) {
    const c = { review: false, grant: false };
    if (legal && flagged < 2 && rnd() < REVIEW_P) { c.review = true; flagged++; }
    b.cards.push(c);
  }
  if (!legal && rnd() < GRANT_P) b.cards[Math.floor(rnd() * N)].grant = true;
  if (legal) ST.legal.push({ id: b.id, N, arrived: 0, inReview: 0, scanDone: false, tReady: null, Tb: buildTime(N), copyT: copyTime() });
  return b;
}
function move(pts, k, then, v = MOVE_V, card = null) {               // a slide along straight pieces, never a jump
  let L = 0; const len = pts.map((p, i, a) => i ? (L += Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1], p[2] - a[i - 1][2])) : 0);
  ST.moves.push({ pts, len, d: 0, v, k, then, card });
}
const kindOf = b => b.k || (b.kind === 'B' ? 'p' : 'd');   // live trays carry each file's own kind
const jobOf = id => ST.legal.find(L => L.id === id);
function readyCheck(L) {                                // every passport read and none in review → the real build starts now (or when the machine is free)
  if (!L || L.tReady != null || !L.scanDone || L.inReview) return false;
  L.tReady = ST.t; L.realStart = Math.max(ST.t, ST.machineFree); L.finish = L.realStart + L.Tb; ST.machineFree = L.finish;
  return true;
}
const rideV = (L, len) => len / Math.min(len / V, 0.8 * L.Tb);   // a belt that carries part of the build: slower than the build, never longer than 80 % of it
const stackY = (n, k) => SY + TRAY.floor + n * ITEM_H[k];
const OVER = SY + TRAY.h + 0.02;
const RIDE = SY + 0.026;                                // what rides a belt lies on its slats (0.012) and clears the turntable's hub (0.024): a paper is thinner than a slat (owner, 2026-12-25: "moving under the belt lines")                        // just clear of a tray's wall

function advance(dt) {                                  // the rules only; nothing is drawn here
  ST.t += dt;
  beltShift = (beltShift + V * dt) % SLAT_GAP;
  ST.lampOk = Math.max(0, ST.lampOk - dt); ST.sealOk = Math.max(0, ST.sealOk - dt);
  ST.flash = ST.flash.map(f => Math.max(0, f - dt));
  if (ST.event && (ST.event.t -= dt) <= 0) ST.event = null;

  ST.nextIn -= dt;                                      // a new batch is dropped at the door every 40–75 s
  if (ST.nextIn <= 0) { ST.door.push(makeBatch()); ST.nextIn = 40 + 35 * rnd(); }
  if (ST.door.length && !ST.trays.some(t => t.st !== 'ride' && t.x > TRAY_IN - TRAY.w - 0.1)) {   // room on the belt: the next tray comes out
    const b = ST.door.shift(), pre = b.pre ? b.N : 0;  // a live folder ticket: its passports are already read (they come from the registry)
    const tr = { b, x: TRAY_IN, z: ZM, st: 'q', i: pre, left: b.N - pre, done: pre, outN: pre, cur: null, pending: 0, age: 0, r: null, d: 0, hold: 0 };
    ST.trays.push(tr); b.tray = tr;
  }

  const line = ST.trays.filter(t => t.st === 'q' || t.st === 'scan').sort((a, b) => a.x - b.x);   // the line in front of the scanner
  line.forEach((tr, k) => {
    if (tr.st !== 'q') return;
    const target = k ? Math.max(SCAN_X, line[k - 1].x + Q_GAP) : SCAN_X, dist = tr.x - target;
    if (dist > 0) tr.x -= Math.min(dist, Math.min(V, 0.3 + dist * 2.5) * dt);
    if (!k && tr.x - SCAN_X < 0.002) { tr.x = SCAN_X; tr.st = 'scan'; }
  });

  for (const tr of ST.trays) {
    tr.age += dt;
    if (tr.b.live && tr.st === 'scan') { liveScan(tr, dt); continue; }
    if (tr.st === 'scan') {                             // one item at a time: the light reads it and it becomes what it is
      const A = tr.b.kind === 'A';
      if (!tr.cur && tr.i < tr.b.N) { const T = cardTime(); tr.cur = { t: 0, T, out: false, outAt: T - (A ? RIDE_A : SLIDE) }; }
      const c = tr.cur;
      if (c) {
        c.t += dt;
        if (!c.out && c.t >= c.outAt) {                 // read: where it goes depends on what it is
          c.out = true; tr.left--; tr.pending++;
          const k = kindOf(tr.b), wx = tr.x + IN_DX, y0 = stackY(tr.left, 'o'), card = tr.b.cards[tr.i], due = ST.t + (c.T - c.t);
          if (A) {                                      // a visa / منح: alone, straight on — it lands the second it is saved (a منح needing its number = a draft)
            const pts = offTray(tr, y0).concat([[EXIT_X, RIDE, ZA]]);
            move(pts, 'd', () => {
              tr.pending--; ST.log.push({ path: card.grant ? 'منح→draft' : 'visa', late: +(ST.t - due).toFixed(2) });
              if (card.grant) { ST.drafts++; ST.fixq.push({ t: 0, done: () => ST.stored++ }); }
              else ST.stored++;
              say('visa', rnd() < 0.15);
            }, pathLen(pts) / (c.T - c.t));
          } else {                                      // a passport: saved to the registry now; it stays with its batch for the folder
            const y1 = stackY(tr.outN++, k), pts = [[wx, y0, tr.z], [tr.x, Math.max(y0, y1, OVER - 0.02), tr.z], [tr.x - IN_DX, y1, tr.z]];
            move(pts, k, () => { tr.pending--; tr.done++; if (card.review) { ST.drafts++; ST.fixq.push({ t: 0 }); } say('passport', rnd() < 0.8); ST.log.push({ path: 'passport→registry', late: +(ST.t - due).toFixed(2) }); },
                 pathLen(pts) / (c.T - c.t));
          }
        }
        if (c.t >= c.T) { tr.i++; tr.cur = null; ST.lampOk = LAMP_OK; }
      }
      if (tr.i >= tr.b.N && !tr.cur && !tr.pending) {
        if (A) { tr.st = 'vanish'; tr.age = 0; }       // its papers are all in: the empty tray is done
        else {
          tr.st = 'ride'; tr.r = ROUTE.B; tr.d = 0; tr.v = V;
          const L = jobOf(tr.b.id); L.scanDone = true; if (readyCheck(L)) tr.v = rideV(L, routeEnd(ROUTE.B));
        }
      }
    } else if (tr.st === 'vanish') {
      if (tr.age >= T_POP) tr.gone = true;
    } else if (tr.st === 'ride') {                      // a legal batch on its way: the belt carries part of the build
      tr.d += tr.v * dt; [tr.x, tr.z] = along(tr.r, tr.d);
      if (tr.d >= routeEnd(tr.r)) { tr.gone = true; const L = jobOf(tr.b.id); if (L) L.arrived += tr.done; }
    }
  }
  ST.trays = ST.trays.filter(t => !t.gone);

  for (const m of ST.moves) { m.d += m.v * dt; if (m.d >= m.len[m.len.length - 1]) m.gone = true; }
  const landed = ST.moves.filter(m => m.gone); ST.moves = ST.moves.filter(m => !m.gone); landed.forEach(m => m.then && m.then());

  for (const it of ST.fixq) it.t += dt;                 // a person reviews the draft: it turns final inside the warehouse, nothing moves
  while (!LIVE.on && ST.fixq.length && ST.fixq[0].t >= T_FIX) { const f = ST.fixq.shift(); ST.drafts = Math.max(0, ST.drafts - 1); if (f.done) f.done(); }
  for (const l of ST.loose) { l.d += (l.v || V) * dt; if (l.d >= routeEnd(l.r)) { l.gone = true; l.end(); } }
  ST.loose = ST.loose.filter(l => !l.gone);

  for (const L of ST.legal) {                          // never built with a person missing; out on the real finish time
    if (L.tReady == null) continue;
    if (L.inAt == null && L.arrived >= L.N) L.inAt = ST.t;
    if (L.inAt != null && ST.t >= L.finish && !L.out && (!L.live || L.finishKnown)) {
      L.out = true; ST.sealOk = 0.8;
      ST.folders.push({ d: 0, N: L.N, L: L.live ? L : null, v: routeEnd(ROUTE.B2) / (isFinite(L.copyT) ? L.copyT : COPY_EST), due: Math.max(L.finish, L.inAt) + L.copyT, real: L.finish + L.copyT - L.tReady, tReady: L.tReady });
    }
  }
  ST.legal = ST.legal.filter(L => !L.out);
  for (const f of ST.folders) {
    if (f.L) liveFolderPace(f);
    f.d += f.v * dt;
    if (f.d >= routeEnd(ROUTE.B2)) {
      f.gone = true; ST.stored++; say('folder');
      ST.log.push(f.L ? { path: 'live·folder', N: f.N, late: f.L.tM != null ? +(ST.t - f.L.tM).toFixed(2) : null } : { path: 'folder', N: f.N, late: +((ST.t - f.tReady) - f.real).toFixed(2) }); if (ST.log.length > 400) ST.log.shift();
    }
  }
  ST.folders = ST.folders.filter(f => !f.gone);
}

const fontOf = v => getComputedStyle(document.documentElement).getPropertyValue(v);
function paintFace(sc, x, W, H) {                       // the intake screen: KFACE units (1024 wide) — the close-up page draws the same thing as text
  const bg = darker(T.beltTop, 0.35).getStyle(), gold = T.accent.getStyle(), ink = T.machine.getStyle(), f = px => `${px}px ${fontOf('--sans')}`;
  x.fillStyle = bg; x.fillRect(0, 0, W, H);
  x.strokeStyle = gold; x.lineWidth = KFACE.frame[1]; x.strokeRect(KFACE.frame[0], KFACE.frame[0], W - 2 * KFACE.frame[0], H - 2 * KFACE.frame[0]);
  x.direction = 'rtl'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillStyle = ink; x.font = '700 ' + f(KFACE.t1); x.fillText('إدخال الملفات', W / 2, H * KFACE.title);
  for (const [, name, cy] of KFACE.doors) {
    x.strokeStyle = gold; x.lineWidth = KFACE.line; x.strokeRect(W * KFACE.bx, H * cy - KFACE.bh / 2, W * (1 - 2 * KFACE.bx), KFACE.bh);
    x.fillStyle = gold; x.font = '700 ' + f(KFACE.t2); x.fillText(name, W / 2, H * cy + 4);
  }
}
function clockNow() {                                   // what the warehouse clock says: everything now on the floor is in within ~m:ss
  const e = etaWarehouse(), dr = ST.drafts ? ` · ${ST.drafts} مسودة` : '';   // drafts are IN: they never hold the clock, it only names them
  if (e >= 0.5) return { cap: 'الكل في المخزن خلال' + dr, big: '~' + mmss(Math.max(1, e)), tone: 'gold', mono: true };
  return { cap: 'الكل في المخزن' + dr, big: '0:00', tone: 'dim', mono: true };
}
function tickClock() {
  const c = R.clock; if (!c) return;
  const v = clockNow(), key = v.cap + v.big;
  if (key !== c.key) { c.key = key; c.v = v; c.dirty = true; }
}
const MON_CARDS = [['people', 'الموظفين', 523, 987, 200, 475], ['legal', 'المعاملات', 37, 501, 200, 475]];   // V3's two doors, right to left · x0..x1 in MFACE units (set by paintMon)
const MON_CY = [200, 475];                                                              // their top · bottom (set by paintMon: they rise when the review button shows, as in V3)
// V3's own icons (v3/index.html), drawn from the same path data: the doors' people · folder, the top's theme · sign-out
const V3_ICON = {
  people: ['M12.5 8a3.5 3.5 0 1 1-7 0a3.5 3.5 0 1 1 7 0', 'M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5', 'M15.5 4.6a3.5 3.5 0 0 1 0 6.8', 'M17.6 14.7c2 .8 3.3 2.6 3.9 5.3'],
  legal: ['M3 7.5V18a1.5 1.5 0 0 0 1.5 1.5h15A1.5 1.5 0 0 0 21 18V9.5A1.5 1.5 0 0 0 19.5 8h-7.3l-2-2.5H4.5A1.5 1.5 0 0 0 3 7z'],
  theme: ['M20.5 12a8.5 8.5 0 1 1-17 0a8.5 8.5 0 1 1 17 0'], themeFill: 'M12 3.5a8.5 8.5 0 0 1 0 17z',
  out: ['M12 3v9M18.4 6.6a9 9 0 1 1-12.8 0'],
};
function v3Icon(g, key, cx, cy, size, col, lw) {
  g.save(); g.translate(cx - size / 2, cy - size / 2); g.scale(size / 24, size / 24);
  g.strokeStyle = col; g.lineWidth = lw; g.lineCap = 'round'; g.lineJoin = 'round';
  for (const d of V3_ICON[key]) g.stroke(new Path2D(d));
  if (key === 'theme') { g.fillStyle = col; g.fill(new Path2D(V3_ICON.themeFill)); }
  g.restore();
}
function rrect(g, x, y, w, h, r) { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); }
function paintMon(sc, g, W, H) {                        // MFACE units (1024 × 640): V3's HOME as it really is (owner, 2026-12-25), at 1.25 × its CSS (v3.css): green the second something lands
  const port = H > W, k = port ? 2.9 : 1.25, f = (px, w = 600) => `${w} ${px * k}px ${fontOf('--sans')}`;   // upright (phone): V3 as a ~350 px phone shows it
  g.fillStyle = sc.bg; g.fillRect(0, 0, W, H);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl';
  const cw = port ? W - 2 * 20 * k : 760 * k, x0 = (W - cw) / 2;   // .v3-main / .v3-top: max-width 760, centred (a phone: its padding each side)
  v3Icon(g, 'out', x0 + 20 * k, 36 * k, 20 * k, sc.muted, 1.7);   // the top: theme · sign-out, quiet, at its end (RTL → left)
  v3Icon(g, 'theme', x0 + 64 * k, 36 * k, 20 * k, sc.muted, 1.7);
  const pill = sc.n > 0, ph = 44 * k, dh = (port ? 160 : 220) * k, gap = (port ? 14 : 18) * k;   // a phone (V3 ≤ 560 px): one column, cards 160 high, gap 14
  const rows = port ? 2 * dh + gap : dh;
  const mTop = 56 * k + 28 * k, mBot = H - 28 * k - 28 * k, block = rows + (pill ? 24 * k + ph : 0), y0 = (mTop + mBot) / 2 - block / 2;
  const dw = (cw - gap) / 2, C = MON_CARDS;
  if (port) { C[0].splice(2, 4, x0, x0 + cw, y0, y0 + dh); C[1].splice(2, 4, x0, x0 + cw, y0 + dh + gap, y0 + 2 * dh + gap); }   // الموظفين first = on top
  else { C[0].splice(2, 4, x0 + dw + gap, x0 + cw, y0, y0 + dh); C[1].splice(2, 4, x0, x0 + dw, y0, y0 + dh); }   // الموظفين first = on the right
  MON_CY[0] = y0; MON_CY[1] = y0 + rows;
  MON_CARDS.forEach(([key, label, a, b, t], i) => {      // .v3-door: card, 1px line, radius 20, shadow · its icon 58 (phone 50) in the gold · its name 22/600
    const on = sc.on[i], cx = (a + b) / 2, cy = t + dh / 2;
    g.save(); g.shadowColor = sc.shade; g.shadowBlur = 28 * k; g.shadowOffsetY = 8 * k;
    rrect(g, a, t, b - a, dh, 20 * k); g.fillStyle = sc.card; g.fill(); g.restore();
    if (on) { rrect(g, a, t, b - a, dh, 20 * k); g.fillStyle = sc.okTint; g.fill(); }
    rrect(g, a + 1, t + 1, b - a - 2, dh - 2, 20 * k); g.strokeStyle = on ? sc.ok : sc.line; g.lineWidth = on ? 4 : 2; g.stroke();
    v3Icon(g, key, cx, cy - (port ? 20 : 26) * k, (port ? 50 : 58) * k, on ? sc.ok : sc.gold, 1.35);
    g.fillStyle = sc.ink; g.font = f(22); g.fillText(label, cx, cy + (port ? 30 : 34) * k);
  });
  if (pill) {                                            // .v3-review: only while something waits — ⚑ · بانتظار المراجعة · [n]
    const n = String(sc.n), yc = y0 + rows + 24 * k + ph / 2;
    g.font = f(15, 400); const tw = g.measureText('بانتظار المراجعة').width, fw = g.measureText('⚑').width;
    g.font = `600 ${13 * k}px ${fontOf('--mono')}`; const nw = Math.max(28 * k, g.measureText(n).width + 18 * k), nh = 24 * k;
    const pw = 14 * k + fw + 10 * k + tw + 10 * k + nw + 18 * k, px = W / 2 - pw / 2, r = px + pw;
    rrect(g, px, yc - ph / 2, pw, ph, ph / 2); g.fillStyle = sc.panel; g.fill(); g.strokeStyle = sc.line; g.lineWidth = 2; g.stroke();
    g.font = f(15, 400); g.fillStyle = sc.gold; g.fillText('⚑', r - 14 * k - fw / 2, yc);
    g.fillStyle = sc.ink2; g.fillText('بانتظار المراجعة', r - 14 * k - fw - 10 * k - tw / 2, yc + 1);
    const nx = px + 18 * k; rrect(g, nx, yc - nh / 2, nw, nh, nh / 2); g.strokeStyle = sc.line; g.lineWidth = 2; g.stroke();
    g.font = `600 ${13 * k}px ${fontOf('--mono')}`; g.fillStyle = sc.gold; g.direction = 'ltr'; g.fillText(n, nx + nw / 2, yc + 1); g.direction = 'rtl';
  }
  const gl = g.createLinearGradient(0, 0, W, H * 1.4);  // the glass: a soft light from the top corner and one clean streak across it, as the close-up wears
  gl.addColorStop(0, sc.sheen); gl.addColorStop(0.28, sc.clear); gl.addColorStop(0.4, sc.clear); gl.addColorStop(0.405, sc.sheen2); gl.addColorStop(0.47, sc.sheen3); gl.addColorStop(0.475, sc.clear);
  g.fillStyle = gl; g.fillRect(0, 0, W, H);
  const top = g.createLinearGradient(0, 0, 0, H * 0.12); top.addColorStop(0, sc.sheen3); top.addColorStop(1, sc.clear);
  g.fillStyle = top; g.fillRect(0, 0, W, H * 0.12);
  g.strokeStyle = sc.rim; g.lineWidth = 3; g.strokeRect(1.5, 1.5, W - 3, H - 3);   // the glass's own bright edge
}
function paintClock(sc, g, W, H) {                      // units: 1024 × 501
  const v = sc.v || clockNow();
  g.fillStyle = sc.bg; g.fillRect(0, 0, W, H);
  g.strokeStyle = sc.gold; g.lineWidth = 8; g.strokeRect(14, 14, W - 28, H - 28);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const cap = sc.H >= 46;                                // seen small (from far): no caption, the time takes the whole face; up close the caption returns
  if (cap) {                                            // the caption shrinks to fit (a draft count makes it longer)
    g.direction = 'rtl'; g.fillStyle = sc.dim; let fs = H * 0.2; g.font = `600 ${Math.round(fs)}px ${fontOf('--sans')}`;
    const w = g.measureText(v.cap).width; if (w > W * 0.84) { fs *= W * 0.84 / w; g.font = `600 ${Math.round(fs)}px ${fontOf('--sans')}`; }
    g.fillText(v.cap, W / 2, H * 0.24);
  }
  g.fillStyle = sc[v.tone];
  if (v.mono) { g.direction = 'ltr'; g.font = `600 ${Math.round(H * (cap ? 0.46 : 0.62))}px ${fontOf('--mono')}`; }
  else { g.direction = 'rtl'; g.font = `700 ${Math.round(H * (cap ? 0.34 : 0.44))}px ${fontOf('--sans')}`; }
  g.fillText(v.big, W / 2, H * (cap ? 0.65 : 0.54));
}

function drawState() {                                  // draw the state
  const c = { o: 0, p: 0, d: 0 }, mesh = { o: R.oCards, p: R.pCards, d: R.dCards };
  let nt = 0, nf = 0;
  const put = (m, i, x, y, z, sx = 1, sy = sx, sz = sx) => { _m4.compose(_pos.set(x, y, z), _q0, _scl.set(sx, sy, sz)); m.setMatrixAt(i, _m4); };
  const item = (k, x, y, z, sx = 1, s = 1) => { if (c[k] < N_CARD && sx > 0.001) put(mesh[k], c[k]++, x, y, z, sx * s, s, s); };
  let sweep = null;                                     // the scanner's light during the final pass
  for (const tr of ST.trays) {
    if (nt >= N_TRAY) break;
    const s = Math.max(0.001, easeIO(Math.min(1, tr.st === 'vanish' ? 1 - tr.age / T_POP : tr.age / T_POP))), k = kindOf(tr.b), wx = tr.x + IN_DX * s;
    put(R.trays, nt, tr.x, SY, tr.z, s); put(R.trayShadows, nt, tr.x, SY, tr.z, s); nt++;
    const cur = tr.st === 'scan' && tr.cur && !tr.cur.out ? tr.cur : null;
    const u = cur ? clamp((cur.t - (cur.outAt - REVEAL)) / REVEAL, 0, 1) : 0;
    for (let i = 0; i < tr.left; i++) {
      const y = SY + (TRAY.floor + i * ITEM_H.o) * s;
      if (i === tr.left - 1 && u > 0) {                 // the light turns the top parcel into what it is, as it passes
        const w = CARD.w, edge = wx + w / 2 - u * w;
        item(k, edge + u * w / 2, y, tr.z, u);
        item('o', wx - w / 2 + (1 - u) * w / 2, y, tr.z, 1 - u);
        sweep = edge;
      } else item('o', wx, y, tr.z, 1, s);
    }
    for (let i = 0; i < tr.done; i++) item(k, tr.x - IN_DX * s, SY + (TRAY.floor + i * ITEM_H[k]) * s, tr.z, 1, s);
  }
  let nr = 0, nd = 0; const tag = (card, k, x, y, z) => { if (!card) return; if (card.ready && nr < N_CARD) put(R.ready, nr++, x, y + ITEM_H[k] + 0.001, z); else if (card.drafted && nd < N_CARD) put(R.draft, nd++, x, y + ITEM_H[k] + 0.001, z); };
  for (const m of ST.moves) { const [x, y, z] = along3(m); item(m.k, x, y, z); tag(m.card, m.k, x, y, z); }
  for (const l of ST.loose) { const [x, z] = along(l.r, l.d); item(l.k, x, RIDE, z); tag(l.card, l.k, x, RIDE, z); }
  R.ready.count = nr; R.ready.instanceMatrix.needsUpdate = true; R.draft.count = nd; R.draft.instanceMatrix.needsUpdate = true;
  for (const f of ST.folders) { if (nf >= N_FOLDER) break; const [x, z] = along(ROUTE.B2, f.d); put(R.folders, nf, x, SY, z); put(R.folderShadows, nf, x, SY, z); nf++; }
  for (const [m, n] of [[R.trays, nt], [R.trayShadows, nt], [R.oCards, c.o], [R.pCards, c.p], [R.dCards, c.d], [R.folders, nf], [R.folderShadows, nf]]) { m.count = n; m.instanceMatrix.needsUpdate = true; }

  // the scanner: its light sweeps the parcel on top, then one last pass turns it; the arm fills as the batch is read
  const sc = ST.trays.find(t => t.st === 'scan');
  const reading = sc && sc.cur && !sc.cur.out;
  R.scan.visible = !!reading;
  if (reading) {
    const top = stackY(sc.left, 'o');
    R.scan.position.set(sweep !== null ? sweep : sc.x + IN_DX + 0.18 * Math.cos(2 * Math.PI * sc.cur.t / 1.6), 0, sc.z);
    R.scanBar.position.y = top + 0.26; R.scanEye.position.y = top + 0.231; R.scanGlow.position.y = top + 0.004; R.scanLine.position.y = top + 0.006;
    R.scanCurtain.position.y = top + 0.117; R.scanCurtain.scale.y = 0.23;
    const fl = calm ? 0.9 : 0.86 + 0.14 * Math.sin(performance.now() / 23);   // a laser's faint shimmer
    R.scanGlow.material.opacity = 0.8 * fl; R.scanCurtain.material.opacity = 0.75 * fl;
  }
  R.lamp.material.color.copy(ST.lampOk > 0 ? T.ok : reading ? T.accent : T.lamp);   // green for a moment for every file read (it wins over the next read)
  R.lampOkHalo.visible = ST.lampOk > 0; if (ST.lampOk > 0) R.lampOkHalo.material.opacity = 0.85 * Math.min(1, ST.lampOk / 0.25);
  const p = sc ? Math.min(1, (sc.i + (sc.cur ? Math.min(1, sc.cur.t / sc.cur.T) : 0)) / sc.b.N) : 0;
  R.armFill.visible = !!sc; R.armFill.scale.z = Math.max(0.0001, p * ARM_BAR.len * SCAN_K);

  // the house of law: the seal fills like a clock while a folder is made, then shows green
  const bld = ST.legal.filter(L => L.inAt != null).sort((a, b) => a.finish - b.finish)[0];
  const s0 = bld ? Math.max(bld.inAt, bld.realStart) : 0;
  const v = ST.sealOk > 0 ? 1 : bld ? clamp((ST.t - s0) / Math.max(0.001, bld.finish - s0), 0, 1) : 0;
  R.sealFill.visible = v > 0; R.sealFill.geometry.setDrawRange(0, Math.ceil(v * SEAL_SEG) * 3);
  R.sealFill.material.color.copy(ST.sealOk > 0 ? T.ok : T.accent);
  { const m = R.mon, a = ST.flash[0] > 0, b = ST.flash[1] > 0;   // the monitor blinks (employees · المعاملات) and counts the drafts
    const w = waiting(); if (m.on[0] !== a || m.on[1] !== b || m.n !== w) { m.on = [a, b]; m.n = w; m.dirty = true; } }
  tickClock();
}
function sim(dt) { advance(dt); layoutSlats(beltShift); drawState(); }
let lifeT = 0;
function life(dt) {                                     // what moves on its own: the vents turn, the lamps and the monitor breathe (still, with reduced motion)
  lifeT += dt;
  const br = calm ? 0.5 : 0.5 + 0.5 * Math.sin(lifeT * 1.6);
  if (!calm) for (const v of R.vents || []) v.rotation.y += dt * v.spin;
  for (const h of R.halos || []) h.material.opacity = h.base * (calm ? 1 : 0.82 + 0.18 * Math.sin(lifeT * 1.1 + h.ph));
  if (R.monGlow) R.monGlow.material.opacity = R.monGlow.base * (0.8 + 0.2 * br);
  if (R.monLed) R.monLed.material.opacity = 0.35 + 0.65 * br;
  if (R.revLamp) { const L = R.revLamp, lit = waiting() > 0, p = calm ? 1 : 0.85 + 0.15 * Math.sin(lifeT * 2.4);   // the review lamp: a slow beacon while a case waits, dark when none
    if (L.lit !== lit) { L.lit = lit; L.lens.material.map = lit ? L.on : L.off; L.glow.visible = L.hal.visible = L.spr.visible = lit; }
    if (lit) { L.glow.material.opacity = L.glow.base * p; L.hal.material.opacity = L.hal.base * p; L.spr.material.opacity = L.spr.base * p; } }
}
for (let i = 0; i < 2400; i++) advance(0.1);           // open on a floor that has been running for four minutes

/* ---------- camera: fixed isometric home, small moves around it ---------- */
const ISO_PHI = Math.acos(1 / Math.sqrt(3)), HOME = { theta: Math.PI / 4, phi: ISO_PHI };
// a tall screen (phone): the factory is wide and the screen narrow, so the WIDTH sets how close it can be — only the turn changes that
// (tilt does not: measured 30.66 at 54.7°, 45° and 38° alike). At 80° the flow runs down the screen (warehouse → legal → scanner),
// and a steeper 42° tilt stretches it to fill the height — everything in view, nothing cropped (owner, 2026-12-23: "clear as the pc look").
const PHONE = { t0: 45, t1: 80, phi: 42 };   // the isometric angle: every axis foreshortened alike (35.26° above the ground)
const homeT = new THREE.Vector3();                      // where the home view looks (fitted to the screen)
const FIT = [];                                         // points the home view must show: the floor and the tops of the tall blocks
for (const x of [FLOOR.x0, FLOOR.x1]) for (const z of [FLOOR.z0, FLOOR.z1]) FIT.push(new THREE.Vector3(x, -0.3, z), new THREE.Vector3(x, 0, z));
for (const x of [FLOOR.x0 + 0.7, FLOOR.x1 - 0.7]) for (const z of [FLOOR.z0 + 0.7, FLOOR.z1 - 0.7]) FIT.push(new THREE.Vector3(x, -0.86, z));
for (const [x0, x1, z0, z1, h] of [[WR.x0, WR.x1, WR.z0, WR.z1, WH.h], [LE.x0, LE.x1, LE.z0, LE.z1, LE.y1]])
  for (const x of [x0, x1]) for (const z of [z0, z1]) FIT.push(new THREE.Vector3(x, h, z));
for (const x of [WR.x0, WR.x1]) FIT.push(new THREE.Vector3(x, WR.top + 0.16, WR.zm));
for (const x of [LE.x0, LE.x1]) FIT.push(new THREE.Vector3(x, LE.top, (LE.z0 + LE.z1) / 2));
const CORE = [];                                        // a phone's home fits what is BUILT (every standing block), not the empty floor round it (filled by isoFinish)
const PC_THETA = 69;   // the PC's home angle (owner, 2026-12-25: «make the default camera for the PC as this» = the far-left turn, 45° + ARC)
const ARC = 0.42, TILT_UP = 0.14, TILT_DOWN = 0.08;     // how far the view may turn (radians)
const CLOSE_H = 5.2;                                    // the closest zoom shows this many units top to bottom
let camera = null, controls = null, baseDist = 40, viewH = 10, lastAspect = 1, tall = false, phone = false;
let tween = null, springTimer = 0, turning = 0, moved = false;   // moved: the user has left the home view
const _off = new THREE.Vector3(), _sph = new THREE.Spherical(), _v = new THREE.Vector3();

// a tall phone screen looks more along the lines so the floor fills it better
const isTall = a => a < 0.8;
// a PHONE = tall AND narrow (CSS px): a tall desktop window (the app's side pane) keeps the PC view exactly as it was (owner, 2026-12-23)
const isPhone = (a, w) => a < 0.8 && w < 640;
function getView() {
  _off.copy(camera.position).sub(controls.target); _sph.setFromVector3(_off);
  return { theta: _sph.theta, phi: _sph.phi, dist: _sph.radius, zoom: camera.zoom, target: controls.target.clone() };
}
function setView(v, target = controls.target) {
  target.copy(v.target); _sph.set(v.dist, v.phi, v.theta); _off.setFromSpherical(_sph);
  camera.position.copy(target).add(_off); camera.lookAt(target);
  if (camera.zoom !== v.zoom) { camera.zoom = v.zoom; camera.updateProjectionMatrix(); }
}
function lens(a) {                                      // size the view so it shows viewH world units top to bottom
  if (camera.isPerspectiveCamera) { baseDist = viewH / (2 * Math.tan(rad(camera.fov / 2))); camera.near = baseDist * 0.25; camera.far = baseDist * 3; }
  else { baseDist = 80; camera.left = -viewH * a / 2; camera.right = viewH * a / 2; camera.top = viewH / 2; camera.bottom = -viewH / 2; }
  camera.updateProjectionMatrix();
}
function fitHome(w, h, a) {                             // the home view = the whole floor, centred in the space above the bar
  // the space it may fill: on a wide screen the corner pills and the turn pill sit beside the board; on a tall one, between them (2026-12-23)
  // the PC too keeps the floor clear of the turn pill, with air round it (owner, 2026-12-25: «when the user lands, zoom it out»)
  const tb = $('#turn') ? $('#turn').getBoundingClientRect().top : 0, cb = phone && $('#corner') ? $('#corner').getBoundingClientRect().bottom : 0;
  const barTop = phone ? (tb || h) : (tb ? tb - 18 : h), top = phone ? Math.max(50, cb + 10) : 78, side = phone ? 12 : 64;
  const ax0 = -1 + side / w, ax1 = 1 - side / w, ay1 = 1 - 2 * top / h, ay0 = -1 + 2 * (h - barTop + 14) / h;
  const right = new THREE.Vector3(), up = new THREE.Vector3();
  for (let i = 0; i < 4; i++) {
    lens(a); setView({ theta: HOME.theta, phi: HOME.phi, dist: baseDist, zoom: 1, target: homeT }); camera.updateMatrixWorld();
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const p of (phone && CORE.length ? CORE : FIT)) { _v.copy(p).project(camera); x0 = Math.min(x0, _v.x); x1 = Math.max(x1, _v.x); y0 = Math.min(y0, _v.y); y1 = Math.max(y1, _v.y); }
    right.setFromMatrixColumn(camera.matrixWorld, 0); up.setFromMatrixColumn(camera.matrixWorld, 1); up.y = 0;
    const dx = (x0 + x1) / 2 - (ax0 + ax1) / 2, dy = (y0 + y1) / 2 - (ay0 + ay1) / 2;
    homeT.addScaledVector(right, dx * viewH * a / 2).addScaledVector(up, dy * (viewH / 2) / up.lengthSq());
    viewH *= Math.max((x1 - x0) / (ax1 - ax0), (y1 - y0) / (ay1 - ay0));
  }
  lens(a);
}
function makeCamera() {
  const w = stage.clientWidth, h = stage.clientHeight, a = w / h;
  lastAspect = a; tall = isTall(a); phone = isPhone(a, w); viewH = 18; homeT.set(0.2, 0.9, -0.8);
  HOME.theta = rad(tall ? 68 : PC_THETA);
  if (controls) controls.dispose();
  camera = opt.cam === 'depth' ? new THREE.PerspectiveCamera(16, a, 1, 200)      // long lens: looks isometric, still shows depth when it moves
                               : new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 260); // true flat projection
  controls = new MapControls(camera, canvas);
  HOME.phi = phone ? rad(PHONE.phi) : ISO_PHI;
  if (phone) {                                           // a phone: turn the board until it fills the most of the tall screen (owner, 2026-12-23: "it seems far")
    let best = null;
    for (let d = PHONE.t0; d <= PHONE.t1; d += 2.5) {
      HOME.theta = rad(d); viewH = 18; homeT.set(0.2, 0.9, -0.8); fitHome(w, h, a);
      if (!best || viewH < best.v) best = { d, v: viewH };
    }
    HOME.theta = rad(best.d); viewH = 18; homeT.set(0.2, 0.9, -0.8);
  }
  fitHome(w, h, a);
  setView({ theta: HOME.theta, phi: HOME.phi, dist: baseDist, zoom: 1, target: homeT });
  controls.enableDamping = !calm; controls.dampingFactor = 0.09;
  controls.rotateSpeed = 0.5; controls.zoomSpeed = 0.9; controls.panSpeed = 1;
  controls.minAzimuthAngle = HOME.theta - ARC; controls.maxAzimuthAngle = HOME.theta + ARC;
  controls.minPolarAngle = HOME.phi - TILT_UP; controls.maxPolarAngle = HOME.phi + TILT_DOWN;
  controls.minDistance = baseDist * CLOSE_H / viewH; controls.maxDistance = baseDist * 1.1;
  controls.minZoom = 0.9; controls.maxZoom = viewH / CLOSE_H;
  controls.addEventListener('start', () => { tween = null; moved = true; controls.enableDamping = !calm; clearTimeout(springTimer); });
  controls.addEventListener('end', springBack);
  controls.update(); moved = false;
}
function goTo(to, ms = 700) { if (calm) ms = 1; tween = { from: getView(), to: { ...getView(), ...to }, t: 0, ms }; controls.enableDamping = false; }
function springBack() {                                 // a turn is a peek: it eases back to the home angle
  clearTimeout(springTimer);
  springTimer = setTimeout(() => { if (!turning) goTo({ theta: HOME.theta, phi: HOME.phi }, 650); }, 450);
}
function goHome() { clearTimeout(springTimer); lastGlide = null; goTo({ theta: HOME.theta, phi: HOME.phi, dist: baseDist, zoom: 1, target: homeT.clone() }, 800); tween.home = true; }

function cameraStep(dt) {
  if (KS.on) { kioskStep(dt); placePanel(); return; }   // at the door's screen: the walk-up owns the camera
  if (turning) {
    const v = getView(); v.theta = clamp(v.theta + turning * 1.0 * dt, HOME.theta - ARC, HOME.theta + ARC); setView(v);
  } else if (tween) {
    tween.t += dt * 1000; const u = Math.min(1, tween.t / tween.ms), e = 1 - Math.pow(1 - u, 3), a = tween.from, b = tween.to;
    const L = (x, y) => x + (y - x) * e;
    setView({ theta: L(a.theta, b.theta), phi: L(a.phi, b.phi), dist: L(a.dist, b.dist), zoom: L(a.zoom, b.zoom), target: a.target.clone().lerp(b.target, e) });
    if (u >= 1) { if (tween.home) moved = false; tween = null; controls.enableDamping = !calm; }
  }
  controls.update();
  const t = controls.target;                            // never slide off the floor
  const cx = clamp(t.x, FLOOR.x0 + 1.5, FLOOR.x1 - 1.5), cz = clamp(t.z, FLOOR.z0 + 1.5, FLOOR.z1 - 1.5);
  if (cx !== t.x || cz !== t.z) { camera.position.x += cx - t.x; camera.position.z += cz - t.z; t.x = cx; t.z = cz; }
}
function resize(entries) {
  devBox(entries && entries[0]);
  const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h || !DEV.w || !DEV.h) return;
  if (canvas.width !== DEV.w || canvas.height !== DEV.h) renderer.setSize(DEV.w, DEV.h, false);
  const a = DEV.w / DEV.h;
  if (KS.on) {                                          // at the screen: keep the eye there, just re-fit it
    if (camera.isPerspectiveCamera) camera.aspect = a; else { camera.left = -viewH * a / 2; camera.right = viewH * a / 2; }
    camera.updateProjectionMatrix(); if (!KS.tw) setView(kioskView()); placePanel(); return;
  }
  if ((isPhone(a, w) ? SCAN_PHONE : 1) !== SCAN_K) build();   // phone ⇄ PC: the scanner is rebuilt at its size
  if (!camera || !moved || isTall(a) !== tall || isPhone(a, w) !== phone || Math.abs(a - lastAspect) / lastAspect > 0.1) { makeCamera(); return; }   // still at home: fit the floor to the new size
  if (camera.isPerspectiveCamera) camera.aspect = a; lens(a);
}
function unitsTall() {                                  // how many world units the screen shows top to bottom right now
  return camera.isPerspectiveCamera ? 2 * camera.position.distanceTo(controls.target) * Math.tan(rad(camera.fov / 2)) : viewH / camera.zoom;
}

/* ---------- labels in normal page text, pinned to the floor ---------- */
const LABELS = [
  { st: 'scanner', ar: 'الماسح', en: 'Scanner', p: [GX, GH + 1.1, ZM] },
  { st: 'legal', ar: 'آلة المعاملات', en: 'Legal folders', p: [(LE.x0 + LE.x1) / 2, LE.top + 0.45, (LE.z0 + LE.z1) / 2] },
  { st: 'warehouse', ar: 'المخزن', en: 'Warehouse', p: [(WR.x0 + WR.x1) / 2, WR.top + 0.75, WR.zm] },
  { ar: 'عبر المعاملات', en: 'Via legal folders', p: [(LEGAL.inX + LEGAL.outX) / 2, 0.05, ZB - 0.2], minor: 1, mid: 1 },   // in the gap the road is forced around
];
for (const L of LABELS) {
  const el = document.createElement('div'); el.className = 'f-label' + (L.minor ? ' minor' : '');
  if (L.dot) { const d = document.createElement('i'); d.className = 'dot ' + L.dot; el.append(d); }
  const ar = document.createElement('span'); ar.textContent = L.ar;
  const en = document.createElement('span'); en.className = 'en'; en.dir = 'ltr'; en.textContent = L.en;
  el.append(ar, en); labelsEl.append(el); L.el = el; L.v = new THREE.Vector3(...L.p);
  if (L.st) { el.classList.add('tap'); el.addEventListener('click', () => glideTo(L.st)); }   // a name is also a way in
}
const snapPx = v => (Math.round(v * devicePixelRatio) / devicePixelRatio).toFixed(3);   // land on a whole display pixel
function placeLabels() {
  const w = stage.clientWidth, h = stage.clientHeight, px = h / unitsTall();   // pixels per world unit
  labelsEl.classList.toggle('far', px < 30);            // zoomed out: only the four stations are named
  labelsEl.classList.toggle('compact', px < 40);        // getting small: Arabic only
  for (const L of LABELS) {
    if (L.minor && px < 30) continue;
    _v.copy(L.v).project(camera);
    const ew = L.el.offsetWidth, eh = L.el.offsetHeight;   // offsets in pixels, then snapped: a tag between display pixels is drawn smeared
    L.el.style.transform = `translate(${snapPx((_v.x * 0.5 + 0.5) * w - ew / 2)}px,${snapPx((-_v.y * 0.5 + 0.5) * h - (L.mid ? eh / 2 : eh))}px)`;
  }
}

/* ---------- readouts on the machines: done / total · time left (estimate from the measured averages) ---------- */
const mmss = s => { s = Math.max(0, Math.round(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const READS = {
  wh: { p: [MON.x, MON.y + MON.h / 2 + MON.b + 0.38, MON.z], v: new THREE.Vector3() },   // just over the monitor (it fills the wall between the doors)
};
for (const k in READS) {
  const el = document.createElement('div'); el.className = 'f-read'; el.dir = k === 'eta' ? 'rtl' : 'ltr'; el.dataset.k = k; el.hidden = true;
  readsEl.append(el); READS[k].el = el; READS[k].html = '';
}
/* The one time on the floor (owner, 2026-12-19): about how long until everything on the floor now is in the warehouse.
   It is read from the same timings the floor runs on: each item's own scan time while it is being read (else the measured
   ≈ 8 s), the legal machine's own build + copy (queued one after another, as the real service does), and what is
   already riding. A file waiting for a person (review · منح number) is left out: no clock knows when a person acts. */
function etaWarehouse() {
  const copy = L => isFinite(L.copyT) ? L.copyT : COPY_EST, build = L => isFinite(L.Tb) ? L.Tb : 3 + 1.85 * L.N;
  let eta = 0, acc = 0, free = Math.max(0, ST.machineFree - ST.t);
  const line = ST.trays.filter(t => t.st === 'q' || t.st === 'scan').sort((a, b) => a.x - b.x);
  for (const it of line.map(tr => ({ b: tr.b, tr })).concat(ST.door.map(b => ({ b })))) {
    const { b, tr } = it, cur = tr && tr.cur, curT = cur && isFinite(cur.T) ? cur.T : PACE.card;
    const done = tr ? tr.i : (b.pre ? b.N : 0);
    acc += (cur ? Math.max(0.5, curT - cur.t) : 0) + Math.max(0, b.N - done - (cur ? 1 : 0)) * PACE.card;   // the scanner reads one at a time
    const L = jobOf(b.id);
    if (L && L.tReady == null && !L.inReview) { const start = Math.max(acc, free); free = start + build(L); eta = Math.max(eta, free + copy(L)); }
    else if (!L) eta = Math.max(eta, acc);                                       // visas · منح · saved passports: in the second their scan ends
  }
  for (const L of ST.legal) if (L.tReady != null) eta = Math.max(eta, Math.max(0, L.finish - ST.t) + copy(L));   // being built
  for (const f of ST.folders) eta = Math.max(eta, (routeEnd(ROUTE.B2) - f.d) / Math.max(0.3, f.v));            // on the way in
  for (const m of ST.moves) if (!(m.card && (m.card.ready || m.card.drafted))) eta = Math.max(eta, (m.len[m.len.length - 1] - m.d) / m.v);
  for (const l of ST.loose) if (!(l.card && (l.card.ready || l.card.drafted))) eta = Math.max(eta, (routeEnd(l.r) - l.d) / (l.v || V));
  return eta;
}
function readText() {
  const out = { wh: '' };
  if (ST.event) {                                        // what just landed in the warehouse (the second it is saved)
    const e = ST.event, txt = e.kind === 'folder' ? 'معاملة جاهزة' : e.isNew == null ? 'حُفظ في السجل' : e.isNew ? 'موظف جديد' : 'أُضيف إلى سجلّه';
    out.wh = `<b class="dot ok"></b><span dir="rtl">+ ${txt}</span>`;
  }
  return out;
}
function freeSide(r, px, py) {                         // keep the current side unless a visible name is in the way and the other side is clear
  const ew = r.el.offsetWidth, eh = r.el.offsetHeight, y0 = py - eh / 2, y1 = py + eh / 2;
  const names = labelsEl.classList.contains('off') ? [] : [...labelsEl.children].filter(e => e.offsetParent).map(e => e.getBoundingClientRect());
  const hits = (x0, x1) => names.some(n => n.left < x1 && n.right > x0 && n.top < y1 && n.bottom > y0);
  const L = hits(px - 8 - ew, px - 8), Rt = hits(px + 8, px + 8 + ew);
  const cur = r.left !== false;                          // start on the belt side (left)
  return cur ? !(L && !Rt) : (Rt && !L);
}
function placeReads() {
  const w = stage.clientWidth, h = stage.clientHeight, txt = readText();
  for (const k in READS) {
    const r = READS[k], html = txt[k];
    if (html !== r.html) { r.html = html; r.el.innerHTML = html; r.el.hidden = !html; }
    if (!html) continue;
    r.v.set(...r.p).project(camera);
    const px = (r.v.x * 0.5 + 0.5) * w, py = (-r.v.y * 0.5 + 0.5) * h;
    if (k === 'wh') r.left = freeSide(r, px, py);       // the warehouse's sign takes whichever side no name sits on (a tall phone put it on the legal machine's name)
    const ew = r.el.offsetWidth, eh = r.el.offsetHeight;
    let ox = r.left ? -ew - 8 : 8, oy = -eh / 2;
    if (r.below) { ox = -ew / 2; oy = 6; }
    if (r.below && !labelsEl.classList.contains('off')) {   // the one time hangs under «المخزن»; if another name is right there (a narrow phone), it sits just above «المخزن» instead
      const own = LABELS.find(L => L.st === 'warehouse').el, ew = r.el.offsetWidth, eh = r.el.offsetHeight;
      const x0 = px - ew / 2, x1 = px + ew / 2, y0 = py + 6, y1 = y0 + eh;
      const hit = [...labelsEl.children].some(e => e !== own && e.offsetParent && (b => b.left < x1 && b.right > x0 && b.top < y1 && b.bottom > y0)(e.getBoundingClientRect()));
      if (hit) oy = -eh - own.offsetHeight - 6;
    }
    r.el.style.transform = `translate(${snapPx(px + ox)}px,${snapPx(py + oy)}px)`;
  }
}

/* ---------- smoothness meter ---------- */
const M = { frames: 0, long: 0, worst: 0, start: performance.now(), win: 0, winT: 0, fps: 0 };
function meter(ms) {
  if (ms > 250) return;                                 // the tab was away, not a slow frame
  M.frames++; if (ms > 25) M.long++; if (ms > M.worst) M.worst = ms;
  M.win++; M.winT += ms;
  if (M.winT >= 500) { M.fps = Math.round(1000 * M.win / M.winT); M.win = 0; M.winT = 0; if (hud) hud.textContent = `${M.fps} fps · worst ${M.worst.toFixed(0)} ms · slow frames ${M.long}`; }
}
const resetStats = () => { M.frames = M.long = M.worst = M.win = M.winT = 0; M.start = performance.now(); if (hud) hud.textContent = '…'; };

/* ---------- the loop ----------
   «165» draws on every screen refresh (as fast as the screen goes).
   «60»  draws at most 60 times a second: a frame is skipped until 1/60 s has passed since the last one drawn. */
let last = performance.now(), due = 0;
function tick(now) {
  requestAnimationFrame(tick);
  if (opt.fps === '60') {
    const gap = 1000 / 60;
    if (now + 1 < due) return;                          // too early: let this screen refresh pass
    due = now - due < gap ? due + gap : now + gap;      // keep a steady 60 beat; restart it after a pause
  }
  const ms = now - last; last = now; meter(ms);
  const dt = Math.min(0.05, ms / 1000);
  if (LIVE.on) { liveFrame(); layoutSlats(beltShift); drawState(); } else sim(dt);
  life(dt);
  cameraStep(dt); placeLabels(); placeReads(); sizeScreens();
  renderer.render(scene, camera);
  if (booting) { booting = false; document.documentElement.classList.remove('boot'); }   // the first frame is drawn: the page fades in whole
}

/* ---------- the data switch (the only one left) ---------- */
function paintSwitches() {
  document.documentElement.dataset.theme = opt.theme;
  labelsEl.classList.toggle('off', opt.names === 'off');
  readsEl.classList.toggle('off', opt.names === 'off');   // the warehouse's «+ موظف جديد» note goes with the names (owner, 2026-12-25)
  { const n = $('#names'); if (n) n.setAttribute('aria-checked', String(opt.names !== 'off')); }
  document.querySelectorAll('.grp[data-opt]').forEach(g => g.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === opt[g.dataset.opt])));
}
function setOpt(k, v) {
  if (opt[k] === v) return;
  opt[k] = v; keep(); paintSwitches();
  if (k === 'cam') makeCamera(); else if (k === 'theme') build(); else if (k === 'fps') due = 0; else if (k === 'data') dataMode();
  resetStats();
}
document.querySelectorAll('.grp[data-opt] button').forEach(b => b.addEventListener('click', () => {
  const k = b.parentElement.dataset.opt;
  // live needs NO sign-in at the switch (owner, 2026-12-26): signed out, the live floor is simply empty; the sign-in is V3's own, inside the warehouse screen
  setOpt(k, b.dataset.v);
}));
{ const n = $('#names'); if (n) n.addEventListener('click', () => setOpt('names', opt.names === 'off' ? 'on' : 'off')); }   // show / hide the station names
// the bottom navigation (turn · home · turn) is removed (owner, 2026-12-23); goHome stays for station taps and the test hooks
[['#turn-l', 1], ['#turn-r', -1]].forEach(([sel, dir]) => {
  const el = $(sel); if (!el) return;
  const stop = () => { if (turning === dir) { turning = 0; springBack(); } };
  el.addEventListener('pointerdown', e => { e.preventDefault(); tween = null; moved = true; clearTimeout(springTimer); controls.enableDamping = !calm; turning = dir; try { el.setPointerCapture(e.pointerId); } catch (_) {} });
  el.addEventListener('pointerup', stop); el.addEventListener('pointercancel', stop); el.addEventListener('lostpointercapture', stop);
  el.addEventListener('contextmenu', e => e.preventDefault());
});

/* ---------- S3 · tap a station → glide to it (tap it again → home) ---------- */
const STATIONS = {                                      // x0, x1, y0, y1, z0, z1 of what you can tap
  scanner: [GX - 0.6, GX + 1.2, 0, GH + 0.3, ZM - 1.3, ZM + 1.3],
  legal: [LE.x0, LE.x1, 0, LE.top, LE.z0, LE.z1],
  warehouse: [WR.x0, WR.x1, 0, WR.top, WR.z0, WR.z1],
};
let lastGlide = null;
function glideTo(key) {
  const [x0, x1, , y1, z0, z1] = STATIONS[key];
  const want = clamp(Math.max(x1 - x0, z1 - z0, y1 * 1.3) * 1.9, CLOSE_H, viewH);   // units top to bottom when there
  const to = { theta: HOME.theta, phi: HOME.phi, target: new THREE.Vector3((x0 + x1) / 2, Math.min(0.6, y1 / 2), (z0 + z1) / 2) };
  if (camera.isPerspectiveCamera) { to.dist = baseDist * want / viewH; to.zoom = 1; } else to.zoom = viewH / want;
  clearTimeout(springTimer); moved = true; lastGlide = key; goTo(to, 750);
}
const _ray = new THREE.Raycaster(), _ndc = new THREE.Vector2(), _box = new THREE.Box3(), _hit = new THREE.Vector3();
function pick(cx, cy) {                                 // the nearest station under a screen point
  const r = canvas.getBoundingClientRect(); _ndc.set((cx - r.left) / r.width * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
  _ray.setFromCamera(_ndc, camera); let best = null, bd = Infinity;
  for (const [k, [x0, x1, y0, y1, z0, z1]] of Object.entries(STATIONS)) {
    _box.min.set(x0, y0, z0); _box.max.set(x1, y1, z1);
    if (_ray.ray.intersectBox(_box, _hit)) { const d = _hit.distanceTo(_ray.ray.origin); if (d < bd) { bd = d; best = k; } }
  }
  return best;
}
let tap = null;                                         // a tap = one finger, short, hardly moved (a drag stays a drag)
canvas.addEventListener('pointerdown', e => { tap = e.isPrimary ? { x: e.clientX, y: e.clientY, t: performance.now() } : null; });
canvas.addEventListener('pointerup', e => {
  const tp = tap; tap = null;
  if (KS.on || !tp || !e.isPrimary || Math.hypot(e.clientX - tp.x, e.clientY - tp.y) > 8 || performance.now() - tp.t > 450) return;
  if (hitsKiosk(e.clientX, e.clientY)) { setTimeout(openKiosk, 0); return; }   // the door's screen: walk up to it
  const mv = hitsMon(e.clientX, e.clientY);
  if (mv !== null) { setTimeout(() => openMon(mv), 0); return; }   // the warehouse monitor: walk up to it, V3 on the list it names
  const k = pick(e.clientX, e.clientY); if (!k) return;
  setTimeout(() => { if (k === lastGlide && moved) goHome(); else glideTo(k); }, 0);   // after the controls' own "end"
});

/* ---------- S6 · the door's screen: tap it → the eye walks up to it → two ways in ----------
   This is ANOTHER DOOR into the registry, like the folder uploader and the WhatsApp door. The registry's own UI is not
   touched. It writes through the registry's own intake line, unchanged:
     «الموظفون»  = content hash → the ledger row (scan_jobs, source 'intake', before the file exists; a settled file answers
                   «موجود مسبقًا») → the file into the 'intake' bucket → the worker reads it → the registry's own gate saves it.
     «المعاملات» = a folder opened through Door 2's own call (dossier_save, as a draft): its name, the station letter's
                   number (العدد) and its passports, each one sent through the same line and copied into the folder's own
                   store exactly as Door 2 does. Door 2 finishes it (reads, review, the papers, Save → build) with its own engine:
                   no paper is made here.
   The daily quota answers here as it does everywhere (intake_quota + the DB trigger). */
const KS = { on: false, tw: null, back: null, shown: false, want: null, at: 'door' };
const WALK = {                                          // the screens you can walk up to: where the eye stands, how much of the view the face fills, its page
  door: { x: KIOSK.x, y: (KIOSK.y0 + KIOSK.y1) / 2, z: KIOSK.z, vh: KIOSK.y1 - KIOSK.y0, vw: KFACE.sw, fh: 0.78, fw: 0.7,
          fx: KIOSK.x + 0.004, pw: KFACE.sw, ph: KFACE.sh, U: KFACE.W, face: () => R.face, panel: '#kiosk' },
  wh:   { x: MON.x, y: MON.y - (MON.bb - MON.b) / 2, z: MON.z, vh: MON.h + MON.b + MON.bb, vw: MON.w + 2 * MON.b, fh: 0.86, fw: 0.92,   // the whole monitor in view, bezel and chin
          fx: MON.x, py: MON.y, pw: MON.w, ph: MON.h, U: MFACE.W, face: () => R.mon, panel: '#mon' },
};
const _kc = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
function kioskView() {                                  // eye level, straight in front of the screen
  const S = WALK[KS.at], a = stage.clientWidth / Math.max(1, stage.clientHeight);
  const H = Math.max(S.vh / S.fh, S.vw / S.fw / a);     // the door's screen fills ~78% of the height (desktop) or ~70% of the width (phone): the face itself is the page
  const target = new THREE.Vector3(S.x, S.y, S.z), fov = 46;
  if (camera.isPerspectiveCamera) return { theta: Math.PI / 2, phi: rad(90), dist: H / (2 * Math.tan(rad(fov / 2))), zoom: 1, target, fov };
  return { theta: Math.PI / 2, phi: rad(90), dist: baseDist, zoom: viewH / H, target, fov: camera.fov };   // (not reached: the walk-up always uses a depth camera)
}
function kioskStep(dt) {
  const tw = KS.tw; if (!tw) return;
  tw.t += dt * 1000; const u = Math.min(1, tw.t / tw.ms), e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;   // a walk: eases in and out
  const a = tw.from, b = tw.to, L = (x, y) => x + (y - x) * e;
  setView({ theta: L(a.theta, b.theta), phi: L(a.phi, b.phi), dist: Math.exp(L(Math.log(a.dist), Math.log(b.dist))), zoom: L(a.zoom, b.zoom), target: a.target.clone().lerp(b.target, e) });
  if (camera.isPerspectiveCamera && a.fov !== b.fov) {   // the lens opens while the eye walks: what is in view shrinks evenly (log), whatever the lens
    const fv = L(a.fov, b.fov), ha = a.dist * Math.tan(rad(a.fov / 2)), hb = b.dist * Math.tan(rad(b.fov / 2));
    const dist = Math.exp(L(Math.log(ha), Math.log(hb))) / Math.tan(rad(fv / 2));
    setView({ theta: L(a.theta, b.theta), phi: L(a.phi, b.phi), dist, zoom: 1, target: a.target.clone().lerp(b.target, e) });
    camera.fov = fv;
  }
  if (camera.isPerspectiveCamera) { const d = camera.position.distanceTo(controls.target); camera.near = Math.max(0.05, d - 40); camera.far = d + 80; camera.updateProjectionMatrix(); }
  if (u >= 1) { KS.tw = null; if (tw.done) tw.done(); }
}
function openKiosk(at) {
  if (KS.on) return;
  clearTimeout(springTimer); tween = null; turning = 0;
  KS.on = true; KS.flat = null; KS.at = WALK[at] ? at : 'door';
  if (!camera.isPerspectiveCamera) {                     // walking up is seeing with your own eyes: depth, whatever the floor's camera is (the flat one shows a wall of machine at eye level)
    // a lens so narrow it is flat to the eye (FLAT_FOV): the first frame of the walk is the flat picture itself, no jump
    // (owner, 2026-12-19: measured 17.7 on the first frame before, against 0.9 for the next one)
    const v = getView(), a = DEV.w / Math.max(1, DEV.h), pc = new THREE.PerspectiveCamera(FLAT_FOV, a, 0.05, 400);
    KS.flat = { cam: camera, view: v };
    camera = pc; setView({ ...v, dist: (viewH / v.zoom) / (2 * Math.tan(rad(FLAT_FOV / 2))), zoom: 1 });
    const d = camera.position.distanceTo(controls.target); camera.near = Math.max(0.05, d - 40); camera.far = d + 80; camera.updateProjectionMatrix();
  }
  KS.back = { ...getView(), fov: camera.fov, moved };
  controls.enabled = false;
  holdFace(true, faceSize(kioskView()));                 // the screen's picture is made ONCE, at the size it will be up close, and kept for the walk
  document.body.classList.add('in-kiosk');
  KS.tw = { from: KS.back, to: kioskView(), t: 0, ms: calm ? 1 : 950, done: () => { holdFace(false); showPanel(true); } };
}
function closeKiosk() {
  if (!KS.on || (KS.tw && KS.tw.out)) return;
  if (KS.at === 'wh') v3gStop();                        // walking away from the monitor: stop watching the gate (its window stays, if open)
  showPanel(false);
  holdFace(true);                                        // walking away: keep the close-up picture (it shrinks smoothly); the far one is made after
  KS.tw = { out: true, from: { ...getView(), fov: camera.fov }, to: KS.back, t: 0, ms: calm ? 1 : 800, done: () => {
    KS.on = false; controls.enabled = true; moved = KS.back.moved; holdFace(null);
    if (KS.flat) { camera = KS.flat.cam; setView(KS.flat.view); KS.flat = null; }   // back on the floor: the flat camera, exactly where it was
    document.body.classList.remove('in-kiosk');
    lens(stage.clientWidth / Math.max(1, stage.clientHeight)); controls.update(); resize();
  } };
}
const FLAT_FOV = 0.05;                                // 1° still shrank far things ~1.5% against near ones (edges moved a few pixels, measured); 0.05° = under a third of a pixel
function faceSize(v) {                                   // the face's size in display pixels when the eye is at view v (lens v.fov)
  const sc = WALK[KS.at].face(), keep = { ...getView(), fov: camera.fov };
  camera.fov = v.fov; setView(v); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  const p = sc.c.map(c => c.clone().project(camera)), cw = DEV.w / 2, ch = DEV.h / 2;
  camera.fov = keep.fov; setView(keep); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  return [clamp(Math.ceil(Math.hypot((p[1].x - p[0].x) * cw, (p[1].y - p[0].y) * ch)), 16, 2048), clamp(Math.ceil(Math.hypot((p[2].x - p[0].x) * cw, (p[2].y - p[0].y) * ch)), 16, 2048)];
}
function holdFace(on, size) {                            // true: kept as is for a walk (made at size, if given) · false: up close, to the pixel · null: back on the floor
  const sc = WALK[KS.at].face(); if (!sc) return;
  if (on) { sc.mip = true; if (size) repaintScreen(sc, size[0], size[1]); else if (!sc.texMip) repaintScreen(sc, sc.W, sc.H); sc.hold = true; sc.exact = false; }
  else if (on === false) { sc.hold = false; sc.mip = false; sc.exact = true; sizeScreens(); }
  else { sc.hold = false; sc.mip = false; sc.exact = false; sc.dirty = true; }
}
function showPanel(on) {
  const P = $(WALK[KS.at].panel); KS.shown = on;
  if (on) { P.hidden = false; placePanel(); requestAnimationFrame(() => P.classList.add('on')); if (KS.at === 'door') doorPaint(); }
  else { P.classList.remove('on'); P.hidden = true; }
}
const MON_PH = { side: 18, top: 24, chin: 50, foot: 22 };   // the phone's monitor (owner 2026-12-26: "make it look a screen in all cases"): glass inset by its bezel, the chin under it holds LED · gold bar · ✕
function placePanel() {                                 // the page lies exactly on the screen's face: same size, same place (eye level, straight on, so it is a true rectangle)
  if (!KS.shown) return;
  const S = WALK[KS.at], P = $(S.panel), r = canvas.getBoundingClientRect(), w = r.width, h = r.height;
  const hz = S.pw / 2, yc = S.py == null ? S.y : S.py, hy = S.ph / 2, fx = S.fx;   // (the monitor's eye stands a little low, to take in its chin: its page stays on the glass)
  _kc[0].set(fx, yc - hy, S.z - hz); _kc[1].set(fx, yc - hy, S.z + hz); _kc[2].set(fx, yc + hy, S.z - hz); _kc[3].set(fx, yc + hy, S.z + hz);
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const c of _kc) { _v.copy(c).project(camera); const px = (_v.x * 0.5 + 0.5) * w, py = (-_v.y * 0.5 + 0.5) * h;
    x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py); }
  let W = Math.min(w, x1 - x0), Hh = Math.min(h, y1 - y0), left = clamp(x0, 0, w - W), top = clamp(y0, 0, h - Hh);
  const full = KS.at === 'wh' && Hh < 400;               // (the phone's upright glass is tall enough: its page lies on it, like the PC's)   // a phone (or a very small window): the monitor's face is too small for V3 (its sign-in did not fit: 336×210 px,
  if (full) { const m = MON_PH; W = w - 2 * m.side; Hh = h - m.top - m.chin - m.foot; left = m.side; top = m.top; }   // owner 2026-12-26) → a tall screen standing in the factory: bezel, glass, chin — V3 in its own phone layout on the glass
  P.classList.toggle('full', full); P.classList.toggle('port', KS.at === 'wh' && MON.h > MON.w);
  P.style.left = (r.left + left).toFixed(1) + 'px'; P.style.top = (r.top + top).toFixed(1) + 'px';
  P.style.width = W.toFixed(1) + 'px'; P.style.height = Hh.toFixed(1) + 'px';
  P.style.setProperty('--u', (full ? Math.max(0.55, W / S.U) : W / S.U).toFixed(4));   // 1 canvas unit in CSS pixels: the frame and padding match the painted ones
}
const _kRay = new THREE.Raycaster(), _kN = new THREE.Vector2(), _kBox = new THREE.Box3(
  new THREE.Vector3(KIOSK.x - 0.12, KIOSK.y0 - 0.04, KIOSK.z - KIOSK.w / 2 - 0.06), new THREE.Vector3(KIOSK.x + 0.03, KIOSK.y1 + 0.04, KIOSK.z + KIOSK.w / 2 + 0.06));
const SCAN_BASE = { door: { ...WALK.door }, label: [...LABELS[0].p], st: [...STATIONS.scanner], box: [_kBox.min.toArray(), _kBox.max.toArray()] };
function monPlace(port) {                               // the phone's upright monitor: its size, its face's canvas, its walk-up and its readout follow it (PC: exactly the originals)
  Object.assign(MON, port ? MON_PORT : MON_LAND);
  MFACE.H = Math.round(MFACE.W * MON.h / MON.w);
  const S = WALK.wh; S.y = MON.y - (MON.bb - MON.b) / 2; S.vh = MON.h + MON.b + MON.bb; S.vw = MON.w + 2 * MON.b; S.py = MON.y; S.pw = MON.w; S.ph = MON.h;
  const r = READS.wh; r.p = [MON.x, MON.y + MON.h / 2 + MON.b + 0.38, MON.z]; r.v.set(...r.p);
}
function scanPlace() {                                  // the phone's bigger scanner: its walk-up, name, tap area and screen box follow it (PC: exactly the originals)
  const B = SCAN_BASE, d = WALK.door, k = SCAN_K;
  [d.x, d.y, d.z] = scanMap(B.door.x, B.door.y, B.door.z); d.fx = scanMap(B.door.fx, 0, 0)[0];
  d.vh = B.door.vh * k; d.vw = B.door.vw * k; d.pw = B.door.pw * k; d.ph = B.door.ph * k;
  LABELS[0].p = scanMap(...B.label); if (LABELS[0].v) LABELS[0].v.set(...LABELS[0].p);
  const a = scanMap(B.st[0], B.st[2], B.st[4]), b = scanMap(B.st[1], B.st[3], B.st[5]); STATIONS.scanner.splice(0, 6, a[0], b[0], a[1], b[1], a[2], b[2]);
  _kBox.min.set(...scanMap(...B.box[0])); _kBox.max.set(...scanMap(...B.box[1]));
}
const V3_URL = 'https://registry.alaminlegal.com/v3/';   // V3 Legal Desk — its own address book: #people · #legal. The monitor IS its browser: no tab of its own (owner, 2026-12-23)
let monView = '';                                       // the list the monitor was last sent to ('' = V3's home)
// V3 sits behind the registry's Cloudflare Access gate, whose sign-in page refuses to be shown inside ANOTHER site's page
// (frame-ancestors 'none'). So the monitor can hold V3 only when the factory is served from V3's own site; anywhere else
// (a local copy) the monitor says so and opens V3 in a tab of its own (2026-12-23, owner: "the screen is blank").
// Three cases, by where the factory itself is served:
//   'frame' — V3's own origin: V3 straight into the monitor (the one gate sign-in covers both)
//   'gate'  — a sister address on the same site (factory.alaminlegal.com): the browser carries the gate pass into the monitor, so
//             when the pass is missing the factory OPENS the gate in a window of its own, watches for the sign-in, CLOSES that
//             window and brings V3 into the monitor (owner, 2026-12-25: "opens automatically … closes automatically … back to V3")
//   'tab'   — any other site (a local copy): the browser never carries the pass in, so V3 opens in a tab of its own
const V3_ORIGIN = new URL(V3_URL).origin, siteOf = h => h.split('.').slice(-2).join('.');
const V3G_SIM = new URLSearchParams(location.search).get('gate') === 'sim';   // local test: the gate flow with a pretend gate
const V3_MODE = location.origin === V3_ORIGIN ? 'frame' : (V3G_SIM || siteOf(location.hostname) === siteOf(new URL(V3_URL).hostname)) ? 'gate' : 'tab';
const V3_FRAMED = V3_MODE === 'frame';
const V3G = { ok: V3_MODE === 'frame' ? true : null, win: null, timer: 0, url: '', sim: V3G_SIM ? { ok: false } : null, opened: 0 };
const V3G_PROBE = V3_ORIGIN + '/assets/alamin-icon-light.png';   // a small picture behind the gate: it loads only with a gate pass
function v3gProbe() {                                  // true = the gate lets this browser through (no page is read: a picture loads or it does not)
  if (V3G.sim) return Promise.resolve(V3G.sim.ok);
  return new Promise(res => {
    const im = new Image(); let to = 0;
    const done = v => { clearTimeout(to); im.onload = im.onerror = null; res(v); };
    to = setTimeout(() => done(false), 8000);
    im.onload = () => done(im.naturalWidth > 0); im.onerror = () => done(false);
    im.src = V3G_PROBE + '?gate=' + Date.now();
  });
}
if (V3_MODE !== 'tab') v3gProbe().then(v => { V3G.ok = v; });   // known before the first tap, so a signed-in visitor never sees a window
function awayShow(kind) {                               // the monitor's own message: 'tab' (local copy) · 'wait' (the gate window is open) · 'ask' (open it)
  const T = { tab: ['سجل الأمين', 'السجل محمي ببوابة دخول لا تسمح بعرضه داخل صفحة أخرى، فيفتح في تبويب خاص به.', 'افتح السجل ↗'],
              wait: ['بوابة الدخول', 'فتحنا بوابة الدخول في تبويب جديد. بعد العبور يُغلق وحده وتعود إلى هذه الشاشة.', 'افتح تبويب البوابة مجدداً'],
              ask: ['بوابة الدخول', 'لعرض السجل هنا اعبر بوابة الدخول في تبويب جديد، وبعدها تعود إلى هذه الشاشة تلقائياً.', 'افتح بوابة الدخول ↗'] }[kind];
  $('#mon-away-t').textContent = T[0]; $('#mon-away-p').textContent = T[1]; $('#mon-open').textContent = T[2];
  $('#mon-away').dataset.kind = kind; $('#mon-away').hidden = false; $('#mon-v3').hidden = true;
}
function v3gWindow() {                                 // opened inside the tap: the browser brings it to the front by itself
  V3G.win = window.open(V3G.sim ? 'about:blank' : V3_URL, 'alamin-gate');   // a new TAB (owner, 2026-12-26); it closes by itself once the gate lets this browser through
  V3G.opened++;
  awayShow(V3G.win ? 'wait' : 'ask'); v3gWatch();
}
function v3gWatch() { clearInterval(V3G.timer); V3G.timer = setInterval(v3gTick, 1500); }
function v3gStop() { clearInterval(V3G.timer); V3G.timer = 0; }
let v3gBusy = false;
async function v3gTick() {
  if (v3gBusy) return; v3gBusy = true;
  try {
    const ok = await v3gProbe();
    if (ok) {                                           // through the gate: close its window, come back, V3 into the monitor
      V3G.ok = true; v3gStop();
      try { if (V3G.win && !V3G.win.closed) V3G.win.close(); } catch (e) {}
      V3G.win = null; try { window.focus(); } catch (e) {}
      if (KS.on && KS.at === 'wh') monFrame(V3G.url, true);
    } else if (V3G.win && V3G.win.closed) { V3G.win = null; awayShow('ask'); }   // closed without signing in: one tap opens it again
  } finally { v3gBusy = false; }
}
$('#mon-open').addEventListener('click', e => { if (V3_MODE === 'tab') return; e.preventDefault();   // gate: the button opens (or brings back) the gate window
  if (V3G.win && !V3G.win.closed) { try { V3G.win.focus(); } catch (_) {} } else v3gWindow(); });
function monFrame(url, fresh) {                         // V3 itself on the monitor
  const f = $('#mon-v3'); $('#mon-away').hidden = true; f.hidden = false;
  if (!f.src || fresh) f.src = url; else if (f.src !== url) f.src = url;
}
function monGo(view) {                                  // the real V3 runs inside the monitor: made once, kept (its sign-in lives as long as this tab)
  if (view) monView = view;
  const url = V3_URL + (monView ? '#' + monView : '');
  if (V3_MODE === 'tab') { $('#mon-open').href = url; awayShow('tab'); return; }
  {                                                     // 'gate' and 'frame' alike: with the gate pass V3 goes straight in (its OWN sign-in shows inside the screen); without it the gate opens in a new tab first
    V3G.url = url; $('#mon-open').href = url;
    if (V3G.ok !== true) { v3gWindow(); return; }    // no gate pass (or not known yet): the gate window opens now, inside this tap
    v3gProbe().then(ok => { V3G.ok = ok; if (!ok && KS.on && KS.at === 'wh') { awayShow('ask'); v3gWatch(); } });   // the pass may have run out since
    monFrame(url, false);
  }
}
function openMon(view) { monGo(view); openKiosk('wh'); }
function hitsMon(cx, cy) {                              // the monitor under the finger: 'people' · 'legal' (a door on it) · '' (elsewhere on it) · null (not it)
  if (!R.mon) return null;
  const r = canvas.getBoundingClientRect(); _kN.set((cx - r.left) / r.width * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
  _kRay.setFromCamera(_kN, camera); const h = _kRay.intersectObject(R.mon.m)[0];
  if (!h || !h.uv) return null;
  const x = h.uv.x * MFACE.W, y = (1 - h.uv.y) * MFACE.H;
  const c = MON_CARDS.find(([, , x0, x1, y0, y1]) => x >= x0 && x <= x1 && y >= y0 && y <= y1);
  return c ? c[0] : '';
}
$('#mon-x').addEventListener('click', () => closeKiosk());
canvas.addEventListener('pointermove', e => {           // a hand over what opens something (the door's screen · the warehouse buttons)
  if (e.buttons || KS.on) return;
  canvas.style.cursor = hitsMon(e.clientX, e.clientY) !== null || hitsKiosk(e.clientX, e.clientY) ? 'pointer' : '';
});
function hitsKiosk(cx, cy) {
  if (!INTAKE_SCREEN) return false;                     // no screen on the scanner: nothing to walk up to there
  const r = canvas.getBoundingClientRect(); _kN.set((cx - r.left) / r.width * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
  _kRay.setFromCamera(_kN, camera); return _kRay.ray.intersectsBox(_kBox);
}
document.addEventListener('keydown', e => { if (e.key === 'Escape' && KS.on && $('#auth').hidden) closeKiosk(); });
['dragover', 'drop'].forEach(t => window.addEventListener(t, e => { if (KS.on) e.preventDefault(); }));   // a missed drop never opens the file in the tab

/* the line itself — the registry's own calls, with the user's own token (same account, same access rules) */
const DOOR = { mode: null, emp: [], dos: [], folder: null, seq: 0, timer: null, email: null, dry: null };
const IK_OK = /^(image\/|application\/pdf)/, IK_MAX = 200 * 1024 * 1024, ARC_RE = /\.(zip|rar|7z|tar|tgz|gz|bz2|xz|tbz2|txz)$/i;
const SETTLED = new Set(['done', 'committed', 'refused', 'permanently-failed']);
// the registry's own words for a refusal (app.js / door2.js, v313) — one wording, wherever the file is dropped
const WHY = {
  bad: 'نوع غير مدعوم — صورة أو PDF أو Excel أو Word فقط', big: 'أكبر من 200MB', auth: 'يلزم تسجيل الدخول',
  quota: n => `بلغت حدّ اليوم (${n} ملفًا) — يُعاد فتح الخط غدًا`, quotaLeft: (k, n) => `المتبقي لك اليوم ${k} من ${n} — أُخذت الملفات الأولى فقط`,
  read: 'تعذّرت القراءة — أعِد المحاولة', nojob: 'لم يصل الخادم — أعد الإسقاط',
  arc_type: 'نوع غير مدعوم داخل الأرشيف', arc_big: 'الملف أكبر من 20 ميغابايت', arc_nested: 'أرشيف داخل أرشيف — فُكّه أولًا',
  arc_many: 'الأرشيف يحوي أكثر من 150 ملفًا', arc_huge: 'حجم الأرشيف بعد الفك كبير جدًا',
  arc_locked: 'تعذّر فتح الأرشيف — محمي بكلمة مرور أو تالف', arc_fail: 'تعذّر فكّ الأرشيف', arc_srv_big: 'الأرشيف أكبر من 50 ميغابايت',
};

/* COMPRESSED FILES — the registry's pump, step for step (app.js ikExpand · door2.js expandArchives, owner 2026-12-19:
   'make the door as the pump in the live UI'). An archive is just another file: ZIP opens here in the browser (the app's
   own JSZip copy); every other kind (rar · 7z · tar · gz …) is staged in «dossiers» and opened by the dossier service,
   then its staging copies are removed. Members take the door's normal path; whatever is left out gets a row saying why.
   Same limits: 150 files · 250 MB unpacked · 20 MB a file · 50 MB an archive sent to the service. */
const IKA_SVC = 'https://iccmc-dossier-597451901566.europe-west1.run.app';
const IKA_MAX_ENT = 150, IKA_MAX_UNC = 250 * 1024 * 1024, IKA_SRV_MAX = 50 * 1024 * 1024, IKA_MEMBER_MAX = 20 * 1024 * 1024;
const IKA_MIME = { pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', bmp: 'image/bmp', tif: 'image/tiff', tiff: 'image/tiff' };
const arcWhy = (r, dflt = 'fail') => WHY['arc_' + r] || WHY['arc_' + dflt];
const isArc = f => !!f && ARC_RE.test(f.name || '');
const ikaJunk = n => /(^|\/)(\.[^\/]*|__MACOSX|thumbs\.db|desktop\.ini)(\/|$)/i.test(n);
const ikaBase = p => String(p).split(/ › |\//).filter(Boolean).pop() || String(p);
const ikaErr = m => { const e = new Error(m); e.arc = true; return e; };
let _jszip = null;
const jszip = () => window.JSZip ? Promise.resolve() : (_jszip = _jszip || new Promise((res, rej) => {   // the app's own copy, loaded the moment it is needed
  const sc = document.createElement('script'); sc.src = 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js';
  sc.onload = res; sc.onerror = () => { _jszip = null; rej(new Error('jszip')); }; document.head.append(sc); }));
async function unzipHere(a) {                           // = app.js ikaZip
  await jszip(); const z = await JSZip.loadAsync(a);     // throws on a locked / odd zip → the service tries next
  const ents = Object.values(z.files).filter(e => !e.dir && !ikaJunk(e.name));
  if (ents.length > IKA_MAX_ENT) throw ikaErr(arcWhy('many'));
  let tot = 0; ents.forEach(e => { tot += (e._data && e._data.uncompressedSize) || 0; }); if (tot > IKA_MAX_UNC) throw ikaErr(arcWhy('huge'));
  const out = { files: [], refused: [] };
  for (const e of ents) {
    const nm = ikaBase(e.name), ext = (e.name.match(/\.([A-Za-z0-9]+)$/) || [, ''])[1].toLowerCase();
    if (ARC_RE.test(e.name)) { out.refused.push({ name: nm, err: arcWhy('nested') }); continue; }
    if (!IKA_MIME[ext]) { out.refused.push({ name: nm, err: arcWhy('type') }); continue; }
    if (e._data && e._data.uncompressedSize > IKA_MEMBER_MAX) { out.refused.push({ name: nm, err: arcWhy('big') }); continue; }
    out.files.push(new File([await e.async('blob')], nm, { type: IKA_MIME[ext] }));
  }
  return out;
}
async function unpackThere(a, folderId) {               // = app.js ikaServer (main box: «_in/arc») · door2.js unpackServer (a folder: «<id>/arc»)
  if (a.size > IKA_SRV_MAX) throw ikaErr(arcWhy('srv_big'));
  const key = `${folderId ? folderId + '/arc' : '_in/arc'}/${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}-${a.name.replace(/[^\w.\-]+/g, '_')}`;
  try { await putObject('dossiers', key, a, null, 'application/octet-stream'); }
  catch (e) { throw ikaErr(e.message === 'signed-out' ? WHY.auth : arcWhy('fail')); }
  const staged = [key];
  try {
    const j = await unpackCall(folderId ? { dossier_id: folderId, key } : { key });
    if (!j || !j.ok) throw ikaErr(arcWhy(j && j.reason));
    const out = { files: [], refused: (j.refused || []).map(x => ({ name: ikaBase(x.name), err: arcWhy(x.reason, folderId ? 'type' : 'fail') })) };
    for (const m of (j.members || [])) { staged.push(m.path);
      const data = await getObject('dossiers', m.path).catch(() => null);
      if (!data) { out.refused.push({ name: ikaBase(m.name), err: arcWhy('fail') }); continue; }
      out.files.push(new File([data], ikaBase(m.name), { type: m.type || IKA_MIME[(m.path.match(/\.(\w+)$/) || [, ''])[1]] || '' })); }
    return out;
  } finally { removeObjects('dossiers', staged).catch(() => {}); }   // the staging copies never linger
}
async function openArchives(files, list, folderId) {   // = app.js ikExpand: archives open first, their members join the drop like any picked file
  if (!files.some(isArc)) return files;
  const out = files.filter(f => !isArc(f)), left = [];
  for (const a of files.filter(isArc)) {
    const ph = { name: a.name, st: 'open', why: '', pct: 0, hash: null }; list.push(ph); doorPaint();   // the row that says it is being opened
    let res;
    try { res = /\.zip$/i.test(a.name) ? await unzipHere(a).catch(e => { if (e && e.arc) throw e; return unpackThere(a, folderId); }) : await unpackThere(a, folderId); }
    catch (e) { res = { err: (e && e.arc && e.message) || arcWhy('fail') }; console.warn('archive', a.name, e); }
    list.splice(list.indexOf(ph), 1);
    if (res.err) { left.push({ name: a.name, err: res.err }); continue; }
    out.push(...res.files); left.push(...res.refused);
  }
  for (const x of left) list.push({ name: x.name, st: 'no', why: x.err, pct: 0, hash: null });   // left out of an archive → a row that says why
  doorPaint(); return out;
}
async function unpackCall(body) {
  if (DOOR.dry) { DOOR.dry.log.push({ op: 'unpack', body }); return DOOR.dry.unpack ? DOOR.dry.unpack(body) : { ok: false, reason: 'fail' }; }
  const r = await fetch(IKA_SVC + '/unpack', { method: 'POST', headers: { Authorization: 'Bearer ' + await token(), 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({})); return r.ok ? j : { ok: false, reason: j.reason };
}
const objUrl = (bucket, path) => `${SUPA.url}/storage/v1/object/${bucket}/${path.split('/').map(encodeURIComponent).join('/')}`;
async function getObject(bucket, path) {
  if (DOOR.dry) { DOOR.dry.log.push({ op: 'download', bucket, path }); return (DOOR.dry.objects || {})[path] || null; }
  const r = await fetch(objUrl('authenticated/' + bucket, path), { headers: { apikey: SUPA.key, Authorization: 'Bearer ' + await token() } });
  return r.ok ? await r.blob() : null;
}
async function removeObjects(bucket, paths) {
  if (DOOR.dry) { DOOR.dry.log.push({ op: 'remove', bucket, paths }); return; }
  await fetch(`${SUPA.url}/storage/v1/object/${bucket}`, { method: 'DELETE', headers: { apikey: SUPA.key, Authorization: 'Bearer ' + await token(), 'Content-Type': 'application/json' }, body: JSON.stringify({ prefixes: paths }) });
}
const HAND0 = { profession: 'مهندس', border: 'مطار بغداد' };   // Door 2's two hand columns for a new folder, the same values
async function token() {
  if (!session() || !sbA()) throw new Error('signed-out');
  const { data } = await sbA().auth.getSession();         // supabase-js renews it when due (one renewal for the whole tab, V3 included)
  if (!data || !data.session) { saveAuth(null); throw new Error('signed-out'); }
  saveAuth(data.session); return data.session.access_token;
}
async function rest(path, { method = 'GET', body, prefer } = {}) {
  if (DOOR.dry) return dryRest(path, method, body);
  const tok = await token();
  const r = await fetch(`${SUPA.url}/rest/v1/${path}`, { method, headers: { apikey: SUPA.key, Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json', ...(prefer ? { Prefer: prefer } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const txt = await r.text(); let j = null; try { j = txt ? JSON.parse(txt) : null; } catch (e) {}
  if (r.status === 401) { saveAuth(null); throw new Error('signed-out'); }
  if (!r.ok) throw new Error((j && (j.message || j.hint)) || 'HTTP ' + r.status);
  return j;
}
const rpc = (fn, args) => rest('rpc/' + fn, { method: 'POST', body: args });
async function putObject(bucket, key, file, onPct, ctype) {   // the same one-shot upload Door 2 uses (x-upsert)
  if (DOOR.dry) { DOOR.dry.log.push({ op: 'upload', bucket, key, size: file.size, ctype: ctype || file.type }); (DOOR.dry.objects = DOOR.dry.objects || {})[key] = file; onPct && onPct(100); return; }
  const tok = await token();
  await new Promise((res, rej) => { const x = new XMLHttpRequest();
    x.open('POST', objUrl(bucket, key));
    x.setRequestHeader('apikey', SUPA.key); x.setRequestHeader('Authorization', 'Bearer ' + tok); x.setRequestHeader('x-upsert', 'true');
    if (ctype || file.type) x.setRequestHeader('Content-Type', ctype || file.type);
    x.upload.onprogress = e => { if (e.lengthComputable && onPct) onPct(Math.round(e.loaded / e.total * 100)); };
    x.onload = () => (x.status >= 200 && x.status < 300) ? res() : rej(new Error('HTTP ' + x.status)); x.onerror = () => rej(new Error('network'));
    x.send(file); });
}
async function myEmail() {
  if (DOOR.email || DOOR.dry) return DOOR.email;
  try { const r = await fetch(`${SUPA.url}/auth/v1/user`, { headers: { apikey: SUPA.key, Authorization: 'Bearer ' + await token() } }); if (r.ok) DOOR.email = (await r.json()).email || null; } catch (e) {}
  return DOOR.email;
}
async function sha256hex(file) {
  try { const d = await crypto.subtle.digest('SHA-256', await file.arrayBuffer()); return [...new Uint8Array(d)].map(x => x.toString(16).padStart(2, '0')).join(''); } catch (e) { return null; }
}
const quotaErr = m => /INTAKE_QUOTA/.test(m || '');
async function quotaLeft() {                            // null = unlimited / unknown → never blocks (the app's rule)
  try { const q = await rpc('intake_quota', {}); return q && q.limit != null ? q : null; } catch (e) { return null; }
}
async function ledger(hash, path, batch, name) {        // the ledger row, written BEFORE the file exists (the app's ikLedgerRow)
  const seen = await rest(`scan_jobs?select=job_id,status&image_hash=eq.${hash}&order=created_at.desc&limit=1`);
  if (seen && seen.length) return SETTLED.has(seen[0].status) ? { pre: seen[0] } : {};   // settled → said, not re-sent · mid-flight → sent as before
  await rest('scan_jobs', { method: 'POST', prefer: 'return=minimal', body: { batch_id: batch || null, source: 'intake', status: 'received', doc_type: 'unknown', image_hash: hash, image_path: path, fields: { _original_filename: name } } });
  return {};
}
const safeName = n => n.replace(/[^\w.\-]+/g, '_');      // \w is ASCII → Arabic becomes '_' (the app's rule)
const legalMark = n => /استمارة|istimara/i.test(n) ? 'istimara-' : /تعهد|taahud/i.test(n) ? 'taahud-' : '';
async function walkDrop(dt) {                           // folders dropped → walked, flattened (Door 2's way)
  const ents = [...((dt && dt.items) || [])].map(i => i.webkitGetAsEntry && i.webkitGetAsEntry()).filter(Boolean);
  if (!ents.length) return [...((dt && dt.files) || [])];
  const out = [], walk = async en => {
    if (en.isFile) await new Promise(r => en.file(f => { out.push(f); r(); }, () => r()));
    else if (en.isDirectory) { const rd = en.createReader(); let b; do { b = await new Promise(r => rd.readEntries(r, () => r([]))); for (const x of b) await walk(x); } while (b.length); }
  };
  for (const en of ents) await walk(en);
  return out;
}
const junk = f => !f || /^\./.test(f.name) || /^(thumbs\.db|desktop\.ini)$/i.test(f.name);

// one row per file: what the line says about it, in the registry's words
const SAY = { open: 'قيد المعالجة…', hash: 'يُحضَّر…', up: 'يُرفع', read: 'يُقرأ…', wait: 'قُرئ · يحفظه السجل', ok: 'حُفظ في السجل', in: 'قُرئ · في المجلد', rev: 'يحتاج مراجعة في السجل', pre: 'موجود مسبقًا', no: 'مرفوض' };
const DOT = { ok: 'ok', in: 'ok', pre: 'ok', rev: 'rev', no: 'ref' };   // the bar's colours: done · review · refused (moving = plain)
function stateOf(j, folder) {                            // a scan job → what it means here
  const s = j.status;
  if (s === 'refused' || s === 'failed' || s === 'permanently-failed') return ['no', ''];
  if (folder && (s === 'legal-review' || String(j.doc_type || '').startsWith('legal'))) return ['no', 'ليست جوازًا'];
  if (s === 'pending-review' || s === 'needs-linking' || s === 'legal-review') return ['rev', ''];
  if (s === 'committed' || s === 'done') return [folder ? 'in' : 'ok', ''];
  if (s === 'staged' || s === 'approved' || s === 'skipped') return [folder ? 'in' : 'wait', ''];
  return ['read', ''];
}
const live = r => r.hash && (r.st === 'read' || r.st === 'wait' || r.st === 'rev');   // still moving → still asked about
function watchRows() {
  if (DOOR.timer) return; const t0 = Date.now();
  DOOR.timer = setInterval(async () => {
    const rows = [...DOOR.emp, ...DOOR.dos].filter(r => live(r) && !r.gone);
    if (!rows.length || Date.now() - t0 > 20 * 60000) { clearInterval(DOOR.timer); DOOR.timer = null; return; }
    if (document.hidden) return;
    try {
      const hs = [...new Set(rows.map(r => r.hash))];
      for (let i = 0; i < hs.length; i += 50) {           // the hash list is a URL parameter: kept short
        const jobs = await rest(`scan_jobs?select=image_hash,status,doc_type&image_hash=in.(${hs.slice(i, i + 50).join(',')})&order=created_at.desc`) || [];
        const by = {}; for (const j of jobs) if (!by[j.image_hash]) by[j.image_hash] = j;
        for (const r of rows) { const j = by[r.hash]; if (j) [r.st, r.why] = stateOf(j, r.folder); }
      }
      if (rows.some(r => r.st === 'wait')) gateSweep();   // read and parked → save it now (the registry's own move)
      doorPaint();
    } catch (e) { if (e.message === 'signed-out') doorPaint(); }
  }, 2500);
}
async function pool(items, n, fn) { let i = 0; await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => { while (i < items.length) await fn(items[i++]); })); }

// vet a drop: type, size, archives, twins, today's quota → the rows that will travel
async function vet(files, list, folder) {
  const rows = [];
  for (const f of files.filter(f => !junk(f))) {
    const r = { name: f.name, f, st: 'hash', why: '', pct: 0, hash: null, folder };
    const okType = folder ? (IK_OK.test(f.type) || /\.pdf$/i.test(f.name))      // «المعاملات» = Door 2's isDoc
                          : (IK_OK.test(f.type) || /\.(xlsx|docx)$/i.test(f.name));   // «الموظفون» = the main box's rule, to the letter
    if (!okType) { r.st = 'no'; r.why = WHY.bad; }
    else if (f.size > IK_MAX) { r.st = 'no'; r.why = WHY.big; }
    list.push(r); rows.push(r);
  }
  doorPaint();
  const go = rows.filter(r => r.st === 'hash');
  for (const r of go) { r.hash = await sha256hex(r.f); if (!r.hash) { r.st = 'no'; r.why = WHY.read; } }
  const seen = new Set(list.filter(r => !r.gone && !go.includes(r) && r.hash && r.st !== 'no').map(r => r.hash)), take = [];
  for (const r of go) { if (r.st !== 'hash') continue; if (seen.has(r.hash)) { r.st = 'no'; r.why = 'مكرر في هذا الإدخال'; continue; } seen.add(r.hash); take.push(r); }
  const q = take.length ? await quotaLeft() : null;
  if (q) DOOR.qlimit = q.limit;
  if (q) { const k = Math.max(0, q.remaining | 0), cut = take.splice(k); cut.forEach(r => { r.st = 'no'; r.why = WHY.quota(q.limit); });
    if (cut.length) $('#k-msg').textContent = take.length ? WHY.quotaLeft(take.length, q.limit) : WHY.quota(q.limit); }   // the app's toast, said on the screen
  doorPaint();
  return take;
}
async function send(r, path, batch) {                   // ledger row → the intake bucket (a settled file is answered, not re-sent)
  const L = await ledger(r.hash, path, batch, r.name);
  if (L.pre) { if (L.pre.status === 'refused') { r.st = 'no'; r.why = 'رُفض سابقًا'; } else r.st = 'pre'; return; }
  r.st = 'up'; doorPaint();
  await putObject('intake', path, r.f, p => { r.pct = p; doorPaint(); });
  r.st = 'read';
}
const failed = (r, e) => { r.st = 'no'; const m = (e && e.message) || ''; r.why = m === 'signed-out' ? WHY.auth : quotaErr(m) ? WHY.quota(DOOR.qlimit || '') : WHY.nojob; };

async function empAdd(files) {                          // «الموظفون»: exactly the registry's drop box
  freshDeck(DOOR.emp);
  files = await openArchives(files, DOOR.emp, null);
  const take = await vet(files, DOOR.emp, false); if (!take.length) return;
  let batch = null;
  try { batch = `B${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;     // declared = what is about to travel
    await rest('intake_batches', { method: 'POST', prefer: 'return=minimal', body: { batch_id: batch, declared_total: take.length, declared_by: await myEmail() } }); }
  catch (e) { if (e.message === 'signed-out') { take.forEach(r => failed(r, e)); doorPaint(); return; } }   // no verdict for this batch; the files still go
  await pool(take, 6, async r => {
    try { await send(r, `${Date.now().toString(36)}-fv${++DOOR.seq}-${legalMark(r.name)}${safeName(r.name)}`, batch); } catch (e) { failed(r, e); }
    doorPaint();
  });
  watchRows();
}

const folderReady = () => $('#k-name').value.trim() && $('#k-stno').value.trim();
const memberRow = r => ({ person_id: null, passport_no: '', name: '', nationality: '', passport_expiry: '', hand: {}, row_state: 'reading',
  scan_job_id: null, scan_hash: r.hash, src_path: r.src || null, portrait_src: null, passport_jpg: null, portrait_jpg: null, portrait_tier: null });
async function saveDraft() {                            // Door 2's own call — a draft, the way Door 2 keeps a folder that is still being read
  const F = DOOR.folder, rows = DOOR.dos.filter(r => r.hash && r.st !== 'no').map(memberRow);
  const id = await rpc('dossier_save', { p_id: F.id, p_status: 'draft', p_name: F.name, p_header: { st_no: F.st_no }, p_hand: HAND0, p_rows: rows });
  F.id = id; F.saved = rows.length;
}
async function dosAdd(files) {                          // «المعاملات»: name + العدد + passports → a folder Door 2 finishes
  if (!folderReady()) { doorPaint('اكتب اسم المجلد و«العدد» أولًا'); return; }
  if (!DOOR.folder) {
    DOOR.folder = { id: null, name: $('#k-name').value.trim(), st_no: $('#k-stno').value.trim(), saved: 0 };
    try { await saveDraft(); } catch (e) { DOOR.folder = null; doorPaint(e.message === 'signed-out' ? 'انتهت الجلسة · ادخل من جديد' : 'تعذّر فتح المجلد: ' + e.message); return; }
  }
  freshDeck(DOOR.dos);
  const F = DOOR.folder; files = await openArchives(files, DOOR.dos, F.id);   // a folder's archives open in the folder (Door 2's way)
  const take = await vet(files, DOOR.dos, true);
  await pool(take, 4, async r => {
    try {
      const ext = (r.name.match(/\.(pdf|jpe?g|png|webp|tiff?)$/i) || [, 'bin'])[1].toLowerCase();
      const path = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}-fv-${safeName(r.name)}`;   // a plain passport name (no legal-form marker)
      const L = await ledger(r.hash, path, null, r.name);
      try { const key = `${F.id}/src/${r.hash}.${ext}`; await putObject('dossiers', key, r.f); r.src = key; } catch (e) {}   // the folder's own copy (pictures) — never blocks the line
      if (!L.pre) { r.st = 'up'; doorPaint(); await putObject('intake', path, r.f, p => { r.pct = p; doorPaint(); }); }
      r.st = 'read';
    } catch (e) { failed(r, e); }
    doorPaint();
  });
  try { await saveDraft(); } catch (e) { doorPaint('لم يُحفظ المجلد: ' + e.message); return; }
  watchRows(); doorPaint();
}

/* the live registry's bar (app.js ikRender, compact): one segmented bar + a legend that names only what is there (≥1),
   and «مسح القائمة» once nothing is moving. Clearing is the screen only: no file, row or employee is touched. */
const BAR = { ok: ['ok', 'in', 'pre'], wait: ['wait'], rev: ['rev'], ref: ['no'], track: ['open', 'hash', 'up', 'read'] };   // wait = read, parked until the registry page saves it (its ikSweepStaged)
const BAR_SAY = { ok: m => m === 'dos' ? 'في المجلد' : 'أودعت', wait: () => gateLive() ? 'قُرئت · يُحفظ…' : 'قُرئت · بانتظار السجل', rev: () => 'مراجعة', ref: () => 'مرفوض', track: () => 'قيد الرفع' };
const REGISTRY_URL = 'https://registry.alaminlegal.com/';
function freshDeck(list) { list.forEach(r => { r.gone = true; }); $('#k-msg').textContent = ''; }   // a new drop: the previous names leave the screen
function paintBar(el, rows, m) {
  const n = {}; for (const k in BAR) n[k] = rows.filter(r => BAR[k].includes(r.st)).length;
  el.hidden = !rows.length; if (!rows.length) { el.replaceChildren(); return; }
  const bar = document.createElement('div'); bar.className = 'k-pbar';
  const leg = document.createElement('div'); leg.className = 'k-legend';
  for (const k of ['ok', 'wait', 'rev', 'ref', 'track']) {
    if (!n[k]) continue;
    const sg = document.createElement('span'); sg.className = 'seg ' + k; sg.style.flexGrow = n[k]; bar.append(sg);
    const lg = document.createElement('span'), d = document.createElement('i'), b = document.createElement('b'), w = document.createElement('span');
    lg.className = 'lg'; d.className = 'd ' + k; b.textContent = n[k]; w.textContent = BAR_SAY[k](m); lg.append(d, b, w); leg.append(lg);
    if (k === 'wait' && !gateLive()) {                                   // only the registry page saves a read file: one press opens it, and it saves them on sign-in
      const a = document.createElement('a'); a.className = 'k-go'; a.href = REGISTRY_URL; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'افتح السجل ↗';
      lg.append(a);
    }
  }
  const sp = document.createElement('span'); sp.className = 'k-lg-spacer'; leg.append(sp);
  if (!n.track) {
    const t = document.createElement('button'); t.type = 'button'; t.className = 'k-tidy'; t.textContent = 'مسح القائمة';
    t.title = 'يمسح الشاشة فقط — لا يحذف أي ملف أو موظف';
    t.addEventListener('click', () => { freshDeck(m === 'emp' ? DOOR.emp : DOOR.dos); doorPaint(); });
    leg.append(t);
  }
  el.classList.toggle('work', !!n.track); el.replaceChildren(bar, leg);
}

/* the panel: the screen's two doors, then the drop box of the chosen one */
function doorPaint(msg) {
  const P = $('#kiosk'); if (!P || P.hidden) return;
  const m = DOOR.mode;
  $('#kiosk').classList.toggle('home', !m);
  $('#kiosk').classList.toggle('dry', !!DOOR.dry);              // the test hook can never again pass for a real send: it is written on the screen             // the first page = the painted face, redrawn as crisp text in the very same layout and colours
  $('#k-home').hidden = !!m; $('#k-emp').hidden = m !== 'emp'; $('#k-dos').hidden = m !== 'dos'; $('#k-back').hidden = !m;
  $('#k-title').textContent = m === 'emp' ? 'الموظفون' : m === 'dos' ? 'المعاملات' : 'إدخال الملفات';
  if (!m) return;
  const list = m === 'emp' ? DOOR.emp : DOOR.dos, ul = $(m === 'emp' ? '#k-emp-list' : '#k-dos-list'), seen = list.filter(r => !r.gone);
  // the live compact view: the bar counts everything; under it only what a person must see — review first, then refused (upload order)
  const need = r => r.st === 'rev' ? 0 : r.st === 'no' ? 1 : -1, shown = seen.filter(r => need(r) >= 0).map((r, i) => [r, i]).sort((x, y) => need(x[0]) - need(y[0]) || x[1] - y[1]).map(p => p[0]);
  ul.replaceChildren(...shown.map(r => {
    const li = document.createElement('li'), d = document.createElement('i'), nm = document.createElement('span'), st = document.createElement('span');
    d.className = 'dot ' + (DOT[r.st] || ''); nm.className = 'nm'; nm.textContent = r.name; st.className = 'st';
    st.textContent = SAY[r.st] + (r.st === 'up' ? ` ${r.pct}%` : '') + (r.why ? ' · ' + r.why : '');
    li.append(d, nm, st); return li;
  }));
  paintBar($(m === 'emp' ? '#k-emp-bar' : '#k-dos-bar'), seen, m);
  if (m === 'dos') {
    const F = DOOR.folder, ready = !!folderReady() || !!F;
    $('#k-name').readOnly = $('#k-stno').readOnly = !!F;
    $('#k-dos-drop').classList.toggle('off', !ready);
    $('#k-dos-sum').textContent = F && F.id ? `المجلد رقم ${F.id} · مسودة في الباب الثاني · ${F.saved} جواز` : '';
    $('#k-dos-next').hidden = !(F && F.id);
  }
  if (msg !== undefined) $('#k-msg').textContent = msg; else if (!session() && !DOOR.dry) $('#k-msg').textContent = '';
}
function openDoor(m) {
  if (!session() && !DOOR.dry) { KS.want = m; showAuth('ادخل بحساب السجل لترسل الملفات'); return; }
  DOOR.mode = m; $('#k-msg').textContent = ''; doorPaint();
}
function doorSignedIn() { if (KS.on && KS.want) { const m = KS.want; KS.want = null; openDoor(m); } }
$('#k-x').addEventListener('click', closeKiosk);
$('#k-back').addEventListener('click', () => { DOOR.mode = null; $('#k-msg').textContent = ''; doorPaint(); });
document.querySelectorAll('#kiosk .k-door').forEach(b => b.addEventListener('click', () => openDoor(b.dataset.door)));
$('#k-newf').addEventListener('click', () => { DOOR.folder = null; DOOR.dos = []; $('#k-name').value = ''; $('#k-stno').value = ''; doorPaint(''); $('#k-name').focus(); });
['#k-name', '#k-stno'].forEach(s => $(s).addEventListener('input', () => doorPaint(folderReady() ? '' : undefined)));   // both written → the prompt goes
for (const [box, add] of [['#k-emp-drop', empAdd], ['#k-dos-drop', dosAdd]]) {
  const el = $(box), inp = el.querySelector('input');
  inp.addEventListener('change', () => { const fs = [...(inp.files || [])]; inp.value = ''; if (fs.length) add(fs); });
  el.addEventListener('dragover', e => { e.preventDefault(); el.classList.add('over'); });
  el.addEventListener('dragleave', () => el.classList.remove('over'));
  el.addEventListener('drop', async e => { e.preventDefault(); el.classList.remove('over'); const fs = await walkDrop(e.dataTransfer); if (fs.length) add(fs); });
}

/* dry run (tests only): every write is written down instead of sent; reads answer from a fake ledger */
function dryRest(path, method, body) {
  const D = DOOR.dry; D.log.push({ op: method, path: path.split('?')[0], body });
  if (path.startsWith('rpc/intake_quota')) return D.quota || null;
  if (path.startsWith('rpc/dossier_save')) return body.p_id || 900001;
  if (method === 'GET' && path.startsWith('scan_jobs')) {
    const m = /image_hash=(eq\.|in\.\()([0-9a-f,]+)/.exec(path), hs = m ? m[2].split(',') : [];
    return hs.filter(h => D.jobs[h]).map(h => ({ image_hash: h, ...D.jobs[h] }));
  }
  return null;
}

/* ---------- S5 · real data: the floor follows the registry, live ---------- */
// Read only. The page signs in with the registry's own account (same Supabase project, same access rules) and asks
// every 2 s what changed. It draws the world LIVE.D seconds behind the real clock, so every real time is already known
// when its moment is drawn: a file lands in the warehouse the second it was really saved (shifted by LIVE.D).
// Nothing personal is read — no names, no passport numbers; person_id is the registry's own EM-number, used only to
// tell a new employee from an existing one.
const SUPA = { url: 'https://jsmfrwjydmhcqheulpjo.supabase.co', key: 'sb_publishable_huim4LWiwS_UgSt77rpSPw_i22WlQxx' };   // the app's own public key
// ONE sign-in with the registry (owner, 2026-12-25): the factory signs in through supabase-js set up EXACTLY as V3 and the
// Admin UI do (v3.js lines 16–20: same key, same per-tab store), so on the registry's own address the factory, the V3 on its
// monitor and the registry share one sign-in in a tab — and the 6-digit code step is the registry's own (assets/step2.js).
const AUTH_KEY = 'iccmc_v2_auth';
const authStore = (() => { try { const s = sessionStorage; s.setItem('__p', '1'); s.removeItem('__p'); return s; } catch (e) { return null; } })();   // gone when the tab closes, like the app
let SBA = null;
function sbA() {                                         // the registry's sign-in client (made once supabase-js is there)
  if (!SBA && window.supabase) SBA = window.supabase.createClient(SUPA.url, SUPA.key,
    { auth: { persistSession: !!authStore, autoRefreshToken: true, storageKey: AUTH_KEY, storage: authStore || undefined } });
  return SBA;
}
const asAuth = s => s && s.access_token ? { access_token: s.access_token, exp: (s.expires_at || 0) * 1000 } : null;
let auth = (() => { try { return asAuth(JSON.parse((authStore && authStore.getItem(AUTH_KEY)) || 'null')); } catch (e) { return null; } })();   // what this tab already holds
const session = () => auth && auth.access_token ? auth : null;
function saveAuth(s) {                                   // s = a supabase-js session (or null): the factory's own view of the shared sign-in
  const had = !!session();
  auth = asAuth(s);
  if (auth) gateWatch();                                   // signed in → this page is a gate too, as the registry page is
  if (had !== !!auth && LIVE.on) startLive();              // signed in (V3 in the screen) → the live floor starts reading · signed out → empty and quiet again
}
function authWatch() {                                   // a sign-in or sign-out made by V3 on the monitor (same tab, same address) reaches the factory too
  const c = sbA(); if (!c) return setTimeout(authWatch, 200);
  c.auth.getSession().then(({ data }) => saveAuth(data.session)).catch(() => {});
  c.auth.onAuthStateChange((ev, s) => saveAuth(s));
}

/* ── the registry's own commit gate — registry-gate.js, cut VERBATIM from app.js by tools/gate-sync.js ─────────
   Signed in, this page saves what the line has read exactly as the registry page does: the same supabase-js file
   (vendor/supabase-2.110.5.js = the registry's vendor.js), the same code, the same account and its access rules.
   Its triggers are the registry's: on sign-in, when the tab comes back into view, every 20 s while in view
   (app.js ikWatchBacklog) and at once when a file of ours has been read (app.js: if(staged)ikSweepStaged()).
   Two open pages cannot make a duplicate: passport_no and (person, visa_no) are unique in the database. */
const GATE = { g: null, timer: null, last: null };
function gate() {
  if (GATE.g) return GATE.g;
  if (!window.supabase || !window.registryGate) return null;
  const sb = window.supabase.createClient(SUPA.url, SUPA.key, { accessToken: async () => { try { return await token(); } catch (e) { return null; } } });
  return (GATE.g = window.registryGate(sb));
}
const gateLive = () => !!(session() && !DOOR.dry && gate());
async function gateSweep() {
  if (!gateLive() || document.visibilityState !== 'visible') return 0;
  const g = gate(); if (g.draining()) return 0;
  try { const n = await g.sweep(); GATE.last = { at: Date.now(), n }; return n; } catch (e) { return 0; }
}
function gateWatch() { if (GATE.timer) return; GATE.timer = setInterval(gateSweep, 20000); setTimeout(gateSweep, 0); }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') gateSweep(); });
if (session()) gateWatch();                                // already signed in (this tab) → the gate opens with the page
async function api(path) {
  const tok = await token();
  const r = await fetch(`${SUPA.url}/rest/v1/${path}`, { headers: { apikey: SUPA.key, Authorization: 'Bearer ' + tok } });
  if (r.status === 401) { saveAuth(null); throw new Error('signed-out'); }
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}

const toT = iso => (Date.parse(iso) - LIVE.epoch) / 1000;   // a real time → the floor's clock
function later(at, fn) { LIVE.queue.push({ at, fn }); LIVE.queue.sort((a, b) => a.at - b.at); }
function runQueue() { while (LIVE.queue.length && LIVE.queue[0].at <= ST.t) LIVE.queue.shift().fn(); }
function liveFrame() {                                  // the floor runs LIVE.D seconds behind the real clock, at ×1
  if (LIVE.manual) return;
  const target = (Date.now() - LIVE.D * 1000 - LIVE.epoch) / 1000;
  if (target - ST.t > 600) { ST.t = target; runQueue(); return; }   // back after a long pause: no fast-forward
  while (ST.t < target - 1e-6) { runQueue(); advance(Math.min(0.05, target - ST.t)); }
  runQueue();
}
/* ── the review lamp in live mode = V3's review button (owner, 2026-12-25: "any case in the review should light the lamp,
   a representation of the review button"). The SAME two counts v3.js paintReview() asks, the same way (v3/v3.js
   reviewCount + paperCount): this person's passports/visas in V2's 'review' bucket since V3 started + their stamped
   papers waiting for a choice (only while stamped_mode is on). Read only; a count the page cannot read is 0, as in V3. */
const V3_SINCE = '2026-12-19', REV_KINDS = ['passport', 'visa'];   // ⚠ must equal v3/v3.js (V3_SINCE · REV_KINDS)
const REV = { n: null, timer: null, busy: false };
async function revEmail() { const c = sbA(); if (!c) return ''; const { data: { session: s } } = await c.auth.getSession(); return ((s && s.user && s.user.email) || '').toLowerCase(); }
async function revFiles(c, email) {
  try { const { count, error } = await c.from('v_intake_ledger').select('job_id', { count: 'exact', head: true })
      .eq('bucket', 'review').in('kind', REV_KINDS).eq('created_by', email).gte('created_at', V3_SINCE);
    if (error) throw error; return count || 0; } catch (e) { return 0; }
}
async function revPapers(c, email) {
  try { const sw = await c.from('app_settings').select('value').eq('key', 'stamped_mode').maybeSingle(); if (!sw.data || sw.data.value !== 'on') return 0;
    const { count, error } = await c.from('legal_dossier_papers').select('link_id', { count: 'exact', head: true }).eq('state', 'review').eq('created_by', email);
    if (error) throw error; return count || 0; } catch (e) { return 0; }
}
async function revPoll() {
  if (!LIVE.on || REV.busy || document.hidden) return;
  REV.busy = true;
  try { const c = sbA(), email = await revEmail(); if (!c || !email) { REV.n = 0; return; }
    const [f, p] = await Promise.all([revFiles(c, email), revPapers(c, email)]); if (LIVE.on) REV.n = f + p; }
  catch (e) {} finally { REV.busy = false; }
}
const waiting = () => LIVE.on ? (REV.n || 0) : ST.drafts;   // what the lamp and the monitor's «بانتظار المراجعة» show
document.addEventListener('visibilitychange', () => { if (!document.hidden) revPoll(); });
const SAVED = new Set(['done', 'staged', 'committed']), REVIEW = new Set(['pending-review', 'legal-review', 'needs-linking', 'review']);
const REFUSED = new Set(['failed', 'refused', 'permanently-failed', 'error']);
const fateOf = s => SAVED.has(s) ? 'saved' : REVIEW.has(s) ? 'review' : REFUSED.has(s) ? 'refused' : s === 'packet-split' ? 'split' : null;
const docKind = d => d === 'passport' ? 'p' : /^(visa|legal_)/.test(d || '') ? 'd' : 'o';

function ingestJob(r) {                                 // one scan_jobs row, as often as it changes
  const fate = fateOf(r.status), k = docKind(r.doc_type), created = Date.parse(r.created_at);
  let j = LIVE.jobs.get(r.job_id);
  if (!j) {
    if (created < LIVE.startMs - 120000) {              // an older file: on the floor only if it leaves review now
      if (fate === 'saved' && r.reviewed_at && Date.parse(r.reviewed_at) >= LIVE.startMs - 5000) {
        j = { id: r.job_id, k: k === 'd' ? 'd' : 'p', fate: 'review', tEnd: null, tFix: toT(r.reviewed_at), person: r.person_id, isNew: false, taken: true, out: true };
        LIVE.jobs.set(r.job_id, j);
        later(j.tFix, () => ready(j));
      }
      return;
    }
    j = { id: r.job_id, k, t0: toT(r.created_at), fate: null, tEnd: null, tFix: null, person: null, isNew: null, taken: false, out: false };
    LIVE.jobs.set(r.job_id, j); LIVE.lastAct = Math.max(LIVE.lastAct || 0, created);
    const bid = r.batch_id || r.job_id;
    later(j.t0, () => addCard(bid, j));
  }
  if (!j.out && k !== 'o') j.k = k;
  if (r.person_id) j.person = r.person_id;
  if (!fate) return;
  if (j.fate == null) { j.fate = fate; j.tEnd = toT(r.updated_at); if (fate === 'saved') later(j.tEnd, () => ready(j)); else if (fate === 'review') later(j.tEnd, () => drafted(j)); }   // the scan's real end · saved → ready then
  else if (j.fate !== 'saved' && fate === 'saved' && j.tFix == null)               // a person fixed it: saved now
    { j.tFix = Math.max(toT(r.reviewed_at || r.updated_at), (j.tEnd || 0) + 1); later(j.tFix, () => ready(j)); }
}
function addCard(bid, j) {                              // a file joins its upload batch; a batch that has left gets a new tray
  let B = LIVE.batches.get(bid);
  if (!B || B.closed) { B = { closed: false, b: { id: 'j' + (++ST.id), bid, kind: 'A', N: 0, cards: [], live: true } }; LIVE.batches.set(bid, B); ST.door.push(B.b); }
  B.b.cards.push(j); B.b.N++; if (B.b.tray) B.b.tray.left++;
}
function liveScan(tr, dt) {                                 // one file at a time; it leaves so that it lands on its real time
  const b = tr.b;
  if (b.pre) { tr.st = 'ride'; tr.r = ROUTE.B; tr.d = 0; tr.v = V; return; }   // a folder ticket: straight on to the legal machine
  if (!tr.cur) {
    let next = null;
    for (const c of b.cards) if (!c.taken && (!next || (c.tEnd ?? 1e12) < (next.tEnd ?? 1e12))) next = c;
    if (next) { next.taken = true; tr.cur = { t: 0, T: Infinity, outAt: Infinity, out: false, card: next }; }
  }
  const c = tr.cur;
  if (c && !c.out && !c.card.fate) {                    // still being read: if another file of the batch is already done, that one goes first
    let done = null;
    for (const x of b.cards) if (!x.taken && x.fate && (!done || x.tEnd < done.tEnd)) done = x;
    if (done) { c.card.taken = false; done.taken = true; c.card = done; }
  }
  if (c) {
    const card = c.card; c.t += dt; b.k = card.k;
    if (!c.out && card.fate && c.outAt === Infinity) {   // its real end is known: time the rest so it lands on it
      const ride = card.fate === 'saved' ? routeEnd(ROUTE.A) / V : SLIDE;   // the ride at the belt's own speed
      const dep = Math.max(ST.t + 0.6, card.tEnd - ride, (tr.lastDep ?? -1e9) + LIVE_GAP);
      c.outAt = c.t + (dep - ST.t); c.T = c.outAt + 0.35;
    }
    if (!c.out && c.t >= c.outAt) { c.out = true; tr.lastDep = ST.t; liveDepart(tr, card); }
    if (c.out && c.t >= c.T) { tr.i++; tr.cur = null; ST.lampOk = LAMP_OK; }
  }
  if (!tr.cur && tr.i >= b.N && !tr.pending && b.cards.every(x => x.taken)) {
    tr.st = 'vanish'; tr.age = 0; const B = LIVE.batches.get(b.bid); if (B && B.b === b) B.closed = true;
  }
}
function liveDepart(tr, card) {
  tr.left--; tr.pending++; card.out = true;
  const y0 = stackY(tr.left, 'o'), wx = tr.x + IN_DX, land = () => tr.pending--;
  if (card.fate === 'split') { land(); return; }       // a packet opened into its pages: they come in as their own files
  if (card.fate === 'saved') {                          // saved: alone, straight on, it lands the second it is saved
    const pts = offTray(tr, y0).concat([[EXIT_X, RIDE, ZA]]);
    move(pts, card.k === 'd' ? 'd' : 'p', () => { land(); landed(card, 'scan'); }, Math.min(V, pathLen(pts) / Math.max(0.8, card.tEnd - ST.t)), card);
  } else if (card.fate === 'review') {                  // a passport or a منح that needs a person: saved as a DRAFT, so it goes in like any other
    const pts = offTray(tr, y0).concat([[EXIT_X, RIDE, ZA]]);
    move(pts, card.k === 'd' ? 'd' : 'p', () => { land(); drafted(card); }, Math.min(V, pathLen(pts) / Math.max(0.8, card.tEnd - ST.t)), card);
  } else land();                                        // refused: it leaves the line here (the door's bar names it)
}
const LIVE_GAP = 0.9;                                    // live: files leave the scanner at least this far apart — a calm line, not a burst
function drafted(card) {                                // the second its read ends: in the warehouse as a draft (a person makes it final later)
  if (!card || card.ready || card.drafted) return; card.drafted = true; ST.drafts++;
}
function ready(card) {                                  // the second the registry really saved it: the warehouse has it, wherever its box is
  if (!card || card.ready) return; card.ready = true;
  if (card.drafted) { card.drafted = false; ST.drafts = Math.max(0, ST.drafts - 1); }   // a draft a person just made final
  ST.stored++; say(card.k === 'd' ? 'visa' : 'passport', card.isNew);
}
function landed(card, via) {
  ready(card);                                          // (already said at its real second; this only covers a box that beat its clock)
  const due = via === 'scan' ? card.tEnd : card.tFix;
  ST.log.push({ path: 'live·' + (card.k === 'd' ? 'paper' : 'passport') + (via === 'scan' ? '' : '·fixed'), late: +(ST.t - due).toFixed(2) });
  if (ST.log.length > 400) ST.log.shift();
}

function ingestFolder(r) {                              // one legal_dossiers row: saved → build → OneDrive copy
  if (!r.saved_at || Date.parse(r.saved_at) < LIVE.startMs - 120000) return;
  let F = LIVE.folders.get(r.dossier_id);
  if (!F) {
    F = { id: r.dossier_id, tSave: toT(r.saved_at), N: +r.n || 0, L: null, tStart: null, tB: null, tM: null };
    LIVE.folders.set(r.dossier_id, F); LIVE.lastAct = Math.max(LIVE.lastAct || 0, Date.parse(r.saved_at));
    later(F.tSave, () => startFolder(F));
  }
  if (+r.n) F.N = +r.n;
  if (r.b_at) { const t = toT(r.b_at); if (r.secs != null) { F.tB = t; F.tStart = t - +r.secs; } else if (F.tStart == null) F.tStart = t; }
  if (r.m_at) F.tM = toT(r.m_at);
  syncFolder(F);
}
function startFolder(F) {                               // «حفظ» pressed: the folder ticket comes in at the door with its people
  const N = Math.max(1, F.N || 1), b = { id: 'f' + F.id, kind: 'B', N, cards: [], live: true, pre: true };
  F.L = { id: b.id, N, arrived: 0, inReview: 0, scanDone: true, tReady: ST.t, Tb: 3 + 1.85 * N, copyT: NaN, live: true, finishKnown: false };
  ST.legal.push(F.L); ST.door.push(b); syncFolder(F);
}
function syncFolder(F) {
  const L = F.L; if (!L) return;
  if (F.N && F.N !== L.N && !L.out) {                  // its real size became known after the ticket came in
    if (L.arrived) L.arrived = F.N;
    L.N = F.N; if (!F.tB) L.Tb = 3 + 1.85 * F.N;
    const b = ST.door.find(x => x.id === L.id) || (ST.trays.find(t => t.b.id === L.id) || {}).b;
    if (b) { b.N = F.N; if (b.tray) Object.assign(b.tray, { i: F.N, done: F.N, outN: F.N }); }
  }
  L.realStart = F.tStart ?? L.tReady + 4;               // the build's real start (≈ 4 s after «حفظ» until it is seen)
  if (F.tB != null) { L.finish = F.tB; L.finishKnown = true; L.Tb = Math.max(0.5, F.tB - L.realStart); }
  else L.finish = Math.max(L.realStart + L.Tb, ST.t + 1);
  if (F.tM != null) { L.tM = F.tM; L.copyT = F.tM - (F.tB ?? F.tM); }
}
function liveFolderPace(f) {                            // the belt to the warehouse = the real OneDrive copy
  const end = routeEnd(ROUTE.B2), L = f.L;
  if (L.tM != null) f.v = Math.max(0.3, (end - f.d) / Math.max(0.05, L.tM - ST.t));
  else if (ST.t > L.finish + 20) f.v = V;               // no copy came (OneDrive off): it still goes in
  else f.v = f.d < end - 0.3 ? end / COPY_EST : 0;      // copy not seen yet: wait at the door of the warehouse
}

async function poll() {
  if (!LIVE.on || !LIVE.poll || LIVE.busy || document.hidden) return;
  if (!session()) { LIVE.err = ''; paintLive(); return; }   // signed out: nothing to read, the floor stays empty (no prompt)
  LIVE.busy = true;
  try {
    const since = encodeURIComponent(new Date(LIVE.since).toISOString()), from = encodeURIComponent(new Date(LIVE.startMs - 120000).toISOString());
    const jobs = await api(`scan_jobs?select=job_id,batch_id,doc_type,status,created_at,updated_at,reviewed_at,person_id&updated_at=gte.${since}&order=updated_at.asc&limit=1000`);
    for (const r of jobs) { ingestJob(r); LIVE.since = Math.max(LIVE.since, Date.parse(r.updated_at) - 3000); }
    (await api(`legal_dossiers?select=dossier_id,saved_at,b_at:build->>at,secs:build->>secs,m_at:build->>mirror_at,n:build->>n&saved_at=gte.${from}`)).forEach(ingestFolder);
    for (const F of LIVE.folders.values()) if (!F.N && !F.counting) {
      F.counting = true;
      api(`legal_dossier_members?select=member_id&dossier_id=eq.${F.id}`).then(a => { F.N = a.length; syncFolder(F); }).catch(() => { F.counting = false; });
    }
    const ask = [...LIVE.jobs.values()].filter(j => j.person && j.isNew == null && j.fate === 'saved' && !j.asked);
    if (ask.length) {                                   // new employee or added to one: when was his record made
      ask.forEach(j => j.asked = true);
      const rows = await api(`persons?select=person_id,created_at&person_id=in.(${[...new Set(ask.map(j => j.person))].map(encodeURIComponent).join(',')})`);
      const made = new Map(rows.map(p => [p.person_id, Date.parse(p.created_at)]));
      for (const j of ask) { const m = made.get(j.person); if (m != null) j.isNew = Math.abs(m - (LIVE.epoch + j.tEnd * 1000)) < 120000; }
    }
    LIVE.err = ''; LIVE.okAt = Date.now();
  } catch (e) {
    LIVE.err = e.message;
    if (e.message === 'signed-out') LIVE.err = '';     // api() already dropped the sign-in → saveAuth empties the floor; no prompt (owner, 2026-12-26)
  } finally { LIVE.busy = false; paintLive(); }
}
async function lastActivity() {
  try {
    const [j] = await api('scan_jobs?select=created_at&order=created_at.desc&limit=1');
    const [d] = await api('legal_dossiers?select=saved_at&saved_at=not.is.null&order=saved_at.desc&limit=1');
    LIVE.lastAct = Math.max(LIVE.lastAct || 0, j ? Date.parse(j.created_at) : 0, d ? Date.parse(d.saved_at) : 0) || null;
  } catch (e) {}
  paintLive();
}
const ago = ms => { const m = Math.round((Date.now() - ms) / 60000); return m < 60 ? `قبل ${Math.max(1, m)} د` : m < 2880 ? `قبل ${Math.round(m / 60)} س` : `قبل ${Math.round(m / 1440)} يوم`; };
// no status strip (owner, 2026-12-23: "the live switch is enough"): the state is the مباشر button's own tooltip, and its dot turns red on a lost connection
const LIVE_TIP = 'البيانات المباشرة من السجل (الدخول من شاشة المخزن)';
function paintLive() {
  const b = $('#mode [data-v="live"]'); $('#mode').classList.toggle('err', LIVE.on && !!LIVE.err);
  if (!LIVE.on) { LIVE.pill = ''; if (b) b.title = LIVE_TIP; return; }
  if (!session()) { LIVE.pill = 'مباشر · لا حركة قبل الدخول — افتح شاشة المخزن وادخل منها'; if (b) b.title = LIVE.pill; return; }
  const idle = !ST.trays.length && !ST.door.length && !ST.moves.length && !ST.loose.length && !ST.folders.length && !ST.legal.length && !LIVE.queue.length;
  LIVE.pill = LIVE.err ? 'تعذّر الاتصال — يعيد المحاولة' : LIVE.poll && !LIVE.okAt ? 'يتصل…'
    : `مباشر · متأخر ${LIVE.D} ث` + (idle ? ' · لا نشاط الآن' + (LIVE.lastAct ? ` · آخر نشاط ${ago(LIVE.lastAct)}` : '') : '');
  if (b) b.title = LIVE.pill;
}
function startLive(o = {}) {
  resetFloor(); ST.nextIn = Infinity;                   // live: nothing is invented
  Object.assign(LIVE, { on: true, poll: o.poll !== false, manual: !!o.manual, startMs: o.startMs ?? Date.now(), err: '', okAt: 0, lastAct: null });
  LIVE.epoch = LIVE.startMs - LIVE.D * 1000; LIVE.since = LIVE.startMs - 120000;
  LIVE.jobs.clear(); LIVE.batches.clear(); LIVE.folders.clear(); LIVE.queue.length = 0;
  clearInterval(LIVE.timer);
  if (LIVE.poll) { LIVE.timer = setInterval(poll, 2000); poll(); if (session()) lastActivity(); }
  REV.n = null; clearInterval(REV.timer); if (LIVE.poll) { REV.timer = setInterval(revPoll, 15000); revPoll(); }   // the review button's count, every 15 s
  paintLive();
}
function stopLive() { LIVE.on = false; clearInterval(LIVE.timer); clearInterval(REV.timer); REV.n = null; paintLive(); }
function demoFloor() { resetFloor(); for (let i = 0; i < 2400; i++) advance(0.1); }
function dataMode() { if (opt.data === 'live') startLive(); else { stopLive(); demoFloor(); } }
setInterval(() => LIVE.on && paintLive(), 5000);
document.addEventListener('visibilitychange', () => { if (!document.hidden && LIVE.on) poll(); });

function showAuth(msg = '') { $('#auth').hidden = false; $('#au-msg').textContent = msg; $('#au-email').focus(); }
$('#au-form').addEventListener('submit', async e => {      // the registry's sign-in: password, then (for whoever has «code_required» on) its 6-digit code
  e.preventDefault(); const c = sbA(); if (!c) return; $('#au-msg').textContent = 'يدخل…';
  try {
    const { error } = await c.auth.signInWithPassword({ email: $('#au-email').value.trim(), password: $('#au-pass').value });
    if (error) throw error;
    $('#au-pass').value = ''; $('#au-msg').textContent = '';
    let q; try { q = await window.Step2.need(c); } catch (x) { $('#au-msg').textContent = await window.Step2.fail(c, x); return; }   // step 2 = the registry's own (assets/step2.js)
    if (q && !await window.Step2.ask(c, q)) return;          // «رجوع» → signed out again, the password form is back
    const { data } = await c.auth.getSession(); saveAuth(data.session);
    $('#auth').hidden = true; setOpt('data', 'live'); doorSignedIn();
  } catch (err) { $('#au-msg').textContent = /invalid|credential/i.test(err.message || '') ? 'البريد أو كلمة المرور غير صحيحة' : 'تعذّر الدخول: ' + (err.message || err); }
});
$('#au-x').addEventListener('click', () => { if (window.Step2) window.Step2.drop(); $('#auth').hidden = true; $('#au-pass').value = ''; });
authWatch();

/* ---------- start ---------- */
paintSwitches(); build(); resize();
if (opt.data === 'live') startLive();
try { new ResizeObserver(resize).observe(stage, { box: 'device-pixel-content-box' }); }
catch (e) { new ResizeObserver(resize).observe(stage); }   // older browsers: rounded from the box instead
matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`).addEventListener('change', () => resize());   // dragged to another screen / browser zoom
requestAnimationFrame(t => { last = t; requestAnimationFrame(tick); });

window.__factory = {                                    // for measuring and driving the test from outside
  phone: (o) => { Object.assign(PHONE, o); makeCamera(); return { theta: +(HOME.theta * 180 / Math.PI).toFixed(1), phi: +(HOME.phi * 180 / Math.PI).toFixed(1), viewH: +viewH.toFixed(2) }; },   // test: try a phone framing
  layer: (k, on) => { if (R[k]) R[k].visible = !!on; return !!(R[k] && R[k].visible); },   // test: show / hide one finish layer (ao · edges · table · slats)
  iso: () => ({ theta: +(HOME.theta * 180 / Math.PI).toFixed(1), viewH: +viewH.toFixed(2), cam: opt.cam, phi: +(HOME.phi * 180 / Math.PI).toFixed(3), feet: R.ao ? R.ao.geometry.index.count / 6 : 0, edges: R.edges ? R.edges.geometry.attributes.position.count / 2 : 0, table: !!R.table, disc: R.disc ? +R.disc.rotation.y.toFixed(3) : null }),
  review: n => { if (n != null) { if (LIVE.on) REV.n = n; else ST.drafts = n; } const L = R.revLamp; return L && { drafts: ST.drafts, lit: L.lit, lens: L.lens.material.map === L.on ? 'on' : 'off', waiting: waiting(), queue: REV.n }; },   // test: set the waiting count, read the lamp
  life: () => ({ vents: (R.vents || []).map(v => +v.rotation.y.toFixed(2)), halos: (R.halos || []).length, glow: R.monGlow && +R.monGlow.material.opacity.toFixed(3), led: R.monLed && +R.monLed.material.opacity.toFixed(3) }),
  opt, plan: { FLOOR, ZM, ZA, ZB, DOCK, GX, XJ, LEGAL, LE, WH, WR },
  stats: () => ({ cap: opt.fps, fps: M.fps, avgFps: +(M.frames / ((performance.now() - M.start) / 1000)).toFixed(1), frames: M.frames, slowFrames: M.long, worstMs: +M.worst.toFixed(1), secs: +((performance.now() - M.start) / 1000).toFixed(1), pixelRatio: renderer.getPixelRatio(), calls: renderer.info.render.calls, triangles: renderer.info.render.triangles }),
  glide: glideTo, stations: () => Object.keys(STATIONS), pick, setCalm: v => { calm = !!v; },
  eta: {                                               // tests only: the one time vs. how long the floor really takes to empty
    now: () => etaWarehouse(), hold: () => { ST.nextIn = 1e9; },
    busy: () => !!(ST.door.length || ST.trays.length || ST.moves.length || ST.loose.length || ST.folders.length || ST.legal.length),
    person: () => ST.drafts > 0,   // only drafts wait for a person now, and they are already in the warehouse
    tick: (dt = 0.05) => advance(dt),
  },
  gate: { mode: V3_MODE, state: () => ({ ok: V3G.ok, open: !!(V3G.win && !V3G.win.closed), watching: !!V3G.timer, opened: V3G.opened, away: $('#mon-away').hidden ? '' : $('#mon-away').dataset.kind, frame: $('#mon-v3').getAttribute('src') || '' }),
          signIn: () => { if (V3G.sim) V3G.sim.ok = true; }, signOut: () => { if (V3G.sim) V3G.sim.ok = false; V3G.ok = false; } },   // test: the pretend gate (?gate=sim)
  mon: { open: openMon, close: closeKiosk, hits: hitsMon, view: () => monView, src: () => $('#mon-v3').src,
         at: () => { const r = canvas.getBoundingClientRect(); _v.set(MON.x, MON.y, MON.z).project(camera); return [r.left + (_v.x * 0.5 + 0.5) * r.width, r.top + (-_v.y * 0.5 + 0.5) * r.height]; } },
  kiosk: { open: openKiosk, close: closeKiosk, hits: hitsKiosk, state: () => ({ on: KS.on, moving: !!KS.tw, shown: KS.shown, fov: camera.fov, near: camera.near, view: getView() }),
           screenAt: () => { const r = canvas.getBoundingClientRect(); _v.set(...scanMap(KIOSK.x, (KIOSK.y0 + KIOSK.y1) / 2, KIOSK.z)).project(camera); return [r.left + (_v.x * 0.5 + 0.5) * r.width, r.top + (-_v.y * 0.5 + 0.5) * r.height]; } },
  door: {                                              // tests only: a dry run writes nothing, it records what would be sent
    dry: (o = {}) => { DOOR.dry = { log: [], jobs: {}, quota: null, ...o }; return DOOR.dry; }, wet: () => { DOOR.dry = null; },
    gate: () => ({ live: gateLive(), last: GATE.last, timer: !!GATE.timer, sweep: gateSweep }),
    open: openDoor, emp: empAdd, dos: dosAdd, rows: () => ({ emp: DOOR.emp.map(r => [r.name, r.st, r.why]), dos: DOOR.dos.map(r => [r.name, r.st, r.why]), folder: DOOR.folder }),
    reset: () => { DOOR.emp = []; DOOR.dos = []; DOOR.folder = null; DOOR.mode = null; doorPaint(''); }, hash: sha256hex, poll: () => new Promise(r => setTimeout(r, 2700)),
  },
  live: {                                              // drive the live mode from outside without a sign-in (tests: real rows, shifted to now)
    start: o => startLive({ poll: false, manual: true, ...o }), stop: () => { stopLive(); demoFloor(); },
    at: s => new Date(LIVE.epoch + s * 1000).toISOString(),
    feed: (jobs = [], folders = []) => { jobs.forEach(ingestJob); folders.forEach(ingestFolder); },
    run: (secs, dt = 0.05) => { for (let i = 0; i < secs / dt; i++) { runQueue(); advance(dt); } runQueue(); layoutSlats(beltShift); drawState(); placeLabels(); placeReads(); sizeScreens(); renderer.render(scene, camera); paintLive(); },
    state: () => ({ on: LIVE.on, D: LIVE.D, jobs: LIVE.jobs.size, folders: LIVE.folders.size, queue: LIVE.queue.length, err: LIVE.err, pill: LIVE.pill || '' }),
  },
  resetStats, view: () => ({ ...getView(), home: HOME.theta, unitsTall: unitsTall() }), goHome, goTo,
  step: (n = 1, dt = 1 / 60) => { for (let i = 0; i < n; i++) { sim(dt); cameraStep(dt); } placeLabels(); placeReads(); sizeScreens(); renderer.render(scene, camera); return ST.trays.map(t => `${t.b.kind}${t.b.N}:${t.st} ${t.i}/${t.b.N}@${t.x.toFixed(2)},${t.z.toFixed(2)}`); },
  run: (secs, dt = 0.05) => { for (let i = 0; i < secs / dt; i++) advance(dt); layoutSlats(beltShift); drawState(); placeLabels(); placeReads(); sizeScreens(); renderer.render(scene, camera); },   // jump ahead in time (tests only)
  state: () => ({ t: +ST.t.toFixed(1), door: ST.door.length, trays: ST.trays.map(t => ({ kind: t.b.kind, N: t.b.N, st: t.st, read: t.i, waiting: t.left, done: t.done, x: +t.x.toFixed(2), z: +t.z.toFixed(2) })),
    moves: ST.moves.length, drafts: ST.drafts, loose: ST.loose.length, folders: ST.folders.length, stored: ST.stored,
    saves: { ...ST.saves }, event: ST.event && ST.event.kind,
    legal: ST.legal.map(L => ({ N: L.N, arrived: L.arrived, inReview: L.inReview, ready: L.tReady != null, Tb: +L.Tb.toFixed(1), copy: +L.copyT.toFixed(1) })), log: ST.log.slice(-12), reads: Object.fromEntries(Object.entries(READS).map(([k, r]) => [k, r.el.hidden ? '' : r.el.textContent])) }),
  _ST: ST,
  cost: (n = 240) => { const gl = renderer.getContext(), t0 = performance.now(); for (let i = 0; i < n; i++) { sim(1 / 60); cameraStep(1 / 60); placeLabels(); renderer.render(scene, camera); gl.finish(); } return +((performance.now() - t0) / n).toFixed(2); },
  set: setOpt,
  look: (x, z, k = 3) => { clearTimeout(springTimer); moved = true; goTo(Object.assign({ theta: HOME.theta, phi: HOME.phi, target: new THREE.Vector3(x, 0.5, z) }, camera.isPerspectiveCamera ? { dist: baseDist / k, zoom: 1 } : { zoom: k }), 1); },   // test: look closely at one spot
  overlaps: () => {                                    // labels on screen that sit on top of each other
    const L = [...labelsEl.children, ...readsEl.children].filter(e => getComputedStyle(e).display !== 'none').map(e => [e.textContent, e.getBoundingClientRect()]), o = [];
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i][1], b = L[j][1]; if (a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) o.push(L[i][0] + ' × ' + L[j][0]); }
    return { shown: L.length, overlaps: o };
  },
  // how much of each belt and spot the home camera can see (a box-height point is hidden when a block is in front of it)
  sight: () => {
    const rc = new THREE.Raycaster(), solids = world.children.filter(o => o.isMesh && !o.isInstancedMesh && o.material.vertexColors && !o.material.polygonOffset);
    const seen = (x, y, z) => { _v.set(x, y, z); const d = camera.position.distanceTo(_v); rc.set(camera.position, _v.clone().sub(camera.position).normalize()); const h = rc.intersectObjects(solids)[0]; return !h || h.distance > d - 0.02; };
    const out = {}, belt = (k, z, x0, x1) => {          // % of a box's top seen along a road, and where it is hidden
      let n = 0, ok = 0; const hid = [];
      for (let x = x0; x <= x1; x += 0.25) { n++; if (seen(x, SY + BOX.h + 0.01, z)) ok++; else hid.push(+x.toFixed(2)); }
      out[k] = Math.round(100 * ok / n) + '%'; if (hid.length) out[k + 'Hidden'] = [hid[0], hid[hid.length - 1]];
    };
    belt('main', ZM, XJ + JW, DOCK.x0 - 0.3); belt('sorter', ZM, XJ - 0.4, XJ + 0.4);
    belt('roadA', ZA, WH.x1 + 0.3, XJ - JW); belt('roadB', ZB, LEGAL.inX, XJ - JW); belt('roadBafter', ZB, WH.x1 + 0.3, LEGAL.outX);
    out.scanSpot = seen(SCAN_X, SY + BOX.h + 0.01, ZM);
    out.legalIn = seen(LEGAL.inX, SY + BOX.h + 0.01, LEGAL.z1 + 0.5); out.legalOut = seen(LEGAL.outX, SY + BOX.h + 0.01, LEGAL.z1 + 0.5);
    return out;
  },
  // where a floor point lands on screen
  project: (x, y, z) => { _v.set(x, y, z).project(camera); return [+((_v.x * 0.5 + 0.5) * stage.clientWidth).toFixed(0), +((-_v.y * 0.5 + 0.5) * stage.clientHeight).toFixed(0)]; },
};
