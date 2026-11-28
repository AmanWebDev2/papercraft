/*
PAPER SPEC — "Midnight Fairground" (18s Scripted 9:16 Vertical Pop-Up Short Film / Reel)
BRIEF      A choreographed 18-second 9:16 vertical papercraft short film in three.js: a flat
           printed fairground sheet unfolds act-by-act into a spinning paper Ferris wheel,
           striped carousel, carnival tents, popcorn wagon, and glowing string-light plaza as
           the light shifts Golden Hour -> Dusk -> Starlit Night, scored by a felt piano waltz.
SUBJECT    Hero showpiece: a towering spinning paper Ferris wheel with 8 upright hanging gondolas,
           flanked by a spinning striped carousel, red-and-cream carnival tents, ticket booth,
           popcorn wagon with curling smoke, and warm fairground lamp posts inside the 9:16 safe box.
FORMAT     9:16 vertical Reel (default aspect '9:16'; ?size=1080x1920 for 1080x1920 master), 18 s, 60 fps.
STOCK      Warm matte cardstock (#f6efe2), quiet two-octave fibre, kraft backs.
PALETTE    ground #d4c9b2 / plaza #ede2c8 / crimson #c44438 / teal #3d7d80 / ochre #e3a638 /
           plum #6b466a / pine #4a6b52 / cream #f5ecd8 / lamp #ffc65c / ink #30221c.
LIGHT      Starts Golden Hour -> blends smoothly via H.mixMood to Dusk (7.5-11s) -> Midnight (11-15s)
           with sequential lamp ignition and glowing bokeh windows.
MOTION     autoOpen: false; H.cue + H.fold staggered flat-stack rises; continuous camera glide via
           glideSchedule + polarCameraPos verified with checkContinuity; spinning Ferris wheel &
           carousel driven on H.onStep; drifting confetti, smoke puffs, evening birds & night fireflies.
SOUND      3/4 Felt Piano Waltz (FeltPianoPlayer + H.setMusicRenderer offline render) + paper flaps.
*/
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, layeredCard, boxFold, prismFold } from 'papercraft/lib/paperkit-3d.js';
import { glideSchedule, polarCameraPos, checkContinuity } from 'papercraft/lib/paper-motion.js';
import { FeltPianoPlayer, renderScoreOffline } from 'papercraft/lib/paper-music.js';
import { createLife } from 'papercraft/lib/paper-life.js';
import { createHarness, MOODS } from './harness.js';

const Q = new URLSearchParams(location.search);
if (Q.has('capture')) document.body.classList.add('is-capture');

const DURATION = 18;

// ---- 1. Fairground Palette & Moods ---------------------------------------------------------------------------------
const C = {
  ground: '#d4c9b2', wash: '#c2b69c', washWarm: '#dfd3ba', plaza: '#ede2c8',
  crimson: '#c44438', teal: '#3d7d80', ochre: '#e3a638', plum: '#6b466a',
  pine: '#4a6b52', pineB: '#5e7c5a', stone: '#a69d8e', wood: '#966038', woodDark: '#613c24',
  cream: '#f5ecd8', plaster: '#efe3ca', lamp: '#ffc65c', ink: '#30221c',
};

const FAIR_MOODS = {
  ...MOODS,
  golden: {
    ...MOODS.golden,
    key: '#ffc686', ki: 3.3, fill: '#b8bcd8', fi: 0.85, leak: '#8c4e32',
    post: { ...MOODS.golden.post, haze: '#e2be8c' },
  },
  dusk: {
    ...MOODS.dusk,
    key: '#ffaf86', ki: 3.1, fill: '#6c62a8', fi: 1.35, leak: '#64468a', glow: 1.35, lamp: 7.2,
    post: { ...MOODS.dusk.post, haze: '#bc8ea4', shadowTint: '#201e4e' },
  },
  night: {
    ...MOODS.night,
    key: '#c4d4ff', ki: 1.55, fill: '#6e88c8', fi: 0.72, leak: '#203278', glow: 1.75, lamp: 7.8,
    post: { ...MOODS.night.post, haze: '#0e1b44', shadowTint: '#111a44', shadowLift: 0.045 },
  },
};

const H = createHarness({
  ground: C.ground,
  stock: '#f6efe2',
  aspect: Q.has('size') || Q.has('aspect') ? null : '9:16',
  autoOpen: false,
  roam: true,
  crossTurn: 40,
  play: false,
  mood: 'golden',
  moods: FAIR_MOODS,
  subject: [0, -3],
  view: { pitch: 44, dist: 50, target: [0, 3.2, -3], closer: 1.28, subjectY: 0.14 },
  bounds: { x0: -56, x1: 56, z0: -64, z1: 48 },
  light: { key: '#ffc686', fill: '#b8bcd8', leak: '#8c4e32', shadowExtent: 42, distance: 92 },
  lens: { focusBand: 0.36, ramp: 0.3, maxBlur: 15, aoTint: '#4e2e1c', haze: '#e2be8c', greenDesat: 0.2 },
});

// ---- 2. Printed Fairground Ground (oval plaza, curving midway path, park lawns) ------------------------------------
const midwayX = (z) => Math.sin(z * 0.12 + 0.5) * 4.2 + Math.cos(z * 0.21) * 1.4;
H.printGround(({ g, ppu, X, Z, rnd, washes, torn, band, ribbon, drifts }) => {
  washes([C.wash, C.washWarm, '#bcc4a8', C.washWarm, C.wash]);

  // Central scalloped fairground oval plaza
  const oval = (rx, rz) => Array.from({ length: 48 }, (_, i) => {
    const a = (i / 48) * Math.PI * 2;
    const w = 1 + 0.03 * Math.sin(a * 6);
    return [Math.cos(a) * rx * w, -3 + Math.sin(a) * rz * w];
  });
  torn(oval(15.2, 13.6), P2.rgba(C.stone, 0.45));
  torn(oval(14.0, 12.4), C.plaza, 'rgba(246,239,226,0.55)');
  // Decorative inked sunburst rings printed on the plaza floor
  g.save();
  g.strokeStyle = P2.rgba(C.crimson, 0.24); g.lineWidth = 0.24 * ppu;
  g.setLineDash([0.7 * ppu, 0.45 * ppu]);
  g.beginPath(); g.ellipse(X(0), Z(-3), 10.2 * ppu, 9.0 * ppu, 0, 0, Math.PI * 2); g.stroke();
  g.setLineDash([]);
  g.strokeStyle = P2.rgba(C.ochre, 0.3); g.lineWidth = 0.18 * ppu;
  g.beginPath(); g.ellipse(X(0), Z(-3), 5.6 * ppu, 5.0 * ppu, 0, 0, Math.PI * 2); g.stroke();
  g.restore();

  // Curving fairground midway path running top-to-bottom through the 9:16 frame
  torn(band(midwayX, (z) => 1.7 + Math.sin(z * 0.4) * 0.15), C.plaza);
  ribbon(midwayX, 0.9, P2.rgba('#faf2df', 0.5), undefined, undefined, 0.2);

  // Sawdust & confetti specks on the plaza and path
  for (let k = 0; k < 1400; k++) {
    const a = rnd() * 6.283, r = Math.sqrt(rnd());
    const x = Math.cos(a) * 13.5 * r, z = -3 + Math.sin(a) * 11.8 * r;
    const rad = (0.06 + rnd() * 0.08) * ppu;
    g.fillStyle = rnd() < 0.7 ? P2.rgba(P2.shade(C.plaza, -0.22), 0.45) : P2.rgba([C.crimson, C.ochre, C.teal][k % 3], 0.5);
    g.beginPath(); g.ellipse(X(x), Z(z), rad * 1.2, rad, rnd() * 3, 0, 7); g.fill();
  }

  // Park grass & flower drifts outside the plaza
  drifts((x, y) => {
    const wx = H.bounds.x0 + x / ppu, wz = H.bounds.z0 + y / ppu;
    if ((wx / 15.5) ** 2 + ((wz + 3) / 14) ** 2 < 1) return;
    if (rnd() < 0.72) {
      g.strokeStyle = P2.rgba(rnd() < 0.5 ? '#667a52' : '#829064', 0.7); g.lineWidth = 1.4;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 3, y - 4 - rnd() * 5); g.stroke();
    } else {
      g.fillStyle = rnd() < 0.5 ? C.cream : C.ochre;
      for (let q = 0; q < 5; q++) { const a = (q / 5) * 6.283; g.beginPath(); g.arc(x + Math.cos(a) * 2, y + Math.sin(a) * 2, 1.4, 0, 7); g.fill(); }
    }
  });
});

// ---- 3. Bespoke Fairground Constructions ---------------------------------------------------------------------------
let rnd = P2.rng(4040);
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

// Act buckets for choreographed cues
const ACTS = { park: [], tents: [], rides: [], lamps: [] };
const LIFE = { chimneys: [] };

// 3A. HERO SHOWPIECE: Spinning Paper Ferris Wheel (A-frame supports + 12-spoke glowing wheel + 8 upright gondolas!)
function makeFerrisWheel(x, z) {
  const root = new H.THREE.Group();
  const R = 4.3, HUB_Y = 5.4;

  // Two A-frame timber support cards (front & back of the wheel hub)
  const legPts = P2.fromDrawing((gg) => {
    D.poly(gg, [[-2.35, 0], [-1.7, 0], [-0.25, HUB_Y + 0.3], [-0.6, HUB_Y + 0.3]]);
    D.poly(gg, [[2.35, 0], [1.7, 0], [0.25, HUB_Y + 0.3], [0.6, HUB_Y + 0.3]]);
    D.rect(gg, -1.5, 1.8, 3.0, 0.34, 0.06);
    D.ell(gg, 0, HUB_Y, 0.65, 0.65);
  }, { w: 5.2, h: HUB_Y + 1.0, name: 'ferris-frame' });
  const legPaint = (P) => {
    P.gradient(C.wood, P2.shade(C.wood, -0.18), 0.5); P.felt(0.75);
    P.marks('hatch', { color: C.woodDark, alpha: 0.35, size: 0.06, angle: 0.4 });
    P.glow((gg) => { gg.fillStyle = C.lamp; gg.beginPath(); gg.arc(0, HUB_Y, 0.32, 0, 7); gg.fill(); });
  };
  const legMat = H.printed(legPts, legPaint, { cross: true });
  const frontLeg = makeCard(legPts, { paper: H.paper, materials: legMat, thickness: 0.09, folds: ['bottom'] });
  const backLeg = makeCard(legPts, { paper: H.paper, materials: legMat, thickness: 0.09, folds: ['bottom'] });
  frontLeg.position.z = 0.72;
  backLeg.position.z = -0.72;
  root.add(frontLeg, backLeg);

  // Rotating Wheel Group at (0, HUB_Y, 0)
  const wheel = new H.THREE.Group();
  wheel.position.set(0, HUB_Y, 0);
  root.add(wheel);

  // Wheel Rim + 12 Spokes (cut from one circular disc with inner radial spoke print + glowing perimeter bulbs!)
  const rimPts = P2.shape.ngon(32, R);
  // Cut 8 big pie-wedge holes so it reads as an airy, true die-cut Ferris wheel!
  const holes = [];
  for (let i = 0; i < 8; i++) {
    const a0 = (i / 8) * Math.PI * 2 + 0.09, a1 = ((i + 1) / 8) * Math.PI * 2 - 0.09;
    const rIn = 1.05, rOut = R - 0.52;
    holes.push([
      [Math.cos(a0) * rIn, Math.sin(a0) * rIn],
      [Math.cos(a0) * rOut, Math.sin(a0) * rOut],
      [Math.cos((a0 + a1) * 0.5) * rOut, Math.sin((a0 + a1) * 0.5) * rOut],
      [Math.cos(a1) * rOut, Math.sin(a1) * rOut],
      [Math.cos(a1) * rIn, Math.sin(a1) * rIn],
    ]);
  }
  const wheelCard = makeCard(rimPts, {
    paper: H.paper, seed: 501, thickness: 0.08, edgeWidth: 0.05, pxPerUnit: 44, back: 'mirror', folds: [], holes,
    paint: (P) => {
      const { g } = P;
      P.gradient(C.cream, P2.shade(C.cream, -0.1), 0.5); P.felt(0.7);
      // Crimson outer ring & ochre hub
      P.draw(() => {
        g.strokeStyle = C.crimson; g.lineWidth = 0.24;
        g.beginPath(); g.arc(0, 0, R - 0.22, 0, Math.PI * 2); g.stroke();
        g.fillStyle = C.ochre; g.beginPath(); g.arc(0, 0, 0.82, 0, Math.PI * 2); g.fill();
        g.fillStyle = C.crimson; g.beginPath(); g.arc(0, 0, 0.42, 0, Math.PI * 2); g.fill();
      });
      // 16 glowing fairground bulbs around the wheel rim!
      P.glow((gg) => {
        gg.fillStyle = C.lamp;
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * Math.PI * 2;
          gg.beginPath(); gg.arc(Math.cos(a) * (R - 0.24), Math.sin(a) * (R - 0.24), 0.14, 0, 7); gg.fill();
        }
      });
    },
  });
  wheel.add(wheelCard);

  // 8 Hanging Paper Gondolas (counter-rotated so they always hang upright!)
  const gondolas = [];
  const gondPts = P2.fromDrawing((gg) => {
    D.rect(gg, -0.07, 0.55, 0.14, 0.5, 0.04); // hanger bar
    D.rect(gg, -0.58, 0, 1.16, 0.72, 0.16);   // cabin bucket
    D.poly(gg, [[-0.64, 0.68], [0, 1.0], [0.64, 0.68]]); // canopy roof
  }, { w: 1.45, h: 1.18, name: 'gondola' });
  const gondCols = [C.crimson, C.ochre, C.teal, C.plum];
  const gondMats = gondCols.map((col, i) => H.printed(gondPts, (P) => {
    const { box } = P;
    P.gradient(col, P2.shade(col, -0.16), 0.5); P.felt(0.65);
    P.layer((gg) => { gg.fillStyle = C.cream; gg.fillRect(box.x0, box.y0 + box.h * 0.52, box.w, box.h * 0.12); }, C.cream, { lip: 0.6, shadow: 0.22 });
    P.glow((gg) => { gg.fillStyle = C.lamp; gg.fillRect(box.x0 + box.w * 0.25, box.y0 + box.h * 0.22, box.w * 0.5, box.h * 0.28); });
  }, { cross: true }));

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const pivot = new H.THREE.Group();
    pivot.position.set(Math.cos(a) * (R - 0.28), Math.sin(a) * (R - 0.28), (i % 2 ? 0.26 : -0.26));
    const card = makeCard(gondPts, { paper: H.paper, materials: gondMats[i % gondMats.length], thickness: 0.06, folds: [] });
    card.position.y = -0.95;
    pivot.add(card);
    wheel.add(pivot);
    gondolas.push(pivot);
  }

  H.onStep((t) => {
    const ang = t * 0.42;
    wheel.rotation.z = ang;
    for (const gp of gondolas) gp.rotation.z = -ang;
  });

  const h = H.popup(null, null, { node: root, height: HUB_Y + R, x, z, yaw: 0.14 });
  H.glowing(h.group);
  H.lamp(x, HUB_Y + 0.5, z + 2.4, 1.5, 18);
  ACTS.rides.push(h);
  return h;
}

// 3B. Spinning Striped Paper Carousel (prismFold pavilion + spinning ring of paper horses!)
function makeCarousel(x, z) {
  const pav = prismFold(P2.shape.ngon(8, 2.55), {
    h: 2.3, roof: 'pyramid', roofH: 2.1, center: true, paper: H.paper, seed: 521, print: H.cardOpts(x, z),
    paints: {
      wall: (P) => {
        const { box, g } = P;
        P.gradient(C.cream, P2.shade(C.cream, -0.1), 0.5); P.felt(0.7);
        P.layer((gg) => { gg.fillStyle = C.teal; gg.fillRect(box.x0 - 0.1, box.y0, box.w + 0.2, box.h * 0.34); }, C.teal, { lip: 0.6, shadow: 0.24 });
        P.glow((gg) => { gg.fillStyle = C.lamp; gg.fillRect(box.x0 + box.w * 0.18, box.y0 + box.h * 0.38, box.w * 0.64, box.h * 0.48); });
        P.draw(() => { g.strokeStyle = C.ochre; g.lineWidth = 0.06; g.strokeRect(box.x0 + box.w * 0.18, box.y0 + box.h * 0.38, box.w * 0.64, box.h * 0.48); });
      },
      roof: (P) => {
        P.gradient(C.crimson, P2.shade(C.crimson, -0.14), 0.5); P.felt(0.7);
        P.marks('stripe', { color: C.cream, alpha: 0.78, size: 0.28 });
      },
    },
  });
  // Spinning pennant flag ring on top of carousel
  const spinner = new H.THREE.Group();
  spinner.position.set(0, 4.35, 0);
  const flagPts = P2.fromDrawing((gg) => { D.rect(gg, -0.06, 0, 0.12, 1.0); D.poly(gg, [[0.04, 0.45], [0.85, 0.72], [0.04, 0.98]]); }, { w: 1.1, h: 1.1, name: 'flag' });
  const flag = makeCard(flagPts, { paper: H.paper, seed: 529, thickness: 0.05, back: 'mirror', folds: [], paint: (P) => { P.gradient(C.ochre, P2.shade(C.ochre, -0.15), 0.5); P.felt(0.6); } });
  spinner.add(flag);
  pav.add(spinner);
  H.onStep((t) => { spinner.rotation.y = t * 1.4; });

  const h = H.popup(null, null, { node: pav, height: 5.2, x, z });
  H.glowing(h.group);
  H.lamp(x, 2.8, z + 1.8, 1.2, 14);
  ACTS.rides.push(h);
  return h;
}

// 3C. Striped Carnival Tents & Glowing Popcorn Wagon / Ticket Booth
function makeTent(x, z, r, hWall, roofH, colA, colB, seed) {
  const tent = prismFold(P2.shape.ngon(6, r), {
    h: hWall, roof: 'pyramid', roofH, center: true, paper: H.paper, seed, print: H.cardOpts(x, z),
    paints: {
      wall: (P) => {
        const { box } = P;
        P.gradient(C.cream, P2.shade(C.cream, -0.1), 0.5); P.felt(0.72);
        P.marks('stripe', { color: colA, alpha: 0.65, size: 0.25 });
        P.glow((gg) => { gg.fillStyle = C.lamp; gg.fillRect(box.x0 + box.w * 0.28, box.y0 + box.h * 0.26, box.w * 0.44, box.h * 0.5); });
      },
      roof: (P) => {
        P.gradient(colA, P2.shade(colA, -0.14), 0.5); P.felt(0.7);
        P.marks('stripe', { color: colB, alpha: 0.76, size: 0.24 });
      },
    },
  });
  const h = H.popup(null, null, { node: tent, height: hWall + roofH, x, z });
  H.glowing(h.group);
  H.lamp(x, 2.2, z + 1.4, 0.9, 12);
  ACTS.tents.push(h);
  return h;
}

function makeWagon(x, z, roofCol, wallCol, yaw, seed) {
  const box = boxFold({
    w: 3.6, d: 2.6, wallH: 2.5, roofH: 1.5, paper: H.paper, seed, print: H.cardOpts(x, z),
    paints: {
      front: (P) => {
        const { box: b, g } = P;
        P.gradient(wallCol, P2.shade(wallCol, -0.12), 0.5); P.felt(0.72);
        P.layer((gg) => { gg.fillStyle = C.crimson; gg.fillRect(b.x0, b.y0, b.w, b.h * 0.36); }, C.crimson, { lip: 0.6, shadow: 0.25 });
        P.glow((gg) => { gg.fillStyle = C.lamp; gg.fillRect(b.x0 + b.w * 0.16, b.y0 + b.h * 0.44, b.w * 0.68, b.h * 0.38); });
        P.draw(() => { g.strokeStyle = C.ink; g.lineWidth = 0.04; g.strokeRect(b.x0 + b.w * 0.16, b.y0 + b.h * 0.44, b.w * 0.68, b.h * 0.38); });
      },
      gable: (P) => { P.gradient(wallCol, P2.shade(wallCol, -0.15), 0.5); P.felt(0.7); P.marks('stripe', { color: C.crimson, alpha: 0.5, size: 0.22 }); },
      roof: (P) => { P.gradient(roofCol, P2.shade(roofCol, -0.14), 0.5); P.felt(0.7); P2.scallopTiles(P, P.box, { color: roofCol, rows: 5 }); },
    },
  });
  const ch = makeCard(P2.shape.rect(0.46, 1.05), { paper: H.paper, seed: seed + 9, thickness: 0.08, paint: (P) => { P.gradient('#4a4440', '#2c2824', 0.5); P.felt(0.6); } });
  ch.position.set(0.85, -0.05, 0);
  box.userData.ridge.add(ch);
  LIFE.chimneys.push({ object: box.userData.ridge, offset: [0.85, 1.05, 0] });
  const h = H.popup(null, null, { node: box, height: 4.0, x, z, yaw });
  H.glowing(h.group);
  H.lamp(x, 2.2, z + 1.5, 0.95, 11);
  ACTS.tents.push(h);
  return h;
}

// 3D. Fairground Lamp Posts, Park Trees, Layered Bushes & Hillocks
const lampPts = P2.fromDrawing((gg) => {
  D.rect(gg, -0.24, 0, 0.48, 0.2, 0.05);
  D.rect(gg, -0.09, 0.16, 0.18, 2.55, 0.04);
  D.ell(gg, 0, 2.9, 0.34, 0.36);
  D.poly(gg, [[-0.38, 3.15], [0, 3.45], [0.38, 3.15]]);
}, { w: 0.9, h: 3.55, name: 'fair-lamp' });
const lampPaint = (P) => {
  P.gradient('#38444e', '#242c34', 0.5); P.felt(0.6);
  P.glow((gg) => { gg.fillStyle = C.lamp; gg.beginPath(); gg.arc(0, P.box.y0 + P.box.h * 0.81, 0.28, 0, 7); gg.fill(); });
};
function placeFairLamp(x, z, scale = 1.1) {
  const h = H.popup(lampPts, lampPaint, { x, z, cross: true, scale });
  H.glowing(h.group);
  H.lamp(x, 3.3 * scale, z, 0.95, 12);
  ACTS.lamps.push(h);
  return h;
}

const TREE_POOL = Array.from({ length: 4 }, (_, i) => {
  const h = 6.8 + i * 0.75, w = h * (0.74 + (i % 2) * 0.08);
  const pts = P2.roughen(P2.shape.radial(rnd, { cx: 0, cy: h * 0.62, rx: w * 0.48, ry: h * 0.37, lobes: 7 + (i % 2), depth: 0.16, stalk: { w: w * 0.22, base: 0 } }), rnd);
  const base = i % 2 === 0 ? C.pine : C.pineB;
  const paint = (P) => {
    const { box, r } = P;
    P.gradient(P2.shade(base, 0.14), P2.shade(base, -0.18), 0.5); P.felt(0.75);
    P.layer((gg) => {
      gg.fillStyle = C.woodDark;
      P2.fillLimb(gg, 0, box.y0, 0.02 * box.w, box.y0 + box.h * 0.3, 0.02 * box.w, box.y0 + box.h * 0.64, box.w * 0.16, box.w * 0.045);
    }, C.woodDark, { lip: 0.6, shadow: 0.26 });
    for (const [col, cnt] of [[P2.shade(base, 0.2), 9], [P2.shade(base, -0.22), 8], [C.ochre, 6]]) {
      P.layer((gg) => {
        gg.fillStyle = col;
        for (let k = 0; k < cnt; k++) {
          const y = box.y0 + box.h * (0.36 + r() * 0.56), span = P2.spanAt(P.pts, y);
          if (!span) continue;
          P2.fillLeaf(gg, span[0] + (span[1] - span[0]) * (0.14 + r() * 0.72), y, box.w * (0.14 + r() * 0.07), (r() - 0.5) * 2.4, 0.36);
        }
      }, col, { lip: 0.68, shadow: 0.26 });
    }
    P.innerShade(P2.shade(base, -0.55), { alpha: 0.32, blurPx: 9 });
  };
  return { pts, materials: H.printed(pts, paint, { cross: true }) };
});

function placeTree(x, z, scale = 1) {
  const v = TREE_POOL[Math.floor(rnd() * TREE_POOL.length)];
  const h = H.popup(v.pts, null, { x, z, cross: true, materials: v.materials, scale, sway: 0.7 });
  ACTS.park.push(h);
  return h;
}

function placeBush(x, z, scale = 1) {
  const w = between(4.2, 5.6), col = rnd() < 0.5 ? C.pineB : C.teal, inner = P2.mix(col, C.cream, 0.42);
  const paintB = (base, flowers) => (P) => {
    const { box, r } = P;
    P.gradient(P2.shade(base, 0.14), P2.shade(base, -0.15), 0.5); P.felt(0.75);
    if (flowers) {
      P.layer((gg) => {
        gg.fillStyle = rnd() < 0.5 ? C.cream : C.ochre;
        for (let i = 0; i < 6; i++) {
          const cx = box.x0 + box.w * (0.2 + r() * 0.6), cy = box.y0 + box.h * (0.35 + r() * 0.45);
          gg.beginPath(); gg.arc(cx, cy, box.w * 0.045, 0, 7); gg.fill();
        }
      }, C.cream, { lip: 0.55, shadow: 0.2 });
    }
    P.innerShade(P2.shade(base, -0.5), { alpha: 0.3, blurPx: 8 });
  };
  const node = layeredCard([
    { pts: P2.roughen(mound(w, w * 0.42, 6, 0.2), rnd), paint: paintB(P2.shade(col, -0.08), false) },
    { pts: P2.roughen(mound(w * 0.72, w * 0.3, 5, 0.15), rnd), paint: paintB(inner, true), z: 0.34 },
  ], H.cardOpts(x, z, scale));
  const h = H.popup(null, null, { node, height: w * 0.42, x, z, yaw: (rnd() - 0.5) * 0.5, scale, sway: 0.55 });
  ACTS.park.push(h);
  return h;
}

function placeHillock(x, z, w, h, col) {
  const layers = Array.from({ length: 3 }, (_, k) => ({
    pts: P2.roughen(peak(w * (1 - k * 0.12), h * (1 - k * 0.18), 0.18), rnd),
    paint: (P) => { P.gradient(P2.shade(col, -0.12 + k * 0.12), P2.shade(col, -0.25 + k * 0.1), 0.5); P.felt(0.75); },
    z: k * 0.45,
  }));
  const node = layeredCard(layers, H.cardOpts(x, z));
  const handle = H.popup(null, null, { node, height: h, x, z });
  ACTS.park.push(handle);
  return handle;
}

// ---- 4. Assemble the Fairground World (Vertical 9:16 Composition) --------------------------------------------------
// Hero Ferris Wheel right at center-top of the safe box; Carousel & Tents arranged around the oval plaza
makeFerrisWheel(-1.2, -5.8);
makeCarousel(5.2, -1.0);
makeTent(-6.8, -0.5, 2.0, 2.3, 1.9, C.crimson, C.cream, 601);
makeTent(6.4, -8.5, 1.9, 2.2, 1.8, C.teal, C.ochre, 605);
makeTent(-7.4, -10.8, 2.1, 2.3, 2.0, C.plum, C.cream, 609);
makeWagon(-4.6, 5.2, C.crimson, C.plaster, 0.25, 621);
makeWagon(3.8, 6.2, C.ochre, C.plaster, -0.28, 625);

// Ring of glowing fairground lamp posts around the plaza
for (const [lx, lz] of [[-5.2, 1.8], [3.6, 2.8], [-3.8, -9.2], [4.2, -5.4], [-0.4, 7.8], [0.8, -12.6]]) {
  placeFairLamp(lx, lz);
}

// Park trees, bushes & far hillocks filling the tall 9:16 top & bottom rows
for (const [hx, hz, w, h, col] of [[-12, -22, 6.5, 6.2, '#738574'], [10, -24, 6.2, 5.8, '#6e8074'], [-15, -14, 5.2, 5.0, '#7c8d78'], [14, -15, 5.4, 5.2, '#7c8d78']]) {
  placeHillock(hx, hz, w, h, col);
}
for (const [tx, tz, s] of [
  [-11, -18, 1.05], [-3, -21, 1.1], [5, -19, 1.0], [12, -18, 1.05], [-13, -7, 1.0], [12, -5, 1.0],
  [-12, 3, 1.05], [11, 4, 1.0], [-9, 11, 1.1], [8, 12, 1.05], [-1, -28, 1.15], [8, -29, 1.1], [-9, -29, 1.1],
]) placeTree(tx, tz, s);

for (const [bx, bz, s] of [
  [-9, -15, 1.0], [2, -16, 0.95], [9, -12, 0.95], [-10, -3, 0.9], [9, 1, 0.95],
  [-7, 8, 1.0], [6, 9, 0.95], [-3, 13, 1.1], [3, 14, 1.15], [-9, 16, 1.4], [9, 17, 1.45],
]) placeBush(bx, bz, s);

// Big heavily blurred foreground framing trees/bushes at the bottom of the 9:16 frame
for (const [sx, dz, s] of [[-0.85, 5.5, 1.85], [0.85, 6.2, 1.9], [0.05, 7.6, 1.55]]) {
  const p = H.groundAt(sx, -1);
  if (p) placeBush(p.x, p.z + dz, s);
}

// ---- 5. Living World (confetti, popcorn smoke, birds, night fireflies) ---------------------------------------------
const life = createLife({ scene: H.scene, camera: H.camera, heroHeight: H.heroHeight, seed: 91, wind: [0.88, 0.45] });
life.fallers({ count: 44, cut: 'confetti', colors: [C.crimson, C.ochre, C.cream, C.teal], size: [0.14, 0.22], land: 7 });
life.puffs({ at: LIFE.chimneys, perEmitter: 3, life: 4.2, rise: 0.48, size: [0.22, 0.45], colors: [C.cream, '#ece2d0'] });
life.flock({ size: 5, height: 3.8, colors: [C.cream, '#e8dfd0'], day: 1, night: 0.2 });
life.flyers({ count: 22, colors: ['#ffe27a', '#ffc65c', '#fff2b2'], anchors: [[0, -4], [-5, 1], [5, -1], [0, 4]], roam: 4.5, glow: 1, day: 0, night: 1 });
life.reset(H.target);

// ---- 6. 3/4 Felt Piano Fairground Waltz Score (paper-music.js) -----------------------------------------------------
const SCORE = {
  bpm: 88, gain: 0.56, seed: 31,
  bars: [
    // Warm F major / D minor nostalgic fairground waltz (3 beats per bar)
    { beats: 3, chord: [53, 60, 65], bass: [[0, 41]], melody: [[0, 69], [2, 72]] },
    { beats: 3, chord: [55, 60, 64], bass: [[0, 48]], melody: [[0, 74], [1.5, 72], [2.5, 69]] },
    { beats: 3, chord: [57, 62, 65], bass: [[0, 50]], melody: [[0, 67], [2, 65]] },
    { beats: 3, chord: [53, 58, 62], bass: [[0, 46]], melody: [[0, 69], [1.5, 67], [2.5, 65]] },
    { beats: 3, chord: [53, 60, 65], bass: [[0, 41]], melody: [[0, 72], [2, 74]] },
    { beats: 3, chord: [57, 60, 64], bass: [[0, 45]], melody: [[0, 76], [1.5, 74], [2.5, 72]] },
    { beats: 3, chord: [58, 62, 65], bass: [[0, 46]], melody: [[0, 74], [2, 69]] },
    { beats: 3, chord: [55, 60, 64], bass: [[0, 48]], melody: [[0, 67], [2, 65]] },
  ],
};
H.setMusicRenderer((seconds, sampleRate, from) => renderScoreOffline(SCORE, seconds, { sampleRate, from }));
const piano = new FeltPianoPlayer(SCORE);

// ---- 7. Choreographed 18-Second Camera, Cues & Lighting Timeline ---------------------------------------------------
const glide = glideSchedule({
  duration: DURATION, fps: 60,
  holdStart: 0.8, easeIn: 2.2, easeOut: 2.4, holdEnd: 1.0,
  dips: [{ at: 0.36, amount: 0.45, width: 0.14 }, { at: 0.72, amount: 0.4, width: 0.14 }],
});

const evalCam = (t) => {
  const tt = Math.min(DURATION, Math.max(0, t));
  const u = glide(tt);
  // Sweeping S-orbit & crane down into the Ferris wheel, then pull-back finale
  const azim = -0.34 + 0.68 * Math.sin(u * Math.PI * 0.82);
  const pitchDeg = 52 - 11 * Math.sin(u * Math.PI * 0.85) + 4 * u;
  const dist = 56 - 12 * Math.sin(u * Math.PI * 0.9) + 4 * u;
  const tgt = [Math.sin(u * Math.PI) * 1.4, 2.2 + 2.2 * Math.sin(u * Math.PI * 0.8), -2.2 - 1.8 * u];
  const pos = polarCameraPos({ target: tgt, azim, pitchDeg, dist, time: tt, drift: 0.18 });
  return { tgt, yaw: azim, dist, pitchDeg, pos };
};

const continuity = checkContinuity(evalCam, { duration: DURATION, fps: 60 });
if (!continuity.ok) console.warn('Camera continuity issues:', continuity.issues);

// Choreographed pop-up cues (re-armed automatically on every restart()!)
H.cue(0.7, () => {
  const sorted = ACTS.park.slice().sort((a, b) => b.z - a.z);
  sorted.forEach((h, i) => H.fold(h, true, i * 0.04));
});
H.cue(2.4, () => {
  ACTS.tents.forEach((h, i) => H.fold(h, true, i * 0.16));
});
H.cue(4.0, () => {
  ACTS.rides.forEach((h, i) => H.fold(h, true, i * 0.35));
});
H.cue(6.2, () => {
  ACTS.lamps.forEach((h, i) => H.fold(h, true, i * 0.12));
});

const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// UI progress elements
const progressEl = document.getElementById('progress');
const timeEl = document.getElementById('time');
const fmt = (s) => `00:${String(Math.min(DURATION, Math.floor(s))).padStart(2, '0')}`;

H.setCameraController((time, dt, ctx) => {
  const t = Math.min(DURATION, time);
  const c = evalCam(t);
  ctx.target.set(...c.tgt);
  ctx.camera.position.set(...c.pos);
  ctx.camera.lookAt(ctx.target);
  ctx.fitShadow(ctx.lights, ctx.target);

  // Smooth lighting arc: Golden Hour (0-7.5s) -> Violet Dusk (7.5-11.5s) -> Midnight (11.5-15s)
  if (t < 7.5) {
    H.mixMood('golden', 'golden', 0);
    life.setNight(0);
  } else if (t < 11.5) {
    const k = sm(7.5, 11.5, t);
    H.mixMood('golden', 'dusk', k);
    life.setNight(k * 0.5);
  } else {
    const k = sm(11.5, 15.0, t);
    H.mixMood('dusk', 'night', k);
    life.setNight(0.5 + k * 0.5);
  }

  // Sequential fairground lamp ignition between 8.0s and 11.0s
  if (H.lampLights && H.lampLights.length) {
    H.lampLights.forEach((L, i) => {
      const lit = sm(7.8 + i * 0.22, 8.6 + i * 0.22, t);
      L.intensity *= lit;
    });
  }

  life.update(dt, ctx.target);
  if (progressEl) progressEl.style.width = `${(t / DURATION) * 100}%`;
  if (timeEl) timeEl.textContent = `${fmt(t)} / 00:${DURATION}`;
});

H.onRestart(() => { life.reset(H.target); });

// Live transport controls
document.getElementById('btn-replay')?.addEventListener('click', () => {
  window.__papercraft.restart();
  window.__papercraft.resume();
  if (piano.running) { piano.stop(); piano.start(); }
});
const btnAudio = document.getElementById('btn-audio');
btnAudio?.addEventListener('click', () => {
  if (piano.running) {
    piano.stop();
    btnAudio.classList.remove('on');
    btnAudio.textContent = '♪ Sound';
  } else {
    piano.start();
    btnAudio.classList.add('on');
    btnAudio.textContent = '♪ Playing';
  }
});

H.start();

// Deterministic still capture at any film timestamp (?time=T)
if (Q.has('time') && window.__papercraft) {
  const T = Math.max(0, Math.min(DURATION, parseFloat(Q.get('time')) || 0));
  window.__papercraft.restart();
  window.__papercraft.step(T);
  window.__papercraft.resume();
  console.log('REEL_STATS', JSON.stringify({
    time: T,
    pieces: window.__papercraft.pieces,
    continuityOk: continuity.ok,
    buildMs: Math.round(window.__papercraft.buildMs),
  }));
}
