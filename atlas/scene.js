/*
PAPER SPEC — "The Paper Atlas: A Journey in Four Folds" (Scroll-Driven 3D Pop-Up Website)
BRIEF      A scroll-driven 3D papercraft storybook website in three.js: scrolling glides a macro
           tilt-shift camera across 4 handcrafted pop-up chapters on one seamless printed atlas sheet,
           unfolding each chapter on hinges as you arrive while light shifts Morning -> Golden -> Dusk -> Night.
SUBJECT    Four distinct pop-up chapters along a curving inked road:
           I.   Windmill Meadow (Morning): octagonal paper windmill with spinning sails, timber cottages, cypresses.
           II.  Arched Canal Market (Golden Hour): turquoise canal, open-built wooden bridge, striped stalls, barges.
           III. Terracotta Observatory (Dusk): drum + layered paper dome + brass telescope, nested hillocks, lamps.
           IV.  Lantern Pagoda (Night): 3-tier stacked pagoda on a lotus pond, moon jetty, glowing lanterns & fireflies.
STOCK      Warm matte cardstock (#f6efe2), quiet two-octave fibre, kraft backs.
PALETTE    ground #d8ceb8 / wash #c6bea4 / road #efe6d0 / canal #4b9aa4 / pond #357686
           lead: terracotta #c75a46, ochre #dfa23a, slate-teal #3d6d7c, sage-pine #4f7356, plum-tile #734c66
           accents: cream #f4ebd8, warm lamp #ffc65c, coral #d66858, ink #34261c.
LIGHT      Continuous H.mixMood transition across Day -> Golden Hour -> Dusk -> Night.
LENS       FOV 26, pitch 44-47 deg, dist 54-58, focusBand 0.34, ramp 0.3, maxBlur 16 px@1080.
*/
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, layeredCard, boxFold, prismFold, platform, clusterLayout } from 'papercraft/lib/paperkit-3d.js';
import { polarCameraPos } from 'papercraft/lib/paper-motion.js';
import { createLife } from 'papercraft/lib/paper-life.js';
import { createHarness, MOODS } from './harness.js';

// ---- 1. Atlas Palette & Custom Moods -------------------------------------------------------------------------------
const C = {
  ground: '#d8ceb8', wash: '#c6bea4', washWarm: '#e0d6be', washSage: '#c6ceb8',
  road: '#efe6d0', sand: '#e8ddc4',
  canal: '#4b9aa4', canalDeep: '#2e6f7d', foam: '#f4ede0',
  terracotta: '#c75a46', ochre: '#dfa23a', slate: '#3d6d7c', copper: '#4d8a7e',
  pine: '#4f7356', pineB: '#66845c', plum: '#734c66', coral: '#d66858',
  plaster: '#f0e5ce', plasterWarm: '#ebd3a6', plasterBlue: '#cdd8dc',
  stone: '#ada596', wood: '#9e6840', woodDark: '#6b452a',
  cream: '#f4ebd8', lamp: '#ffc65c', ink: '#34261c',
};

const ATLAS_MOODS = {
  ...MOODS,
  golden: {
    ...MOODS.golden,
    key: '#ffc98c', fill: '#babed8', leak: '#8d5234',
    post: { ...MOODS.golden.post, haze: '#e4c494' },
  },
  dusk: {
    ...MOODS.dusk,
    key: '#ffb48c', fill: '#6c65a6', leak: '#634886', glow: 1.2, lamp: 6.4,
    post: { ...MOODS.dusk.post, haze: '#ba92a6', shadowTint: '#20224e' },
  },
  night: {
    ...MOODS.night,
    key: '#c6d6ff', fill: '#708cc8', leak: '#22357a', glow: 1.5, lamp: 5.8,
    post: { ...MOODS.night.post, haze: '#102048', shadowTint: '#121d46' },
  },
};

// Four chapter anchor positions along a winding S-curve
const CH = [
  { name: 'meadow',      x: -10, z:  22, camOff: [ 4.5, 1.8,  0.5], azim: -0.18, pitch: 46, dist: 56 },
  { name: 'canal',       x:  10, z:   3, camOff: [-4.5, 1.8,  0.0], azim:  0.22, pitch: 45, dist: 55 },
  { name: 'observatory', x: -10, z: -17, camOff: [ 4.5, 2.2,  0.0], azim: -0.22, pitch: 44, dist: 56 },
  { name: 'pagoda',      x:  11, z: -36, camOff: [-4.5, 2.4,  0.0], azim:  0.18, pitch: 45, dist: 57 },
];

// Curving inked atlas road weaving through all 4 chapters
const roadX = (z) => Math.sin((z + 7) * 0.088) * 11.5 + Math.cos(z * 0.17) * 1.8;
// Chapter II canal crossing diagonally around z = 3
const canalZ = (x) => 3.2 - (x - 10) * 0.24 + Math.sin(x * 0.16) * 1.8;
// Chapter IV lotus pond
const POND = { x: 11.5, z: -36.5, rx: 10.5, rz: 7.4 };
const inPond = (x, z, k = 1) => ((x - POND.x) / (POND.rx * k)) ** 2 + ((z - POND.z) / (POND.rz * k)) ** 2 < 1;

const H = createHarness({
  ground: C.ground,
  stock: '#f6efe2',
  autoOpen: false,
  roam: true,
  crossTurn: 36,
  play: false,
  view: { pitch: 46, dist: 56, target: [CH[0].x + CH[0].camOff[0], 1.8, CH[0].z] },
  bounds: { x0: -64, x1: 64, z0: -70, z1: 56 },
  light: { key: '#ffe0b8', fill: '#f0dec8', leak: '#96643a', shadowExtent: 44, distance: 96 },
  lens: { focusBand: 0.34, ramp: 0.3, maxBlur: 16, aoTint: '#52341c', haze: '#d4cbb6', greenDesat: 0.18 },
  moods: ATLAS_MOODS,
});

// ---- 2. Seamless Printed Atlas Ground ------------------------------------------------------------------------------
H.printGround(({ g, ppu, X, Z, rnd, washes, torn, band, ribbon, drifts, water }) => {
  washes([C.wash, C.washWarm, C.washSage, C.washWarm, C.wash]);

  // Chapter I meadow patches (torn sage-ochre plots)
  for (const [fx, fz, fw, fd, fa] of [[-20, 26, 13, 8, 0.18], [-2, 16, 11, 7, -0.22]]) {
    const ca = Math.cos(fa), sa = Math.sin(fa);
    const pt = ([u, v]) => [fx + u * ca - v * sa, fz + u * sa + v * ca];
    torn([[-fw / 2, -fd / 2], [fw / 2, -fd / 2], [fw / 2, fd / 2], [-fw / 2, fd / 2]].map(pt), P2.rgba('#d8c47e', 0.65));
  }

  // Chapter II Canal (horizontal-diagonal cut-stone canal across z ~ 3)
  const canalPoly = (half) => {
    const top = [], bot = [];
    for (let x = -46; x <= 56; x += 2) {
      const zc = canalZ(x);
      top.push([x, zc - half]);
      bot.unshift([x, zc + half]);
    }
    return top.concat(bot);
  };
  water(canalPoly(2.9), {
    rimPts: canalPoly(3.55),
    deepPts: canalPoly(1.4),
    edge: 'cut',
    rim: '#dfd6c2',
    colors: [C.canal, C.canalDeep],
    foamColor: C.foam,
    marks: 'ripples',
    flow: [0.95, -0.2],
  });

  // Chapter IV Lotus Pond
  const pondPoly = (k) => Array.from({ length: 44 }, (_, i) => {
    const a = (i / 44) * Math.PI * 2;
    const w = 1 + 0.06 * Math.sin(a * 3 + 0.8) + 0.04 * Math.sin(a * 5);
    return [POND.x + Math.cos(a) * POND.rx * k * w, POND.z + Math.sin(a) * POND.rz * k * w];
  });
  water(pondPoly(1.0), {
    rimPts: pondPoly(1.12),
    deepPts: pondPoly(0.62),
    rim: C.sand,
    colors: [C.canal, C.canalDeep],
    foamColor: C.foam,
    marks: 'ripples',
    flow: [0.6, 0.5],
  });
  // Printed lotus pads & pink blossoms on the pond
  for (let k = 0; k < 14; k++) {
    const a = rnd() * 6.283, r = 0.42 + rnd() * 0.44;
    const x = POND.x + Math.cos(a) * POND.rx * r, z = POND.z + Math.sin(a) * POND.rz * r;
    const rr = (0.42 + rnd() * 0.25) * ppu;
    g.fillStyle = '#537e58';
    g.beginPath(); g.moveTo(X(x), Z(z)); g.arc(X(x), Z(z), rr, a, a + 5.5); g.closePath(); g.fill();
    if (k % 2 === 0) {
      g.fillStyle = '#f2d6d8';
      g.beginPath(); g.arc(X(x) + rr * 0.25, Z(z) - rr * 0.2, rr * 0.3, 0, 7); g.fill();
    }
  }

  // Curving Inked Atlas Road connecting all 4 chapters
  torn(band(roadX, (z) => 1.45 + Math.sin(z * 0.35) * 0.14), C.road);
  ribbon(roadX, 0.78, P2.rgba('#faf3e2', 0.5), undefined, undefined, 0.2);
  for (const sd of [-1, 1]) {
    ribbon((z) => roadX(z) + sd * 1.65, 0.3, P2.rgba(P2.shade(C.stone, -0.2), 0.28), undefined, undefined, 0.15);
  }
  for (let k = 0; k < 2200; k++) {
    const z = H.bounds.z0 + rnd() * (H.bounds.z1 - H.bounds.z0);
    const x = roadX(z) + (rnd() - 0.5) * 2.4;
    if (Math.abs(z - canalZ(x)) < 3.1 || inPond(x, z, 0.95)) continue;
    const r = (0.06 + rnd() * 0.08) * ppu;
    g.fillStyle = rnd() < 0.55 ? P2.rgba(P2.shade(C.road, -0.25), 0.5) : P2.rgba('#fcf6e8', 0.65);
    g.beginPath(); g.ellipse(X(x), Z(z), r * 1.3, r, rnd() * 3, 0, 7); g.fill();
  }

  // Botanical drifts on dry land
  drifts((x, y) => {
    const wx = H.bounds.x0 + x / ppu, wz = H.bounds.z0 + y / ppu;
    if (Math.abs(wz - canalZ(wx)) < 3.8 || inPond(wx, wz, 1.15)) return;
    if (rnd() < 0.72) {
      g.strokeStyle = P2.rgba(rnd() < 0.5 ? '#6e825a' : '#8d9868', 0.7);
      g.lineWidth = 1.4;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 3, y - 4 - rnd() * 5); g.stroke();
    } else {
      g.fillStyle = rnd() < 0.5 ? C.cream : C.coral;
      for (let q = 0; q < 5; q++) {
        const a = (q / 5) * 6.283;
        g.beginPath(); g.arc(x + Math.cos(a) * 2.0, y + Math.sin(a) * 2.0, 1.4, 0, 7); g.fill();
      }
    }
  });
});

// ---- 3. Chapter Pop-Up Registry & Reusable Printers ----------------------------------------------------------------
const chapterHandles = [[], [], [], []];
const addTo = (chIdx, h) => { chapterHandles[chIdx].push(h); return h; };
const pop = (chIdx, pts, paint, o = {}) => addTo(chIdx, H.popup(pts, paint, o));

let rnd = P2.rng(2026);
const D = P2.draw2;
const between = (a, b) => a + rnd() * (b - a);
const mound = (w, h, lobes = 7, depth = 0.18) => P2.shape.mound(rnd, { w, h, lobes, depth });
const peak = (w, h, lean = 0.18) => {
  const p = [[w / 2, 0]];
  for (let i = 1; i < 24; i++) {
    const t = i / 24, x = w / 2 - t * w, k = Math.min(1, Math.abs(x / (w / 2) - lean));
    p.push([x, h * (1 - Math.pow(k, 1.65)) * (0.95 + 0.05 * Math.sin(t * 10))]);
  }
  p.push([-w / 2, 0]);
  return p;
};

// Layered planks painter
const paintPlanks = (base, { planks = 4, vertical = false } = {}) => (P) => {
  const { box, r } = P;
  P.gradient(P2.shade(base, 0.1), P2.shade(base, -0.14), 0.45); P.felt(0.7);
  const step = (vertical ? box.w : box.h) / Math.max(1, planks);
  for (let i = 0; i < planks; i++) {
    const col = P2.shade(base, (r() - 0.5) * 0.16);
    P.layer((gg) => {
      gg.fillStyle = col;
      if (vertical) gg.fillRect(box.x0 + i * step + 0.02, box.y0, step - 0.04, box.h);
      else gg.fillRect(box.x0, box.y0 + i * step + 0.02, box.w, step - 0.04);
    }, col, { lip: 0.65, shadow: 0.25 });
  }
  P.marks('hatch', { color: P2.shade(base, -0.35), alpha: 0.3, size: 0.06, angle: vertical ? Math.PI / 2 : 0.05 });
  P.innerShade(P2.shade(base, -0.5), { alpha: 0.26, blurPx: 6 });
};

// Layered bush painter
const paintBush = (base, { blossoms = true, accent = C.cream } = {}) => (P) => {
  const { box, g, r } = P;
  P.gradient(P2.shade(base, 0.14), P2.shade(base, -0.16), 0.45); P.felt(0.75);
  const dark = P2.shade(base, -0.26);
  P.layer((gg) => {
    gg.fillStyle = dark;
    for (let i = 0; i < 10; i++) {
      P2.fillLeaf(gg, box.x0 + box.w * (0.14 + (i / 9) * 0.72), box.y0 + box.h * (0.25 + r() * 0.5), box.w * 0.13, (r() - 0.5) * 1.4, 0.36);
    }
  }, dark, { lip: 0.6, shadow: 0.24 });
  if (blossoms) {
    P.layer((gg) => {
      gg.fillStyle = accent;
      for (let i = 0; i < 7; i++) {
        const cx = box.x0 + box.w * (0.18 + r() * 0.64), cy = box.y0 + box.h * (0.34 + r() * 0.46), rad = box.w * 0.042;
        for (let k = 0; k < 5; k++) { const a = (k / 5) * 6.283; gg.beginPath(); gg.arc(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad, rad * 0.7, 0, 7); gg.fill(); }
      }
    }, accent, { lip: 0.55, shadow: 0.22 });
    P.draw(() => { g.fillStyle = C.ochre; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(box.x0 + box.w * (0.2 + r() * 0.6), box.y0 + box.h * (0.35 + r() * 0.4), box.w * 0.018, 0, 7); g.fill(); } });
  }
  P.innerShade(P2.shade(base, -0.5), { alpha: 0.3, blurPx: 8 });
};

// Cached tree variants (both planes printed via { cross: true }!)
const makeTreePool = (colors, accent) => Array.from({ length: 4 }, (_, i) => {
  const h = 6.6 + i * 0.7, w = h * (0.74 + (i % 2) * 0.08);
  const pts = P2.roughen(P2.shape.radial(rnd, { cx: 0, cy: h * 0.62, rx: w * 0.48, ry: h * 0.37, lobes: 7 + (i % 2), depth: 0.16, stalk: { w: w * 0.22, base: 0 } }), rnd);
  const base = colors[i % colors.length];
  const paint = (P) => {
    const { box, r } = P;
    P.gradient(P2.shade(base, 0.14), P2.shade(base, -0.18), 0.5); P.felt(0.75);
    P.layer((gg) => {
      gg.fillStyle = C.woodDark;
      P2.fillLimb(gg, 0, box.y0, 0.03 * box.w, box.y0 + box.h * 0.3, 0.02 * box.w, box.y0 + box.h * 0.64, box.w * 0.16, box.w * 0.045);
      P2.fillLimb(gg, 0, box.y0 + box.h * 0.36, -0.14 * box.w, box.y0 + box.h * 0.46, -0.25 * box.w, box.y0 + box.h * 0.55, box.w * 0.07, box.w * 0.025);
      P2.fillLimb(gg, 0, box.y0 + box.h * 0.42, 0.14 * box.w, box.y0 + box.h * 0.52, 0.25 * box.w, box.y0 + box.h * 0.6, box.w * 0.07, box.w * 0.025);
    }, C.woodDark, { lip: 0.6, shadow: 0.28 });
    for (const [col, cnt] of [[P2.shade(base, 0.22), 9], [P2.shade(base, -0.22), 8], [accent, 7]]) {
      P.layer((gg) => {
        gg.fillStyle = col;
        for (let k = 0; k < cnt; k++) {
          const y = box.y0 + box.h * (0.36 + r() * 0.56), span = P2.spanAt(P.pts, y);
          if (!span) continue;
          P2.fillLeaf(gg, span[0] + (span[1] - span[0]) * (0.14 + r() * 0.72), y, box.w * (0.14 + r() * 0.07), (r() - 0.5) * 2.4, 0.36);
        }
      }, col, { lip: 0.7, shadow: 0.26 });
    }
    P.innerShade(P2.shade(base, -0.55), { alpha: 0.32, blurPx: 9 });
  };
  return { pts, materials: H.printed(pts, paint, { cross: true }) };
});

const MEADOW_TREES = makeTreePool([C.pine, C.pineB], C.cream);
const AUTUMN_TREES = makeTreePool(['#c97638', '#b85a3a'], C.ochre);
const NIGHT_TREES  = makeTreePool(['#466c5c', '#3c5e64'], '#f0cfd2');

function placeTree(chIdx, pool, x, z, scale = 1) {
  const v = pool[Math.floor(rnd() * pool.length)];
  return pop(chIdx, v.pts, null, { x, z, cross: true, materials: v.materials, scale, sway: 0.72 });
}

function bushStack(chIdx, x, z, { col = C.pineB, accent = C.cream, scale = 1, yaw = 0 } = {}) {
  const w = between(4.6, 6.2), inner = P2.mix(col, C.cream, 0.4);
  const node = layeredCard([
    { pts: P2.roughen(mound(w, w * 0.42, 6, 0.2), rnd), paint: paintBush(P2.shade(col, -0.08), { blossoms: false }) },
    { pts: P2.roughen(mound(w * 0.74, w * 0.3, 5, 0.14), rnd), paint: paintBush(inner, { blossoms: true, accent }), z: 0.36 },
  ], H.cardOpts(x, z, scale));
  return pop(chIdx, null, null, { node, height: w * 0.42, x, z, yaw, scale, sway: 0.55 });
}

function hillock(chIdx, x, z, { w = 4.6, h = 4.8, n = 4, col = '#8c9c82', yaw = 0 } = {}) {
  const layers = Array.from({ length: n }, (_, k) => ({
    pts: P2.roughen(peak(w * (1 - k * 0.1), h * (1 - k * 0.17), 0.18 + (k % 2 ? 0.08 : -0.05)), rnd),
    paint: (P) => {
      P.gradient(P2.shade(col, -0.14 + k * 0.11), P2.shade(col, -0.26 + k * 0.1), 0.5); P.felt(0.75);
      P.layer((gg) => { gg.fillStyle = P2.shade(col, 0.16 + k * 0.06); gg.fillRect(P.box.x0 - 0.2, P.box.y1 - P.box.h * 0.22, P.box.w + 0.4, P.box.h * 0.25); }, P2.shade(col, 0.16), { lip: 0.7, shadow: 0.22 });
    },
    z: k * 0.46,
  }));
  const node = layeredCard(layers.map((L, k) => ({ ...L, pts: L.pts.map(([px, py]) => [px + (k - 1) * w * 0.1, py]) })), H.cardOpts(x, z));
  return pop(chIdx, null, null, { node, height: h, x, z, yaw });
}

// Reusable box-fold cottage/townhouse with scalloped roof & glowing windows
const LIFE = { chimneys: [], flowers: [], floaters: [] };
function makeHouse(chIdx, { x, z, w = 4.6, d = 3.6, wallH = 3.2, roofH = 2.2, wall = C.plaster, roof = C.terracotta, trim = C.slate, door = C.copper, yaw = 0, seed = 101, chimney = true }) {
  const house = boxFold({
    w, d, wallH, roofH, paper: H.paper, seed, print: H.cardOpts(x, z),
    paints: {
      front: (P) => {
        const { box, g } = P;
        P.gradient(P2.shade(wall, 0.08), P2.shade(wall, -0.1), 0.45); P.felt(0.75);
        P.layer((gg) => { gg.fillStyle = C.stone; gg.fillRect(box.x0 - 0.1, box.y0, box.w + 0.2, box.h * 0.16); }, C.stone, { lip: 0.65, shadow: 0.24 });
        const dw = box.w * 0.22, dh = box.h * 0.48, dx = box.x0 + box.w * 0.25;
        P.layer((gg) => { gg.fillStyle = door; D.rect(gg, dx - dw / 2, box.y0, dw, dh, dw * 0.34); }, door, { lip: 0.7, shadow: 0.28 });
        for (const wx of [box.x0 + box.w * 0.56, box.x0 + box.w * 0.8]) {
          const wy = box.y0 + box.h * 0.48, ww = box.w * 0.15, wh = box.h * 0.26;
          P.layer((gg) => { gg.fillStyle = trim; D.rect(gg, wx - ww * 0.72, wy - wh * 0.12, ww * 1.44, wh * 1.24, 0.04); }, trim, { lip: 0.6, shadow: 0.25 });
          P.glow((gg) => { gg.fillStyle = C.lamp; gg.fillRect(wx - ww * 0.45, wy, ww * 0.9, wh); });
          P.draw(() => { g.strokeStyle = C.ink; g.lineWidth = 0.04; g.strokeRect(wx - ww * 0.46, wy, ww * 0.92, wh); });
        }
        P.innerShade(P2.shade(wall, -0.45), { alpha: 0.26, blurPx: 8 });
      },
      gable: (P) => {
        const { box, g } = P;
        P.gradient(P2.shade(wall, 0.06), P2.shade(wall, -0.14), 0.5); P.felt(0.75);
        const cx = box.x0 + box.w * 0.5, cy = box.y0 + box.h * 0.6, pr = Math.min(box.w, box.h) * 0.1;
        P.glow((gg) => { gg.fillStyle = C.lamp; gg.beginPath(); gg.arc(cx, cy, pr, 0, 7); gg.fill(); });
        P.draw(() => { g.strokeStyle = C.ink; g.lineWidth = 0.04; g.beginPath(); g.arc(cx, cy, pr, 0, 7); g.stroke(); });
      },
      roof: (P) => {
        P.gradient(P2.shade(roof, 0.1), P2.shade(roof, -0.12), 0.5); P.felt(0.7);
        P2.scallopTiles(P, P.box, { color: roof, rows: 6 });
        P.innerShade(P2.shade(roof, -0.5), { alpha: 0.28, blurPx: 8 });
      },
    },
  });
  if (chimney) {
    const ch = makeCard(P2.shape.rect(0.62, 1.3), {
      paper: H.paper, seed: seed + 19, thickness: 0.1, edgeWidth: 0.04, pxPerUnit: 48,
      paint: (P) => { P.gradient(C.stone, P2.shade(C.stone, -0.18), 0.5); P.felt(0.7); P.marks('brick', { color: P2.shade(C.stone, -0.4), alpha: 0.5, size: 0.18 }); },
    });
    ch.position.set(w * 0.24, -0.1, 0);
    house.userData.ridge.add(ch);
    LIFE.chimneys.push({ object: house.userData.ridge, offset: [w * 0.24, 1.3, 0] });
  }
  const h = pop(chIdx, null, null, { node: house, height: wallH + roofH, x, z, yaw });
  H.glowing(h.group);
  H.lamp(x + Math.sin(yaw) * 2.4, 2.2, z + Math.cos(yaw) * 2.4, 0.9, 12);
  return h;
}

// Streetlamp helper
const lampPostPts = P2.fromDrawing((gg) => {
  D.rect(gg, -0.24, 0, 0.48, 0.2, 0.05);
  D.rect(gg, -0.09, 0.16, 0.18, 2.35, 0.04);
  D.rect(gg, -0.28, 2.38, 0.56, 0.62, 0.08);
  D.poly(gg, [[-0.38, 2.94], [0, 3.28], [0.38, 2.94]]);
}, { w: 0.9, h: 3.4, name: 'atlas-lamp' });
const lampPostPaint = (P) => {
  const { box } = P;
  P.gradient('#3a454f', '#252d34', 0.5); P.felt(0.6);
  P.glow((gg) => { gg.fillStyle = C.lamp; gg.fillRect(box.x0 + box.w * 0.22, box.y0 + box.h * 0.72, box.w * 0.56, box.h * 0.14); });
};
function placeLamp(chIdx, x, z, scale = 1.15) {
  const h = pop(chIdx, lampPostPts, lampPostPaint, { x, z, scale });
  H.glowing(h.group);
  H.lamp(x, 3.4 * scale, z + 0.2, 0.85, 11);
  return h;
}

// ====================================================================================================================
// CHAPTER I — MORNING: THE WINDMILL MEADOW (x ~ -10, z ~ 22)
// ====================================================================================================================
{
  const cx = CH[0].x, cz = CH[0].z;
  // Octagonal Paper Windmill Tower + Spinning 4-Blade Paper Sails
  const mill = prismFold(P2.shape.ngon(8, 2.1), {
    h: 6.4, roof: 'pyramid', roofH: 2.3, center: true,
    paper: H.paper, seed: 111, print: H.cardOpts(cx, cz),
    paints: {
      wall: (P) => {
        const { box, g } = P;
        P.gradient(C.plaster, P2.shade(C.plaster, -0.1), 0.45); P.felt(0.75);
        P.layer((gg) => { gg.fillStyle = C.stone; gg.fillRect(box.x0 - 0.1, box.y0, box.w + 0.2, box.h * 0.24); }, C.stone, { lip: 0.65, shadow: 0.25 });
        P.marks('brick', { color: P2.shade(C.stone, -0.35), alpha: 0.4, size: 0.16, region: { ...box, y1: box.y0 + box.h * 0.24 } });
        P.layer((gg) => { gg.fillStyle = C.wood; gg.fillRect(box.x0 - 0.1, box.y0 + box.h * 0.54, box.w + 0.2, box.h * 0.08); }, C.wood, { lip: 0.6, shadow: 0.24 });
        P.glow((gg) => { gg.fillStyle = C.lamp; gg.fillRect(box.x0 + box.w * 0.38, box.y0 + box.h * 0.66, box.w * 0.24, box.h * 0.14); });
        P.draw(() => { g.strokeStyle = C.ink; g.lineWidth = 0.04; g.strokeRect(box.x0 + box.w * 0.38, box.y0 + box.h * 0.66, box.w * 0.24, box.h * 0.14); });
      },
      roof: (P) => { P.gradient(C.terracotta, P2.shade(C.terracotta, -0.15), 0.5); P.felt(0.7); P2.scallopTiles(P, P.box, { color: C.terracotta, rows: 5 }); },
    },
  });
  // Spinning 4-blade paper sails mounted on the front face of the mill
  const sailHub = new H.THREE.Group();
  sailHub.position.set(0, 5.4, 2.25);
  const bladePts = P2.fromDrawing((gg) => {
    D.rect(gg, -0.12, 0, 0.24, 3.6, 0.05);
    D.rect(gg, 0.06, 0.75, 0.92, 2.75, 0.08);
  }, { w: 1.4, h: 3.8, name: 'mill-blade' });
  const bladePaint = (P) => {
    const { box, g } = P;
    P.gradient(C.cream, P2.shade(C.cream, -0.1), 0.5); P.felt(0.65);
    P.draw(() => {
      g.strokeStyle = P2.rgba(C.woodDark, 0.75); g.lineWidth = 0.045;
      for (let y = box.y0 + 0.9; y < box.y1 - 0.1; y += 0.48) { g.beginPath(); g.moveTo(0, y); g.lineTo(box.x1, y); g.stroke(); }
      g.fillStyle = C.woodDark; g.fillRect(-0.12, box.y0, 0.24, box.h);
    });
  };
  const bladeMat = H.printed(bladePts, bladePaint, { cross: true });
  for (let i = 0; i < 4; i++) {
    const b = makeCard(bladePts, { paper: H.paper, materials: bladeMat, thickness: 0.05, folds: [] });
    b.rotation.z = (i * Math.PI) / 2;
    sailHub.add(b);
  }
  mill.add(sailHub);
  H.onStep((t) => { sailHub.rotation.z = -t * 0.55; });
  const mh = pop(0, null, null, { node: mill, height: 8.7, x: cx - 1.5, z: cz - 0.5, yaw: 0.22 });
  H.glowing(mh.group);

  // Two meadow cottages
  makeHouse(0, { x: cx - 9.5, z: cz + 4.5, w: 4.8, d: 3.6, wallH: 3.1, roofH: 2.2, wall: C.plasterWarm, roof: C.ochre, trim: C.pine, door: C.terracotta, yaw: 0.32, seed: 121 });
  makeHouse(0, { x: cx + 6.8, z: cz - 4.2, w: 4.4, d: 3.4, wallH: 3.0, roofH: 2.0, wall: C.plaster, roof: C.copper, trim: C.woodDark, door: C.slate, yaw: -0.28, seed: 125 });

  // Meadow trees, hillocks, wildflower bushes & fence
  hillock(0, cx - 14.5, cz - 5.5, { w: 5.5, h: 5.4, col: '#8fa37e', yaw: 0.2 });
  hillock(0, cx + 11.5, cz + 6.5, { w: 4.8, h: 4.6, n: 3, col: '#9eaa82', yaw: -0.2 });
  for (const [tx, tz, s] of [[-17, 25, 1.05], [-13, 15, 0.95], [-2, 28, 1.0], [3, 21, 0.92], [-21, 18, 1.1], [9, 17, 0.95], [-6, 13, 0.9]]) {
    placeTree(0, MEADOW_TREES, tx, tz, s);
  }
  for (const [bx, bz, s] of [[-15, 29, 1.0], [-7, 26, 0.9], [-2, 23, 0.95], [-13, 21, 0.85], [4, 25, 1.05], [-18, 22, 1.0], [-9, 16, 0.9], [2, 14, 0.95]]) {
    bushStack(0, bx, bz, { col: C.pineB, accent: rnd() < 0.5 ? C.cream : C.ochre, scale: s });
    LIFE.flowers.push([bx, bz]);
  }
  placeLamp(0, cx + 3.2, cz + 3.2);
}

// ====================================================================================================================
// CHAPTER II — GOLDEN HOUR: THE ARCHED CANAL MARKET (x ~ 10, z ~ 3)
// ====================================================================================================================
{
  const cx = CH[1].x, cz = CH[1].z;
  // Open-built wooden canal bridge spanning across canalZ(cx)
  const bridge = platform({
    w: 3.4, d: 7.4, h: 1.05, paper: H.paper, seed: 221,
    facePts: P2.fromDrawing((gg) => {
      D.rect(gg, -1.7, 0.85, 3.4, 0.22);
      for (const px of [-1.5, -0.5, 0.5, 1.5]) D.rect(gg, px - 0.12, 0, 0.24, 1.05);
    }, { w: 3.6, h: 1.15, name: 'bridge-posts' }),
    paints: {
      face: paintPlanks(C.woodDark, { planks: 2, vertical: true }),
      deck: paintPlanks(C.wood, { planks: 12, vertical: false }),
      support: paintPlanks(C.woodDark, { planks: 2, vertical: true }),
    },
    print: H.cardOpts(cx, cz),
  });
  pop(1, null, null, { node: bridge, height: 1.1, x: cx - 1.2, z: canalZ(cx - 1.2) + 3.7, level: true });

  // Canal Townhouses & Striped Market Kiosks on both banks
  makeHouse(1, { x: cx + 5.8, z: cz - 5.4, w: 5.0, d: 3.8, wallH: 3.8, roofH: 2.3, wall: C.plasterWarm, roof: C.terracotta, trim: C.slate, door: C.woodDark, yaw: -0.18, seed: 231 });
  makeHouse(1, { x: cx + 11.4, z: cz - 3.6, w: 4.4, d: 3.6, wallH: 3.4, roofH: 2.1, wall: C.plasterBlue, roof: C.slate, trim: C.ochre, door: C.terracotta, yaw: -0.32, seed: 235 });
  makeHouse(1, { x: cx + 4.2, z: cz + 6.4, w: 4.6, d: 3.6, wallH: 3.3, roofH: 2.1, wall: C.plaster, roof: C.ochre, trim: C.terracotta, door: C.copper, yaw: 0.24, seed: 239 });

  // Two striped hexagonal market stalls
  for (const [sx, sz, stripeCol, seed] of [[cx + 0.5, cz - 5.2, C.terracotta, 241], [cx + 9.2, cz + 5.0, C.slate, 245]]) {
    const stall = prismFold(P2.shape.ngon(6, 1.4), {
      h: 2.2, roof: 'pyramid', roofH: 1.4, center: true, paper: H.paper, seed, print: H.cardOpts(sx, sz),
      paints: {
        wall: (P) => {
          P.gradient(C.cream, P2.shade(C.cream, -0.1), 0.5); P.felt(0.7);
          P.layer((gg) => { gg.fillStyle = C.wood; gg.fillRect(P.box.x0, P.box.y0, P.box.w, P.box.h * 0.45); }, C.wood, { lip: 0.6, shadow: 0.25 });
          P.glow((gg) => { gg.fillStyle = C.lamp; gg.fillRect(P.box.x0 + P.box.w * 0.25, P.box.y0 + P.box.h * 0.52, P.box.w * 0.5, P.box.h * 0.3); });
        },
        roof: (P) => { P.gradient(stripeCol, P2.shade(stripeCol, -0.15), 0.5); P.felt(0.7); P.marks('stripe', { color: C.cream, alpha: 0.72, size: 0.24 }); },
      },
    });
    const sh = pop(1, null, null, { node: stall, height: 3.6, x: sx, z: sz });
    H.glowing(sh.group);
    H.lamp(sx, 2.2, sz + 1.0, 0.75, 10);
  }

  // Painted Canal Barges bobbing on the water
  const bargePts = P2.fromDrawing((gg) => {
    D.poly(gg, [[-1.3, 0.48], [1.3, 0.48], [0.9, 0], [-0.9, 0]]);
    D.rect(gg, -0.6, 0.42, 1.2, 0.65, 0.12);
  }, { w: 2.8, h: 1.25, name: 'barge' });
  const bargePaint = (hull, canopy) => (P) => {
    P.gradient(canopy, P2.shade(canopy, -0.15), 0.5); P.felt(0.65);
    P.marks('stripe', { color: C.cream, alpha: 0.65, size: 0.14 });
    P.layer((gg) => { gg.fillStyle = hull; gg.fillRect(P.box.x0 - 0.1, P.box.y0, P.box.w + 0.2, P.box.h * 0.44); }, hull, { lip: 0.65, shadow: 0.25 });
  };
  for (const [bx, yaw, hc, cc] of [[cx + 5.6, -0.22, C.terracotta, C.ochre], [cx - 7.8, 0.18, C.slate, C.terracotta], [cx + 13.5, -0.25, C.copper, C.ochre]]) {
    const bh = pop(1, bargePts, bargePaint(hc, cc), { x: bx, z: canalZ(bx), yaw, scale: 1.35, sway: 0.35 });
    LIFE.floaters.push([bh, 0.45]);
  }

  // Golden-hour trees, bushes & quay lamps
  for (const [tx, tz, s] of [[18, -3, 1.0], [16, 8, 1.05], [3, -6, 0.95], [1, 8, 0.92], [22, 4, 1.1]]) placeTree(1, AUTUMN_TREES, tx, tz, s);
  for (const [bx, bz, s] of [[15, -6, 0.95], [14, 6, 0.9], [6, 9, 1.0], [0, -2, 0.88], [19, 1, 0.95]]) bushStack(1, bx, bz, { col: '#7c8a52', accent: C.coral, scale: s });
  placeLamp(1, cx + 2.4, canalZ(cx + 2.4) - 4.0);
  placeLamp(1, cx + 6.8, canalZ(cx + 6.8) + 4.1);
}

// ====================================================================================================================
// CHAPTER III — DUSK: THE TERRACOTTA OBSERVATORY (x ~ -10, z ~ -17)
// ====================================================================================================================
{
  const cx = CH[2].x, cz = CH[2].z;
  // Circular 10-sided Terracotta Drum + Layered Paper Dome Slices + Brass Telescope!
  const drum = prismFold(P2.shape.ngon(10, 2.7), {
    h: 4.0, roof: 'flat', center: true, paper: H.paper, seed: 311, print: H.cardOpts(cx, cz),
    paints: {
      wall: (P) => {
        const { box, g } = P;
        P.gradient(C.terracotta, P2.shade(C.terracotta, -0.14), 0.45); P.felt(0.75);
        P.layer((gg) => { gg.fillStyle = C.stone; gg.fillRect(box.x0 - 0.1, box.y0, box.w + 0.2, box.h * 0.22); }, C.stone, { lip: 0.65, shadow: 0.24 });
        P.layer((gg) => { gg.fillStyle = C.cream; gg.fillRect(box.x0 - 0.1, box.y1 - box.h * 0.12, box.w + 0.2, box.h * 0.12); }, C.cream, { lip: 0.6, shadow: 0.2 });
        P.glow((gg) => { gg.fillStyle = C.lamp; D.rect(gg, box.x0 + box.w * 0.34, box.y0 + box.h * 0.36, box.w * 0.32, box.h * 0.34, 0.14); });
        P.draw(() => { g.strokeStyle = C.ink; g.lineWidth = 0.04; g.strokeRect(box.x0 + box.w * 0.34, box.y0 + box.h * 0.36, box.w * 0.32, box.h * 0.34); });
      },
      roof: (P) => { P.gradient(C.copper, P2.shade(C.copper, -0.18), 0.5); P.felt(0.7); },
    },
  });
  const dh = pop(2, null, null, { node: drum, height: 7.4, x: cx - 1.5, z: cz });
  H.glowing(dh.group);
  H.lamp(cx - 1.5, 4.6, cz + 1.8, 1.3, 16);

  // Layered copper dome slices riding the observatory's flat lid!
  const domeSlices = H.dome(0, 0, {
    r: 2.55, h: 2.8, n: 5,
    parent: drum.userData.top,
    order: dh.order + 0.4,
    paint: (P) => {
      P.gradient(C.copper, P2.shade(C.copper, -0.18), 0.45); P.felt(0.7);
      P.marks('dot', { color: C.ochre, alpha: 0.5, size: 0.05, density: 0.5 });
      P.innerShade(C.ink, { alpha: 0.28, blurPx: 8 });
    },
  });
  domeSlices.forEach((s) => addTo(2, s));

  // Brass paper telescope protruding from the observatory dome!
  const scopePts = P2.fromDrawing((gg) => {
    D.poly(gg, [[-0.2, 0], [0.2, 0], [1.9, 1.55], [1.45, 2.05]]);
    D.ell(gg, 1.72, 1.84, 0.26, 0.34);
  }, { w: 2.5, h: 2.4, name: 'telescope' });
  const scope = pop(2, scopePts, (P) => {
    P.gradient(C.ochre, P2.shade(C.ochre, -0.22), 0.45); P.felt(0.65);
    P.glow((gg) => { gg.fillStyle = '#fff2c4'; gg.beginPath(); gg.arc(P.box.x1 - 0.35, P.box.y1 - 0.35, 0.22, 0, 7); gg.fill(); });
  }, { parent: drum.userData.top, x: 0.6, z: 0.3, yaw: 0.25, order: dh.order + 0.65 });
  H.glowing(scope.group);

  // Astronomer's cottage beside the observatory
  makeHouse(2, { x: cx - 8.6, z: cz + 4.4, w: 4.5, d: 3.5, wallH: 3.1, roofH: 2.1, wall: C.plaster, roof: C.plum, trim: C.ochre, door: C.slate, yaw: 0.3, seed: 331 });

  // Dusk hillocks, cypresses, bushes & glowing streetlamps
  hillock(2, cx - 12.5, cz - 5.2, { w: 6.2, h: 6.0, col: '#6f7e78', yaw: 0.25 });
  hillock(2, cx + 7.5, cz - 4.8, { w: 5.2, h: 5.2, col: '#7d887e', yaw: -0.2 });
  for (const [tx, tz, s] of [[-17, -14, 1.05], [-15, -23, 1.0], [-4, -10, 0.95], [2, -16, 1.0], [-20, -19, 1.1], [4, -22, 0.92]]) placeTree(2, MEADOW_TREES, tx, tz, s);
  for (const [bx, bz, s] of [[-14, -10, 0.95], [-6, -12, 0.9], [-12, -21, 1.0], [1, -12, 0.92], [-7, -23, 0.95]]) bushStack(2, bx, bz, { col: C.copper, accent: C.ochre, scale: s });
  placeLamp(2, cx + 3.4, cz + 2.2);
  placeLamp(2, cx - 5.2, cz + 5.6);
}

// ====================================================================================================================
// CHAPTER IV — NIGHT: THE LANTERN PAGODA & MOON BRIDGE (x ~ 11, z ~ -36)
// ====================================================================================================================
{
  const cx = POND.x, cz = POND.z;
  // 3-Tier Stacked Paper Pagoda (three stepping prismFolds with warm glowing paper screens!)
  const paintTierWall = (P) => {
    const { box, g } = P;
    P.gradient(C.terracotta, P2.shade(C.terracotta, -0.18), 0.5); P.felt(0.7);
    P.glow((gg) => { gg.fillStyle = C.lamp; gg.fillRect(box.x0 + box.w * 0.22, box.y0 + box.h * 0.2, box.w * 0.56, box.h * 0.58); });
    P.draw(() => {
      g.strokeStyle = C.ink; g.lineWidth = 0.045;
      g.strokeRect(box.x0 + box.w * 0.22, box.y0 + box.h * 0.2, box.w * 0.56, box.h * 0.58);
      g.beginPath(); g.moveTo(box.x0 + box.w * 0.5, box.y0 + box.h * 0.2); g.lineTo(box.x0 + box.w * 0.5, box.y0 + box.h * 0.78); g.stroke();
    });
  };
  const paintTierRoof = (P) => {
    P.gradient(C.slate, P2.shade(C.slate, -0.2), 0.5); P.felt(0.7);
    P2.scallopTiles(P, P.box, { color: C.slate, rows: 4 });
  };
  const t1 = prismFold(P2.shape.ngon(6, 2.7), { h: 2.6, roof: 'flat', center: true, paper: H.paper, seed: 401, paints: { wall: paintTierWall, roof: paintTierRoof }, print: H.cardOpts(cx, cz) });
  const h1 = pop(3, null, null, { node: t1, height: 2.8, x: cx + 1.0, z: cz - 0.6 });
  H.glowing(h1.group);

  const t2 = prismFold(P2.shape.ngon(6, 2.0), { h: 2.3, roof: 'flat', center: true, paper: H.paper, seed: 405, paints: { wall: paintTierWall, roof: paintTierRoof }, print: H.cardOpts(cx, cz) });
  const h2 = pop(3, null, null, { node: t2, height: 2.5, parent: t1.userData.top, x: 0, z: 0, order: h1.order + 0.35 });
  H.glowing(h2.group);

  const t3 = prismFold(P2.shape.ngon(6, 1.35), { h: 1.9, roof: 'pyramid', roofH: 1.9, center: true, paper: H.paper, seed: 409, paints: { wall: paintTierWall, roof: paintTierRoof }, print: H.cardOpts(cx, cz) });
  const h3 = pop(3, null, null, { node: t3, height: 3.8, parent: t2.userData.top, x: 0, z: 0, order: h1.order + 0.7 });
  H.glowing(h3.group);

  H.lamp(cx + 1.0, 3.6, cz + 1.5, 1.5, 18);
  H.lamp(cx + 1.0, 7.2, cz - 0.6, 1.1, 16);

  // Open-built Wooden Moon Jetty reaching into the lotus pond
  const jetty = platform({
    w: 7.2, d: 2.3, h: 0.55, paper: H.paper, seed: 421,
    facePts: P2.fromDrawing((gg) => {
      D.rect(gg, -3.6, 0.4, 7.2, 0.16);
      for (let i = 0; i <= 6; i++) D.rect(gg, -3.5 + i * 1.14, 0, 0.16, 0.55);
    }, { w: 7.4, h: 0.62, name: 'moon-jetty' }),
    paints: {
      face: paintPlanks(C.woodDark, { planks: 2, vertical: true }),
      deck: paintPlanks(C.wood, { planks: 14, vertical: true }),
      support: paintPlanks(C.woodDark, { planks: 2, vertical: true }),
    },
    print: H.cardOpts(cx - 7.5, cz + 1.2),
  });
  const jh = pop(3, null, null, { node: jetty, height: 0.6, x: cx - 7.2, z: cz + 1.8, level: true });

  // Glowing paper lanterns floating on the pond & at the jetty tip
  const lanternPts = P2.fromDrawing((gg) => {
    D.rect(gg, -0.42, 0, 0.84, 0.16, 0.05);
    D.ell(gg, 0, 0.62, 0.44, 0.48);
    D.rect(gg, -0.22, 1.02, 0.44, 0.14, 0.04);
  }, { w: 1.0, h: 1.25, name: 'water-lantern' });
  const lanternPaint = (P) => {
    P.gradient(C.terracotta, P2.shade(C.terracotta, -0.2), 0.5); P.felt(0.6);
    P.glow((gg) => { gg.fillStyle = C.lamp; gg.beginPath(); gg.ellipse(0, P.box.y0 + P.box.h * 0.52, P.box.w * 0.34, P.box.h * 0.3, 0, 0, 7); gg.fill(); });
  };
  for (const [lx, lz, sc] of [[cx - 4.2, cz - 3.6, 0.95], [cx + 5.8, cz + 3.2, 1.0], [cx - 2.4, cz + 4.4, 0.9], [cx + 6.4, cz - 4.0, 0.95]]) {
    const lh = pop(3, lanternPts, lanternPaint, { x: lx, z: lz, cross: true, scale: sc, sway: 0.4 });
    H.glowing(lh.group);
    H.lamp(lx, 1.2, lz, 0.65, 9);
    LIFE.floaters.push([lh, 0.35]);
  }
  const jlamp = pop(3, lampPostPts, lampPostPaint, { parent: jetty.userData.deck, x: 2.8, z: -0.4, scale: 0.95, order: jh.order + 0.4 });
  H.glowing(jlamp.group);
  H.lamp(cx - 4.4, 3.4, cz + 1.4, 1.0, 13);

  // Night garden hillocks, pine trees & flowering bushes around the pond
  hillock(3, cx + 11.5, cz - 7.5, { w: 5.8, h: 5.6, col: '#5a7068', yaw: -0.2 });
  hillock(3, cx - 12.5, cz - 6.5, { w: 5.4, h: 5.2, col: '#5c726c', yaw: 0.2 });
  for (const [tx, tz, s] of [[22, -32, 1.05], [23, -40, 1.0], [1, -41, 1.0], [0, -31, 0.95], [14, -46, 1.1], [6, -27, 0.92]]) placeTree(3, NIGHT_TREES, tx, tz, s);
  for (const [bx, bz, s] of [[20, -29, 0.95], [19, -43, 1.0], [2, -36, 0.9], [4, -44, 0.95], [15, -27, 0.9]]) bushStack(3, bx, bz, { col: '#4a6e60', accent: '#f2cfd2', scale: s });
  placeLamp(3, cx - 10.8, cz + 2.8);
}

// ---- 4. Living Atlas (paper-life.js: birds, butterflies, petals, smoke, fireflies, floating boats/lanterns) --------
const life = createLife({ scene: H.scene, camera: H.camera, heroHeight: H.heroHeight, seed: 77, wind: [0.9, 0.42] });
life.flock({ size: 5, height: 3.5, colors: [C.cream, '#e8e0d0'] });
life.flyers({ count: 7, colors: ['#fff6e0', '#f6c64a', '#e88b5a'], anchors: LIFE.flowers.slice(0, 8), roam: 1.5 });
life.flyers({ count: 16, colors: ['#ffe27a', '#ffc85a'], anchors: [[POND.x, POND.z], [POND.x - 4, POND.z + 2], [POND.x + 4, POND.z - 2]], roam: 3.5, glow: 1, day: 0, night: 1 });
life.fallers({ count: 40, cut: 'petal', colors: [C.cream, '#f2d4cc', C.ochre], size: [0.16, 0.24], land: 8 });
life.puffs({ at: LIFE.chimneys, perEmitter: 3, life: 4.6, rise: 0.44, size: [0.22, 0.46], colors: [C.cream, '#eae2d2'] });
life.cloudShadows({ count: 5 });
for (const [h, roam] of LIFE.floaters) life.critter(h.group, { behaviour: 'float', roam });
life.reset(H.target);

// ---- 5. Scroll-Driven Camera Glide, Mood Blending & Chapter Pop-Up Unfolding ---------------------------------------
const Q = new URLSearchParams(location.search);
const presetScroll = Q.has('scroll') ? Math.max(0, Math.min(1, parseFloat(Q.get('scroll')) || 0)) : null;

const getScrollFrac = () => {
  if (presetScroll !== null) return presetScroll;
  const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  return Math.max(0, Math.min(1, window.scrollY / max));
};

let smoothU = presetScroll ?? 0;
const opened = [false, false, false, false];
const OPEN_AT = [-0.01, 0.14, 0.46, 0.77];

const setChapterOpen = (idx, open) => {
  if (opened[idx] === open) return;
  opened[idx] = open;
  const list = chapterHandles[idx];
  // Sort front-to-back in z for flat-stack order when rising
  const ordered = list.slice().sort((a, b) => (open ? b.z - a.z : a.z - b.z));
  ordered.forEach((h, i) => H.fold(h, open, i * 0.022));
};

// Update active chapter UI styling & right-edge tabs
const chapterEls = Array.from(document.querySelectorAll('.chapter'));
const tabEls = Array.from(document.querySelectorAll('.tab'));
let activeIdx = -1;
const syncUI = (u) => {
  const idx = Math.min(3, Math.max(0, Math.round(u * 3)));
  if (idx === activeIdx) return;
  activeIdx = idx;
  chapterEls.forEach((el, i) => el.classList.toggle('is-active', i === idx));
  tabEls.forEach((el, i) => el.classList.toggle('active', i === idx));
};

// Smooth interpolation between the 4 chapter viewpoints
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (t) => t * t * (3 - 2 * t);

const evalCamera = (u, time) => {
  const s = u * 3;
  const i = Math.min(2, Math.floor(s));
  const f = smoothstep(Math.max(0, Math.min(1, s - i)));
  const a = CH[i], b = CH[i + 1];
  const tgt = [
    lerp(a.x + a.camOff[0], b.x + b.camOff[0], f),
    lerp(a.camOff[1], b.camOff[1], f),
    lerp(a.z + a.camOff[2], b.z + b.camOff[2], f),
  ];
  const azim = lerp(a.azim, b.azim, f);
  const pitchDeg = lerp(a.pitch, b.pitch, f);
  const dist = lerp(a.dist, b.dist, f);
  const pos = polarCameraPos({ target: tgt, azim, pitchDeg, dist, time, drift: 0.25 });
  return { tgt, pos };
};

const applyMoodFor = (u) => {
  const s = u * 3;
  if (s <= 1) {
    H.mixMood('day', 'golden', smoothstep(s));
    life.setNight(0);
  } else if (s <= 2) {
    const k = smoothstep(s - 1);
    H.mixMood('golden', 'dusk', k);
    life.setNight(k * 0.5);
  } else {
    const k = smoothstep(s - 2);
    H.mixMood('dusk', 'night', k);
    life.setNight(0.5 + k * 0.5);
  }
};

H.setCameraController((time, dt, ctx) => {
  const targetU = getScrollFrac();
  smoothU += (targetU - smoothU) * Math.min(1, dt * 6.5);
  syncUI(smoothU);

  // Unfold chapters as you scroll into them (and fold far-ahead chapters back if scrolling way up)
  for (let i = 0; i < 4; i++) {
    if (!opened[i] && smoothU >= OPEN_AT[i]) setChapterOpen(i, true);
    else if (i > 0 && opened[i] && smoothU < OPEN_AT[i] - 0.14) setChapterOpen(i, false);
  }

  const c = evalCamera(smoothU, time);
  ctx.target.set(...c.tgt);
  ctx.camera.position.set(...c.pos);
  ctx.camera.lookAt(ctx.target);
  ctx.fitShadow(ctx.lights, ctx.target);
  applyMoodFor(smoothU);
  life.update(dt, ctx.target);
});

H.onRestart(() => {
  for (let i = 0; i < 4; i++) opened[i] = false;
  life.reset(H.target);
});

H.start();

// Open Chapter I immediately on load (or jump straight to ?scroll= chapter for deterministic capture)
if (presetScroll !== null) {
  smoothU = presetScroll;
  const max = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  window.scrollTo({ top: presetScroll * max, behavior: 'instant' });
  syncUI(smoothU);
  for (let i = 0; i < 4; i++) if (smoothU >= OPEN_AT[i]) setChapterOpen(i, true);
  window.__papercraft.step(4.5);
  window.__papercraft.resume();
  console.log('ATLAS_STATS', JSON.stringify({
    scroll: presetScroll,
    pieces: window.__papercraft.pieces,
    buildMs: Math.round(window.__papercraft.buildMs),
  }));
} else {
  setChapterOpen(0, true);
}
