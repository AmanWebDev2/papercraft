/*
PAPER SPEC — "Lantern Cove" (Interactive 3D Pop-Up Coastal Harbour & Lighthouse)
BRIEF      Handcrafted pop-up coastal lighthouse cove & harbour town in three.js; interactive
           walking diorama with click-to-fold, drag-to-look, and smooth Day/Golden/Dusk/Night moods.
SUBJECT    A striped 10-sided stone-and-terracotta lighthouse with glowing lantern crown & rotating
           paper beacon overlooking a turquoise tide-pool cove, flanked by three colour-washed
           boathouses, an open-built walkable wooden pier, wind-sculpted coastal cypresses,
           sea-thrift bushes, sailboats, and a yellow-coated Lighthouse Keeper hero.
STOCK      Rigid matte cardstock (#f6efe3), quiet two-octave fibre, kraft backs.
PALETTE    ground #d8d0bc / wash #c6bfa8 / sand #e9dec4 / cobble #eee5cf / sea #4d9ba6 / deep #2e6d7d
           lead: coral #c95d4a, slate-blue #3f6d8c, copper #4d8a7e, cypress #4b6e58
           accents: ochre-gold #e3a83b, cream #f3ead6, lamp #ffc65c, ink #2e2524
           shadow leak #96643a (day), haze #d4cbb6 (day).
LIGHT      Day: key #ffe0b8 (3.0) at [-0.8, 0.95, 0.55], fill #f0dec8 (0.82), leak #96643a.
           Custom coastal golden, dusk, night moods with practical harbour lamps & glowing panes.
LENS       FOV 26, pitch 47 deg down, dist 66, focusBand 0.3, ramp 0.3, maxBlur 18 px@1080.
GROUND     Flat printed coastal limestone-sand running past every edge; curving cobbled promenade
           with 2+ bends; sweeping cove bay on the left/upper-left with torn sandy shoreline.
TYPES      prismFold (lighthouse, kiosk), boxFold (3 boathouses), platform (walkable wooden pier),
           full cross (cypresses, lamps, buoys), half cross (anchor monument), layeredCard (sea-thrift
           bushes, headland hillocks), facing cards (boats, traps, barrels, bollards, puffins, crabs).
LIFE       Seagulls (flock), drifting sea-thrift petals (fallers), chimney smoke (puffs), cloud
           shadows, bobbing sailboats & buoys (float), harbour puffins (peck), shore crabs (shy).
*/
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, layeredCard, boxFold, prismFold, platform, clusterLayout } from 'papercraft/lib/paperkit-3d.js';
import { createLife } from 'papercraft/lib/paper-life.js';
import { createHarness, MOODS } from './harness.js';

// ---- 1. Coastal Palette & Moods (derived for Lantern Cove) ---------------------------------------------------------
const C = {
  ground: '#d8d0bc', wash: '#c5bea8', washWarm: '#dfd7c2', cobble: '#eee5cf',
  sandRim: '#e9dec4', sea: '#4d9ba6', seaDeep: '#2e6d7d', foam: '#f4ede0',
  coral: '#c95d4a', slate: '#3f6d8c', copper: '#4d8a7e', cypress: '#4b6e58', cypressB: '#5d7c60',
  ochre: '#e3a83b', cream: '#f3ead6', plaster: '#efe4cc', plasterBlue: '#cdd8dc', plasterOchre: '#ebd3a4',
  stone: '#aca598', stoneDark: '#7c766c', wood: '#9e6840', woodDark: '#6b452a',
  thrift: '#d97676', lamp: '#ffc65c', ink: '#2e2524',
};

const COASTAL_MOODS = {
  ...MOODS,
  golden: {
    ...MOODS.golden,
    key: '#ffca8e', fill: '#b8bdd6', leak: '#8a5236',
    post: { ...MOODS.golden.post, haze: '#e2c598' },
  },
  dusk: {
    ...MOODS.dusk,
    key: '#ffb48c', fill: '#6c66a6', leak: '#624886', glow: 1.15, lamp: 6.2,
    post: { ...MOODS.dusk.post, haze: '#b894a6', shadowTint: '#20224e' },
  },
  night: {
    ...MOODS.night,
    key: '#c6d6ff', fill: '#708cc8', leak: '#22357a', glow: 1.45, lamp: 5.2,
    post: { ...MOODS.night.post, haze: '#102048', shadowTint: '#121d46' },
  },
};

// Leading line: cobbled harbour promenade curving twice through frame (bottom-right -> pier -> upper-right)
const quayX = (z) => 7.5 + z * 0.42 + Math.sin(z * 0.14 + 0.8) * 2.6 + Math.sin(z * 0.24 - 0.5) * 1.9;

// Cove shoreline on the left/upper-left: water is everywhere x < shoreX(z)
const shoreX = (z) => -9.5 - z * 0.38 + Math.sin(z * 0.13 + 1.5) * 3.8 + Math.sin(z * 0.25 + 0.3) * 2.2;
const inCove = (x, z, pad = 0) => x < shoreX(z) + pad;
// Lighthouse headland jutting into the upper-left cove (a rocky peninsula surrounded on 3 sides by sea)
const HEADLAND = { x: -15.2, z: -10.2, rx: 7.2, rz: 5.4 };
const onHeadland = (x, z, k = 1) => ((x - HEADLAND.x) / (HEADLAND.rx * k)) ** 2 + ((z - HEADLAND.z) / (HEADLAND.rz * k)) ** 2 < 1;
const inWater = (x, z, pad = 0) => inCove(x, z, pad) && !onHeadland(x, z, 1.0 - pad * 0.04);

const HERO_AT = [quayX(-1.2) + 0.3, -1.2];

const H = createHarness({
  ground: C.ground,
  stock: '#f6efe3',
  view: { pitch: 47, dist: 66, target: [1.5, 1.5, -5.5] },
  focus: [0, 1.5, -5.5],
  bounds: { x0: -64, x1: 64, z0: -62, z1: 38 },
  light: { key: '#ffe0b8', fill: '#f0dec8', leak: '#96643a' },
  lens: { aoTint: '#52341c', haze: '#d4cbb6', greenDesat: 0.18 },
  moods: COASTAL_MOODS,
  play: true,
  walkArea: { x0: -14, x1: 22, z0: -22, z1: 9 },
  camBox: { x0: -2, x1: 5, z0: -8, z1: -3 },
  subject: HERO_AT,
});
const { walk, flags } = H;
let RES = 1;
const popup = (pts, paint, o = {}) => H.popup(pts, paint, { res: RES, ...o });

// ---- 2. Printed Coastal Ground (limestone washes, sweeping cove sea, cobbled promenade) ----------------------------
H.printGround(({ g, ppu, X, Z, rnd, washes, torn, band, ribbon, drifts, water }) => {
  washes([C.wash, C.washWarm, C.wash, C.washWarm, '#cfc8b4']);

  // Sweeping cove polygon covering the entire left side past bounds, minus the rocky lighthouse headland
  const covePts = (off) => {
    const pts = [[H.bounds.x0 - 4, H.bounds.z0 - 4]];
    for (let z = H.bounds.z0 - 2; z <= H.bounds.z1 + 2; z += 1.4) pts.push([shoreX(z) + off, z]);
    pts.push([H.bounds.x0 - 4, H.bounds.z1 + 4]);
    return pts;
  };
  const deepPts = () => {
    const pts = [[H.bounds.x0 - 4, H.bounds.z0 - 4]];
    for (let z = H.bounds.z0 - 2; z <= H.bounds.z1 + 2; z += 1.8) pts.push([shoreX(z) - 4.2 + Math.sin(z * 0.2) * 0.8, z]);
    pts.push([H.bounds.x0 - 4, H.bounds.z1 + 4]);
    return pts;
  };
  const foamLine = [];
  for (let z = H.bounds.z0; z <= H.bounds.z1; z += 1.2) foamLine.push([shoreX(z) - 0.55 + Math.sin(z * 0.7) * 0.18, z]);
  water(covePts(0), {
    rimPts: covePts(1.45),
    deepPts: deepPts(),
    colors: [C.sea, C.seaDeep],
    rim: C.sandRim,
    foam: foamLine,
    foamColor: C.foam,
    marks: 'ripples',
    flow: [0.85, 0.35],
  });

  // Rocky lighthouse headland printed over the cove as a torn sandstone island/peninsula
  const headPoly = (k) => Array.from({ length: 36 }, (_, i) => {
    const a = (i / 36) * Math.PI * 2;
    const w = 1 + 0.08 * Math.sin(a * 3 + 0.7) + 0.05 * Math.sin(a * 5 - 1.1);
    return [HEADLAND.x + Math.cos(a) * HEADLAND.rx * k * w, HEADLAND.z + Math.sin(a) * HEADLAND.rz * k * w];
  });
  torn(headPoly(1.12), C.sandRim);
  torn(headPoly(0.98), C.ground, 'rgba(246,239,227,0.55)');
  torn(headPoly(0.72), P2.rgba(C.stone, 0.45), 'rgba(0,0,0,0)');

  // Cobbled harbour promenade (leading line): torn pale flagstone with mortar speckles & curb fringe
  torn(band(quayX, (z) => 1.55 + Math.sin(z * 0.45) * 0.14), C.cobble);
  ribbon(quayX, 0.85, P2.rgba('#f7f0de', 0.5), undefined, undefined, 0.2);
  for (const sd of [-1, 1]) {
    ribbon((z) => quayX(z) + sd * (1.72 + Math.sin(z * 0.45) * 0.14), 0.34, P2.rgba(P2.shade(C.stone, -0.18), 0.32), undefined, undefined, 0.15);
  }
  for (let k = 0, n = Math.round(24 * (H.bounds.z1 - H.bounds.z0)); k < n; k++) {
    const z = H.bounds.z0 + rnd() * (H.bounds.z1 - H.bounds.z0);
    const x = quayX(z) + (rnd() - 0.5) * 2.7;
    const rw = (0.14 + rnd() * 0.12) * ppu, rh = (0.09 + rnd() * 0.07) * ppu;
    g.fillStyle = rnd() < 0.55 ? P2.rgba(P2.shade(C.cobble, -0.22), 0.5) : P2.rgba('#fbf5e6', 0.65);
    g.beginPath();
    g.ellipse(X(x), Z(z), rw, rh, (rnd() - 0.5) * 0.4, 0, Math.PI * 2);
    g.fill();
  }

  // Coastal sea-grass ticks, pebbles & tiny sea-thrift dots gathered in drifts on dry land
  drifts((x, y) => {
    const wx = H.bounds.x0 + x / ppu, wz = H.bounds.z0 + y / ppu;
    if (inWater(wx, wz, 1.2)) return;
    const t = rnd();
    if (t < 0.65) {
      g.strokeStyle = P2.rgba(rnd() < 0.5 ? '#6d8264' : '#8d9672', 0.72);
      g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 3.5, y - 4 - rnd() * 5); g.stroke();
    } else if (t < 0.85) {
      g.fillStyle = P2.rgba(C.stone, 0.55);
      g.beginPath(); g.ellipse(x, y, 2.2 + rnd() * 2, 1.5 + rnd() * 1.2, rnd() * 3, 0, Math.PI * 2); g.fill();
    } else {
      g.fillStyle = rnd() < 0.5 ? C.cream : C.thrift;
      for (let q = 0; q < 5; q++) {
        const a = (q / 5) * Math.PI * 2;
        g.beginPath(); g.arc(x + Math.cos(a) * 2.1, y + Math.sin(a) * 2.1, 1.5, 0, Math.PI * 2); g.fill();
      }
    }
  });
});

// ---- 3. Bespoke Silhouettes & Layered Paper Prints -----------------------------------------------------------------
let rnd = P2.rng(404);
const D = P2.draw2;
const between = (a, b) => a + rnd() * (b - a);
const mound = (w, h, lobes = 7, depth = 0.18) => P2.shape.mound(rnd, { w, h, lobes, depth });
const peak = (w, h, lean = 0.18) => {
  const p = [[w / 2, 0]];
  for (let i = 1; i < 26; i++) {
    const t = i / 26, x = w / 2 - t * w, k = Math.min(1, Math.abs(x / (w / 2) - lean));
    p.push([x, h * (1 - Math.pow(k, 1.65)) * (0.95 + 0.05 * Math.sin(t * 10))]);
  }
  p.push([-w / 2, 0]);
  return p;
};

// Layered wood planks painter (for pier, barrels, traps, bench, signpost)
const paintPlanks = (base, { planks = 4, vertical = false } = {}) => (P) => {
  const { box, g, r } = P;
  P.gradient(P2.shade(base, 0.1), P2.shade(base, -0.14), 0.45);
  P.felt(0.7);
  const step = (vertical ? box.w : box.h) / Math.max(1, planks);
  for (let i = 0; i < planks; i++) {
    const shadeK = (r() - 0.5) * 0.16;
    const col = P2.shade(base, shadeK);
    P.layer((gg) => {
      gg.fillStyle = col;
      if (vertical) gg.fillRect(box.x0 + i * step + 0.02, box.y0, step - 0.04, box.h);
      else gg.fillRect(box.x0, box.y0 + i * step + 0.02, box.w, step - 0.04);
    }, col, { lip: 0.65, shadow: 0.25 });
  }
  P.marks('hatch', { color: P2.shade(base, -0.35), alpha: 0.32, size: 0.06, angle: vertical ? Math.PI / 2 : 0.06 });
  P.draw(() => {
    g.fillStyle = P2.rgba(C.ink, 0.55);
    for (let i = 0; i < planks; i++) {
      const p = (i + 0.5) * step;
      if (vertical) {
        g.beginPath(); g.arc(box.x0 + p, box.y0 + box.h * 0.12, 0.035, 0, 7); g.fill();
        g.beginPath(); g.arc(box.x0 + p, box.y0 + box.h * 0.88, 0.035, 0, 7); g.fill();
      } else {
        g.beginPath(); g.arc(box.x0 + box.w * 0.12, box.y0 + p, 0.035, 0, 7); g.fill();
        g.beginPath(); g.arc(box.x0 + box.w * 0.88, box.y0 + p, 0.035, 0, 7); g.fill();
      }
    }
  });
  P.innerShade(P2.shade(base, -0.5), { alpha: 0.28, blurPx: 6 });
};

// Wind-sculpted coastal cypress silhouette & layered collage print
const cypressOutline = (w, h) => {
  const lean = between(-0.12, 0.18);
  return P2.roughen(P2.fromDrawing((gg) => {
    D.rect(gg, -w * 0.11, 0, w * 0.22, h * 0.36, 0.08);
    // 3 chunky windswept foliage clouds
    D.ell(gg, -w * 0.14 + lean * w, h * 0.48, w * 0.36, h * 0.21);
    D.ell(gg, w * 0.18 + lean * w, h * 0.58, w * 0.34, h * 0.2);
    D.ell(gg, lean * w * 1.4, h * 0.78, w * 0.35, h * 0.22);
  }, { w: w * 1.5, h: h * 1.18, name: 'cypress' }), rnd);
};

const paintCypress = (base, accent) => (P) => {
  const { box, g, r } = P;
  P.gradient(P2.shade(base, 0.14), P2.shade(base, -0.18), 0.5);
  P.felt(0.75);
  // Fat branching coastal trunk
  P.layer((gg) => {
    gg.fillStyle = C.woodDark;
    P2.fillLimb(gg, 0, box.y0, 0.04 * box.w, box.y0 + box.h * 0.28, 0.06 * box.w, box.y0 + box.h * 0.64, box.w * 0.15, box.w * 0.045);
    P2.fillLimb(gg, 0.02 * box.w, box.y0 + box.h * 0.34, -0.14 * box.w, box.y0 + box.h * 0.44, -0.26 * box.w, box.y0 + box.h * 0.5, box.w * 0.07, box.w * 0.025);
    P2.fillLimb(gg, 0.04 * box.w, box.y0 + box.h * 0.42, 0.18 * box.w, box.y0 + box.h * 0.5, 0.28 * box.w, box.y0 + box.h * 0.56, box.w * 0.07, box.w * 0.025);
  }, C.woodDark, { lip: 0.6, shadow: 0.3 });
  // Big fat contrasting foliage leaves + coastal cones/blossoms
  const leafCols = [P2.shade(base, 0.24), P2.shade(base, -0.24), accent];
  for (let pass = 0; pass < 3; pass++) {
    const col = leafCols[pass];
    P.layer((gg) => {
      gg.fillStyle = col;
      const count = pass === 2 ? 7 : 9;
      for (let i = 0; i < count; i++) {
        const y = box.y0 + box.h * (0.36 + r() * 0.56);
        const span = P2.spanAt(P.pts, y);
        if (!span) continue;
        const x = span[0] + (span[1] - span[0]) * (0.14 + r() * 0.72);
        const L = box.w * (0.14 + r() * 0.08);
        P2.fillLeaf(gg, x, y, L, (r() - 0.5) * 2.4, 0.36);
      }
    }, col, { lip: 0.7, shadow: 0.28 });
  }
  // Pale coastal blossoms/cones (never red-on-green autumn look!)
  P.draw(() => {
    g.fillStyle = C.cream;
    for (let i = 0; i < 8; i++) {
      const y = box.y0 + box.h * (0.4 + r() * 0.48);
      const span = P2.spanAt(P.pts, y);
      if (!span) continue;
      const x = span[0] + (span[1] - span[0]) * (0.2 + r() * 0.6);
      g.beginPath(); g.arc(x, y, box.w * 0.028, 0, 7); g.fill();
    }
  });
  P.innerShade(P2.shade(base, -0.55), { alpha: 0.35, blurPx: 10 });
};

// Coastal sea-thrift bush painter (layered scalloped mound with cream & coral blooms)
const paintCoastalBush = (base, { blossoms = true, sprigs = true } = {}) => (P) => {
  const { box, g, r } = P;
  P.gradient(P2.shade(base, 0.14), P2.shade(base, -0.16), 0.45);
  P.felt(0.75);
  if (sprigs) {
    const dark = P2.shade(base, -0.28);
    P.layer((gg) => {
      gg.fillStyle = dark;
      for (let i = 0; i < 11; i++) {
        const x = box.x0 + box.w * (0.14 + (i / 10) * 0.72) + (r() - 0.5) * 0.2;
        const y = box.y0 + box.h * (0.24 + r() * 0.52);
        P2.fillLeaf(gg, x, y, box.w * 0.13, (r() - 0.5) * 1.4, 0.36);
      }
    }, dark, { lip: 0.65, shadow: 0.25 });
  }
  if (blossoms) {
    const col = r() < 0.55 ? C.cream : C.thrift;
    P.layer((gg) => {
      gg.fillStyle = col;
      for (let i = 0; i < 7; i++) {
        const cx = box.x0 + box.w * (0.18 + r() * 0.64);
        const cy = box.y0 + box.h * (0.35 + r() * 0.45);
        const rad = box.w * 0.042;
        for (let k = 0; k < 5; k++) {
          const a = (k / 5) * Math.PI * 2;
          gg.beginPath(); gg.arc(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad, rad * 0.72, 0, 7); gg.fill();
        }
      }
    }, col, { lip: 0.6, shadow: 0.22 });
    P.draw(() => {
      g.fillStyle = C.ochre;
      for (let i = 0; i < 6; i++) {
        g.beginPath(); g.arc(box.x0 + box.w * (0.2 + r() * 0.6), box.y0 + box.h * (0.35 + r() * 0.4), box.w * 0.018, 0, 7); g.fill();
      }
    });
  }
  P.innerShade(P2.shade(base, -0.5), { alpha: 0.32, blurPx: 8 });
};

// Coastal rock / limestone crag painter (faceted two-tone stone + lichen cap)
const paintCrag = (base) => (P) => {
  const { box, r } = P;
  P.gradient(P2.shade(base, 0.15), P2.shade(base, -0.14), 0.48);
  P.felt(0.7);
  P.layer((gg) => {
    gg.fillStyle = P2.shade(base, -0.24);
    gg.beginPath();
    gg.moveTo(box.x0 + box.w * 0.52, box.y1);
    gg.lineTo(box.x1 + 0.1, box.y0 - 0.1);
    gg.lineTo(box.x0 + box.w * 0.4, box.y0 - 0.1);
    gg.closePath();
    gg.fill();
  }, P2.shade(base, -0.24), { lip: 0.7, shadow: 0.26 });
  P.layer((gg) => {
    gg.fillStyle = P2.shade(base, 0.18);
    gg.beginPath();
    gg.ellipse(box.x0 + box.w * 0.32, box.y0 + box.h * 0.56, box.w * 0.18, box.h * 0.16, -0.3, 0, 7);
    gg.fill();
  }, P2.shade(base, 0.18), { lip: 0.6, shadow: 0.2 });
  P.marks('dot', { color: P2.shade(base, -0.45), alpha: 0.4, size: 0.035, density: 0.5 });
  if (r() < 0.6) {
    P.layer((gg) => {
      gg.fillStyle = '#8b996c';
      gg.beginPath(); gg.ellipse(box.x0 + box.w * 0.45, box.y1 - box.h * 0.1, box.w * 0.24, box.h * 0.1, 0, 0, 7); gg.fill();
    }, '#8b996c', { lip: 0.5, shadow: 0.2 });
  }
  P.innerShade(P2.shade(base, -0.55), { alpha: 0.34, blurPx: 8 });
};

// Headland hillock sail painter
const paintHeadlandSail = (base) => (P) => {
  const { box } = P;
  P.gradient(P2.shade(base, 0.1), P2.shade(base, -0.14), 0.5);
  P.felt(0.75);
  P.layer((gg) => {
    gg.fillStyle = P2.shade(base, 0.2);
    gg.fillRect(box.x0 - 0.2, box.y1 - box.h * 0.22, box.w + 0.4, box.h * 0.25);
  }, P2.shade(base, 0.2), { lip: 0.7, shadow: 0.22 });
  P.marks('tick', { color: P2.shade(base, -0.35), alpha: 0.35, size: 0.045, angle: 0.2 });
  P.innerShade(P2.shade(base, -0.5), { alpha: 0.3, blurPx: 9 });
};

// Boathouse painters (boxFold: plaster/clapboard wall, lit windows, plank door, scalloped shingle roof)
const paintBoathouseFront = (wallCol, trimCol, doorCol, { windows = 2 } = {}) => (P) => {
  const { box, g } = P;
  P.gradient(P2.shade(wallCol, 0.08), P2.shade(wallCol, -0.1), 0.45);
  P.felt(0.75);
  // Stone plinth band at base
  P.layer((gg) => {
    gg.fillStyle = C.stone;
    gg.fillRect(box.x0 - 0.1, box.y0, box.w + 0.2, box.h * 0.18);
  }, C.stone, { lip: 0.7, shadow: 0.25 });
  // Timber clapboard seams
  P.marks('hatch', { color: P2.shade(wallCol, -0.25), alpha: 0.28, size: 0.08, angle: 0 });
  // Arched plank door
  const dw = box.w * 0.22, dh = box.h * 0.48, dx = box.x0 + box.w * 0.24;
  P.layer((gg) => {
    gg.fillStyle = doorCol;
    D.rect(gg, dx - dw / 2, box.y0, dw, dh, dw * 0.35);
  }, doorCol, { lip: 0.75, shadow: 0.3 });
  P.draw(() => {
    g.strokeStyle = P2.shade(doorCol, -0.4); g.lineWidth = 0.03;
    g.beginPath(); g.moveTo(dx, box.y0); g.lineTo(dx, box.y0 + dh * 0.92); g.stroke();
    g.fillStyle = C.ochre; g.beginPath(); g.arc(dx + dw * 0.22, box.y0 + dh * 0.46, 0.045, 0, 7); g.fill();
  });
  // Glowing 4-pane windows with shutters
  const wxs = windows === 1 ? [box.x0 + box.w * 0.68] : [box.x0 + box.w * 0.56, box.x0 + box.w * 0.8];
  const wy = box.y0 + box.h * 0.48, ww = box.w * 0.15, wh = box.h * 0.26;
  for (const wx of wxs) {
    P.layer((gg) => {
      gg.fillStyle = trimCol;
      D.rect(gg, wx - ww * 0.75, wy - wh * 0.12, ww * 1.5, wh * 1.24, 0.05);
    }, trimCol, { lip: 0.6, shadow: 0.26 });
    P.glow((gg) => {
      gg.fillStyle = C.lamp;
      gg.fillRect(wx - ww * 0.45, wy, ww * 0.9, wh);
    });
    P.draw(() => {
      g.fillStyle = P2.shade(C.lamp, 0.3);
      g.fillRect(wx - ww * 0.32, wy + wh * 0.15, ww * 0.64, wh * 0.7);
      g.strokeStyle = C.ink; g.lineWidth = 0.045;
      g.strokeRect(wx - ww * 0.46, wy, ww * 0.92, wh);
      g.beginPath();
      g.moveTo(wx, wy); g.lineTo(wx, wy + wh);
      g.moveTo(wx - ww * 0.46, wy + wh * 0.5); g.lineTo(wx + ww * 0.46, wy + wh * 0.5);
      g.stroke();
    });
  }
  P.innerShade(P2.shade(wallCol, -0.45), { alpha: 0.28, blurPx: 8 });
};

const paintBoathouseGable = (wallCol, trimCol) => (P) => {
  const { box, g } = P;
  P.gradient(P2.shade(wallCol, 0.06), P2.shade(wallCol, -0.14), 0.5);
  P.felt(0.75);
  P.layer((gg) => {
    gg.fillStyle = C.stone;
    gg.fillRect(box.x0 - 0.1, box.y0, box.w + 0.2, box.h * 0.12);
  }, C.stone, { lip: 0.65, shadow: 0.24 });
  // Glowing round nautical porthole in the gable peak
  const cx = box.x0 + box.w * 0.5, cy = box.y0 + box.h * 0.62, pr = Math.min(box.w, box.h) * 0.11;
  P.layer((gg) => { gg.fillStyle = trimCol; gg.beginPath(); gg.arc(cx, cy, pr * 1.32, 0, 7); gg.fill(); }, trimCol, { lip: 0.6, shadow: 0.25 });
  P.glow((gg) => { gg.fillStyle = C.lamp; gg.beginPath(); gg.arc(cx, cy, pr, 0, 7); gg.fill(); });
  P.draw(() => {
    g.strokeStyle = C.ink; g.lineWidth = 0.04;
    g.beginPath(); g.arc(cx, cy, pr, 0, 7); g.stroke();
    g.beginPath(); g.moveTo(cx - pr, cy); g.lineTo(cx + pr, cy); g.moveTo(cx, cy - pr); g.lineTo(cx, cy + pr); g.stroke();
  });
  P.innerShade(P2.shade(wallCol, -0.5), { alpha: 0.3, blurPx: 8 });
};

const paintShingleRoof = (roofCol) => (P) => {
  P.gradient(P2.shade(roofCol, 0.1), P2.shade(roofCol, -0.12), 0.5);
  P.felt(0.7);
  P2.scallopTiles(P, P.box, { color: roofCol, rows: 6 });
  P.innerShade(P2.shade(roofCol, -0.5), { alpha: 0.28, blurPx: 8 });
};

// Build a complete boathouse with a riding chimney on its ridge
function makeBoathouse({ w, d, wallH, roofH, wall, roof, trim, door, windows = 2, seed, x, z }) {
  const house = boxFold({
    w, d, wallH, roofH,
    paper: H.paper, seed,
    paints: {
      front: paintBoathouseFront(wall, trim, door, { windows }),
      gable: paintBoathouseGable(wall, trim),
      roof: paintShingleRoof(roof),
    },
    print: H.cardOpts(x, z),
  });
  // Riding stone chimney on the ridge
  const chPts = P2.shape.rect(0.68, 1.35);
  const chimney = makeCard(chPts, {
    paper: H.paper, seed: seed + 17, thickness: 0.1, edgeWidth: 0.04, pxPerUnit: 48,
    paint: (P) => {
      P.gradient(P2.shade(C.stone, 0.08), P2.shade(C.stone, -0.16), 0.5);
      P.felt(0.7);
      P.marks('brick', { color: P2.shade(C.stone, -0.4), alpha: 0.55, size: 0.18 });
      P.layer((gg) => { gg.fillStyle = C.coral; gg.fillRect(P.box.x0 - 0.05, P.box.y1 - 0.22, P.box.w + 0.1, 0.22); }, C.coral, { lip: 0.7, shadow: 0.25 });
    },
  });
  chimney.position.set(w * 0.24, -0.1, 0);
  house.userData.ridge.add(chimney);
  house.userData.chimneyTop = { object: house.userData.ridge, offset: [w * 0.24, 1.35, 0] };
  return house;
}

// Striped Octagonal Lighthouse (prismFold + glowing lantern crown + rotating paper beacon!)
function makeLighthouse(x, z) {
  const towerR = 1.65, towerH = 7.4;
  const paintWall = (P) => {
    const { box, g } = P;
    P.gradient(C.cream, P2.shade(C.cream, -0.1), 0.45);
    P.felt(0.75);
    // Bold coral-red horizontal lighthouse bands
    for (const [y0, y1] of [[0.18, 0.38], [0.58, 0.78]]) {
      P.layer((gg) => {
        gg.fillStyle = C.coral;
        gg.fillRect(box.x0 - 0.1, box.y0 + box.h * y0, box.w + 0.2, box.h * (y1 - y0));
      }, C.coral, { lip: 0.65, shadow: 0.25 });
    }
    // Stone base plinth
    P.layer((gg) => {
      gg.fillStyle = C.stone;
      gg.fillRect(box.x0 - 0.1, box.y0, box.w + 0.2, box.h * 0.16);
    }, C.stone, { lip: 0.6, shadow: 0.25 });
    // Small glowing slit window
    const wx = box.x0 + box.w * 0.5, wy = box.y0 + box.h * 0.46;
    P.glow((gg) => { gg.fillStyle = C.lamp; gg.fillRect(wx - 0.14, wy, 0.28, 0.48); });
    P.draw(() => {
      g.strokeStyle = C.ink; g.lineWidth = 0.035;
      g.strokeRect(wx - 0.15, wy, 0.3, 0.5);
    });
    P.innerShade(P2.shade(C.stoneDark, -0.3), { alpha: 0.25, blurPx: 6 });
  };
  const paintLid = (P) => {
    P.gradient(C.copper, P2.shade(C.copper, -0.2), 0.5);
    P.felt(0.7);
    P.marks('dot', { color: P2.shade(C.copper, 0.35), alpha: 0.45, size: 0.04 });
  };
  const tower = prismFold(P2.shape.ngon(10, towerR), {
    h: towerH, roof: 'flat', center: true,
    paper: H.paper, seed: 501,
    paints: { wall: paintWall, roof: paintLid },
    print: H.cardOpts(x, z),
  });
  const h = popup(null, null, { node: tower, height: towerH + 3.2, x, z, solid: towerR + 0.6 });
  H.glowing(h.group);

  // Riding Lantern Crown on the tower's flat lid (slotted cross with glowing panes + copper dome cap)
  const crownPts = P2.fromDrawing((gg) => {
    D.rect(gg, -1.05, 0, 2.1, 0.32, 0.06);      // gallery balcony
    D.rect(gg, -0.78, 0.28, 1.56, 1.25, 0.08);  // lantern glass room
    D.ell(gg, 0, 1.5, 0.92, 0.62);              // copper cupola dome
    D.rect(gg, -0.1, 2.0, 0.2, 0.55, 0.08);     // finial spire
  }, { w: 2.3, h: 2.65, name: 'lighthouse-crown' });
  const crownPaint = (P) => {
    const { box, g } = P;
    P.gradient(C.copper, P2.shade(C.copper, -0.18), 0.45);
    P.felt(0.7);
    P.layer((gg) => { gg.fillStyle = C.ink; gg.fillRect(box.x0, box.y0, box.w, box.h * 0.14); }, C.ink, { lip: 0.5, shadow: 0.2 });
    // Glowing beacon glass panes
    P.glow((gg) => {
      gg.fillStyle = C.lamp;
      gg.fillRect(box.x0 + box.w * 0.22, box.y0 + box.h * 0.16, box.w * 0.56, box.h * 0.42);
    });
    P.draw(() => {
      g.fillStyle = '#fff3c4';
      g.fillRect(box.x0 + box.w * 0.34, box.y0 + box.h * 0.22, box.w * 0.32, box.h * 0.3);
      g.strokeStyle = C.ink; g.lineWidth = 0.05;
      for (const f of [0.22, 0.4, 0.6, 0.78]) {
        g.beginPath(); g.moveTo(box.x0 + box.w * f, box.y0 + box.h * 0.15); g.lineTo(box.x0 + box.w * f, box.y0 + box.h * 0.58); g.stroke();
      }
      g.beginPath(); g.moveTo(box.x0 + box.w * 0.2, box.y0 + box.h * 0.36); g.lineTo(box.x0 + box.w * 0.8, box.y0 + box.h * 0.36); g.stroke();
    });
  };
  const crown = popup(crownPts, crownPaint, { parent: tower.userData.top, x: 0, z: 0, yaw: 0.42, cross: true, order: h.order + 0.45 });
  H.glowing(crown.group);

  // Rotating paper weathervane & beacon pointer above the lantern (driven by H.onStep!)
  const vanePivot = new H.THREE.Group();
  vanePivot.position.set(0, 2.45, 0);
  const vanePts = P2.fromDrawing((gg) => {
    D.rect(gg, -0.7, 0.08, 1.4, 0.14, 0.06);
    D.poly(gg, [[0.55, 0], [0.95, 0.15], [0.55, 0.3]]);
    D.poly(gg, [[-0.85, 0.02], [-0.55, 0.15], [-0.85, 0.28]]);
  }, { w: 2.0, h: 0.4, name: 'vane' });
  const vane = makeCard(vanePts, {
    paper: H.paper, seed: 509, thickness: 0.05, edgeWidth: 0.03, pxPerUnit: 56, back: 'mirror', folds: [],
    paint: (P) => { P.gradient(C.ochre, P2.shade(C.ochre, -0.18), 0.5); P.felt(0.6); },
  });
  vanePivot.add(vane);
  crown.pivot.add(vanePivot);
  H.onStep((t) => { vanePivot.rotation.y = t * 0.55; });

  H.lamp(x, towerH + 1.4, z, 1.4, 18);
  return h;
}

// Harbourmaster's Hexagonal Kiosk (prismFold with pyramid striped roof)
function makeKiosk(x, z, seed = 601) {
  const k = prismFold(P2.shape.ngon(6, 1.45), {
    h: 2.4, roof: 'pyramid', roofH: 1.5, center: true,
    paper: H.paper, seed,
    paints: {
      wall: (P) => {
        const { box, g } = P;
        P.gradient(C.plasterBlue, P2.shade(C.plasterBlue, -0.12), 0.5);
        P.felt(0.7);
        P.layer((gg) => { gg.fillStyle = C.slate; gg.fillRect(box.x0 - 0.1, box.y0, box.w + 0.2, box.h * 0.4); }, C.slate, { lip: 0.65, shadow: 0.24 });
        P.glow((gg) => { gg.fillStyle = C.lamp; gg.fillRect(box.x0 + box.w * 0.22, box.y0 + box.h * 0.48, box.w * 0.56, box.h * 0.34); });
        P.draw(() => { g.strokeStyle = C.ink; g.lineWidth = 0.04; g.strokeRect(box.x0 + box.w * 0.22, box.y0 + box.h * 0.48, box.w * 0.56, box.h * 0.34); });
      },
      roof: (P) => {
        P.gradient(C.coral, P2.shade(C.coral, -0.14), 0.5);
        P.felt(0.7);
        P.marks('stripe', { color: C.cream, alpha: 0.72, size: 0.24 });
      },
    },
    print: H.cardOpts(x, z),
  });
  const h = popup(null, null, { node: k, height: 3.9, x, z, solid: 1.8 });
  H.glowing(h.group);
  H.lamp(x, 2.2, z + 1.2, 0.8, 10);
  return h;
}

// Piece library K: every kind built for Lantern Cove (chunky silhouettes + layered prints)
const K = {
  // Coastal sailboat (hull + striped sail + pennant)
  sailboat: (hullCol = C.coral, stripeCol = C.slate) => [
    P2.fromDrawing((gg) => {
      D.poly(gg, [[-1.1, 0.42], [1.1, 0.42], [0.72, 0], [-0.72, 0]]);
      D.rect(gg, -0.06, 0.38, 0.12, 1.75);
      D.poly(gg, [[0.04, 0.54], [0.04, 2.02], [0.92, 0.64]]);
      D.poly(gg, [[-0.04, 0.62], [-0.04, 1.72], [-0.72, 0.68]]);
    }, { w: 2.3, h: 2.2, name: 'sailboat' }),
    (P) => {
      const { box, g } = P;
      P.gradient(C.cream, P2.shade(C.cream, -0.1), 0.5); P.felt(0.65);
      P.marks('stripe', { color: stripeCol, alpha: 0.68, size: 0.11 });
      P.layer((gg) => {
        gg.fillStyle = hullCol;
        gg.fillRect(box.x0 - 0.1, box.y0 - 0.05, box.w + 0.2, box.h * 0.22);
      }, hullCol, { lip: 0.65, shadow: 0.25 });
      P.draw(() => {
        g.fillStyle = C.cream; g.fillRect(box.x0, box.y0 + box.h * 0.14, box.w, box.h * 0.03);
        g.fillStyle = C.woodDark; g.fillRect(-0.06, box.y0 + box.h * 0.18, 0.12, box.h * 0.78);
      });
      P.innerShade(C.ink, { alpha: 0.25, blurPx: 5 });
    },
  ],

  // Harbour Buoy (bell buoy with ochre/coral bands)
  buoy: () => [
    P2.fromDrawing((gg) => {
      D.ell(gg, 0, 0.36, 0.52, 0.38);
      D.poly(gg, [[-0.36, 0.52], [-0.14, 1.32], [0.14, 1.32], [0.36, 0.52]]);
      D.ell(gg, 0, 1.44, 0.18, 0.18);
    }, { w: 1.2, h: 1.7, name: 'buoy' }),
    (P) => {
      const { box } = P;
      P.gradient(C.ochre, P2.shade(C.ochre, -0.15), 0.5); P.felt(0.7);
      P.layer((gg) => { gg.fillStyle = C.coral; gg.fillRect(box.x0, box.y0, box.w, box.h * 0.36); }, C.coral, { lip: 0.65, shadow: 0.24 });
      P.glow((gg) => { gg.fillStyle = C.lamp; gg.beginPath(); gg.arc(0, box.y0 + box.h * 0.85, 0.15, 0, 7); gg.fill(); });
    },
  ],

  // Cast-iron Harbour Lamp Post (glowing lantern top)
  lampPost: () => [
    P2.fromDrawing((gg) => {
      D.rect(gg, -0.26, 0, 0.52, 0.22, 0.06);
      D.rect(gg, -0.09, 0.18, 0.18, 2.35, 0.04);
      D.rect(gg, -0.28, 2.38, 0.56, 0.62, 0.08);
      D.poly(gg, [[-0.38, 2.94], [0, 3.3], [0.38, 2.94]]);
    }, { w: 0.9, h: 3.4, name: 'harbour-lamp' }),
    (P) => {
      const { box, g } = P;
      P.gradient('#384652', '#263038', 0.5); P.felt(0.6);
      P.glow((gg) => { gg.fillStyle = C.lamp; gg.fillRect(box.x0 + box.w * 0.22, box.y0 + box.h * 0.72, box.w * 0.56, box.h * 0.14); });
      P.draw(() => {
        g.fillStyle = C.copper; g.fillRect(box.x0 + box.w * 0.1, box.y0 + box.h * 0.86, box.w * 0.8, box.h * 0.04);
      });
    },
  ],

  // Wooden Lobster Trap (slatted cage with rope buoy)
  trap: () => [
    P2.fromDrawing((gg) => {
      D.rect(gg, -0.72, 0, 1.44, 0.88, 0.24);
      D.ell(gg, 0.56, 0.92, 0.2, 0.16);
    }, { w: 1.65, h: 1.15, name: 'trap' }),
    (P) => {
      const { box, g } = P;
      P.gradient(C.wood, P2.shade(C.wood, -0.18), 0.5); P.felt(0.7);
      P.layer((gg) => {
        gg.fillStyle = P2.shade(C.wood, 0.16);
        for (let i = 0; i < 4; i++) gg.fillRect(box.x0 + 0.08, box.y0 + 0.1 + i * 0.18, box.w - 0.16, 0.09);
      }, P2.shade(C.wood, 0.16), { lip: 0.6, shadow: 0.24 });
      P.draw(() => {
        g.fillStyle = C.coral; g.beginPath(); g.arc(box.x0 + box.w * 0.82, box.y0 + box.h * 0.82, 0.14, 0, 7); g.fill();
        g.fillStyle = C.cream; g.fillRect(box.x0 + box.w * 0.72, box.y0 + box.h * 0.8, 0.2, 0.05);
      });
    },
  ],

  // Fish Barrel (banded oak cask)
  barrel: () => [
    P2.fromDrawing((gg) => { D.rect(gg, -0.46, 0, 0.92, 1.12, 0.16); }, { w: 1.1, h: 1.2, name: 'barrel' }),
    (P) => {
      const { box } = P;
      paintPlanks(C.wood, { planks: 4, vertical: true })(P);
      P.layer((gg) => {
        gg.fillStyle = '#3c4854';
        gg.fillRect(box.x0 - 0.05, box.y0 + box.h * 0.2, box.w + 0.1, box.h * 0.1);
        gg.fillRect(box.x0 - 0.05, box.y0 + box.h * 0.72, box.w + 0.1, box.h * 0.1);
      }, '#3c4854', { lip: 0.6, shadow: 0.24 });
    },
  ],

  // Iron Bollard with Coiled Mooring Rope
  bollard: () => [
    P2.fromDrawing((gg) => {
      D.rect(gg, -0.34, 0, 0.68, 0.24, 0.06);
      D.rect(gg, -0.22, 0.18, 0.44, 0.84, 0.08);
      D.ell(gg, 0, 1.02, 0.3, 0.14);
    }, { w: 0.8, h: 1.25, name: 'bollard' }),
    (P) => {
      const { box } = P;
      P.gradient('#445260', '#2b343e', 0.5); P.felt(0.65);
      P.layer((gg) => {
        gg.fillStyle = C.ochre;
        for (let i = 0; i < 3; i++) D.rect(gg, box.x0 + 0.06, box.y0 + box.h * (0.26 + i * 0.14), box.w - 0.12, 0.1, 0.04);
      }, C.ochre, { lip: 0.6, shadow: 0.22 });
    },
  ],

  // Weathered Anchor Monument (half-cross)
  anchor: () => [
    P2.fromDrawing((gg) => {
      D.rect(gg, -0.14, 0.15, 0.28, 1.65, 0.08);
      D.rect(gg, -0.62, 1.22, 1.24, 0.2, 0.06);
      D.ell(gg, 0, 1.78, 0.24, 0.22);
      D.ell(gg, 0, 0.42, 0.76, 0.38);
    }, { w: 1.7, h: 2.1, name: 'anchor' }),
    (P) => {
      const { box } = P;
      P.gradient(C.slate, P2.shade(C.slate, -0.25), 0.5); P.felt(0.75);
      P.marks('dot', { color: C.copper, alpha: 0.45, size: 0.045, density: 0.6 });
      P.layer((gg) => { gg.fillStyle = C.wood; gg.fillRect(box.x0 + box.w * 0.15, box.y0 + box.h * 0.58, box.w * 0.7, box.h * 0.1); }, C.wood, { lip: 0.6, shadow: 0.25 });
    },
  ],

  // Harbour Bench
  bench: () => [
    P2.fromDrawing((gg) => {
      D.rect(gg, -1.0, 0, 0.2, 0.9, 0.04);
      D.rect(gg, 0.8, 0, 0.2, 0.9, 0.04);
      D.rect(gg, -1.1, 0.45, 2.2, 0.22, 0.06);
      D.rect(gg, -1.05, 0.78, 2.1, 0.36, 0.08);
    }, { w: 2.3, h: 1.2, name: 'bench' }),
    paintPlanks(C.slate, { planks: 3 }),
  ],

  // Coastal Signpost
  signpost: () => [
    P2.fromDrawing((gg) => {
      D.rect(gg, -0.12, 0, 0.24, 2.5, 0.05);
      D.poly(gg, [[-0.85, 1.85], [0.78, 1.85], [1.05, 2.12], [0.78, 2.4], [-0.85, 2.4]]);
      D.poly(gg, [[-0.95, 1.38], [0.68, 1.38], [0.68, 1.75], [-0.95, 1.75], [-1.15, 1.56]]);
    }, { w: 2.3, h: 2.6, name: 'signpost' }),
    (P) => {
      const { box } = P;
      paintPlanks(C.cream, { planks: 2 })(P);
      P.layer((gg) => { gg.fillStyle = C.woodDark; gg.fillRect(-0.14, box.y0, 0.28, box.h); }, C.woodDark, { lip: 0.6, shadow: 0.25 });
    },
  ],

  // Sea-Grass Tuft
  tuft: () => [
    P2.shape.mound(rnd, { w: 3.0, h: 2.0, lobes: 7, depth: 0.44 }),
    paintCoastalBush('#6d8c6a', { blossoms: false, sprigs: true }),
  ],

  // Coastal Rock
  rock: () => {
    const w = between(3.2, 4.6);
    return [P2.roughen(mound(w, w * 0.54, 4, 0.12), rnd), paintCrag(C.stone)];
  },

  // Sea-Thrift Flower Patch
  thriftPatch: () => [
    P2.roughen(mound(4.6, 1.8, 9, 0.24), rnd),
    paintCoastalBush('#6e8c72', { blossoms: true, sprigs: false }),
  ],

  // Harbour Puffin (drawnPiece creature: plump coastal bird with coral beak!)
  puffin: () => P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink('#303842'); D.ell(gg, -0.04, 0.58, 0.34, 0.44); // dark back
    gg.fillStyle = ink(C.cream); D.ell(gg, 0.08, 0.54, 0.24, 0.36);   // cream belly
    gg.fillStyle = ink('#303842'); D.ell(gg, 0.14, 1.0, 0.22, 0.22);  // head
    gg.fillStyle = ink(C.cream, 'print'); D.ell(gg, 0.19, 0.99, 0.14, 0.13);
    gg.fillStyle = ink(C.coral); D.poly(gg, [[0.3, 0.92], [0.58, 0.96], [0.3, 1.08]]); // bright beak
    gg.fillStyle = ink(C.ochre); D.rect(gg, -0.1, 0, 0.12, 0.22, 0.04); D.rect(gg, 0.1, 0, 0.12, 0.22, 0.04);
    gg.fillStyle = ink(C.ink, 'print'); D.ell(gg, 0.22, 1.02, 0.035, 0.035);
  }, { w: 1.2, h: 1.35, name: 'puffin' }),

  // Shore Crab (drawnPiece creature: coral-red shell & chunky claws)
  crab: () => P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(C.coral); D.ell(gg, 0, 0.34, 0.46, 0.28);
    gg.fillStyle = ink(P2.shade(C.coral, 0.16)); D.ell(gg, -0.44, 0.56, 0.16, 0.15); D.ell(gg, 0.44, 0.56, 0.16, 0.15);
    gg.fillStyle = ink(P2.shade(C.coral, -0.18));
    for (const lx of [-0.36, -0.2, 0.2, 0.36]) D.rect(gg, lx - 0.05, 0, 0.1, 0.22, 0.04);
    gg.fillStyle = ink(C.cream, 'print'); D.ell(gg, -0.14, 0.48, 0.05, 0.06); D.ell(gg, 0.14, 0.48, 0.05, 0.06);
    gg.fillStyle = ink(C.ink, 'print'); D.ell(gg, -0.14, 0.49, 0.025, 0.025); D.ell(gg, 0.14, 0.49, 0.025, 0.025);
  }, { w: 1.3, h: 0.85, name: 'crab' }),
};

// Cached variants for dense flora (fast build time < 4s while keeping 5 visibly distinct variants!)
const CYPRESS_POOL = Array.from({ length: 5 }, (_, i) => {
  const h = 6.8 + i * 0.65, w = h * (0.72 + (i % 2) * 0.08);
  const pts = cypressOutline(w, h);
  const col = i % 2 === 0 ? C.cypress : C.cypressB;
  const accent = i % 3 === 0 ? C.copper : P2.shade(col, 0.18);
  return { pts, materials: H.printed(pts, paintCypress(col, accent), { cross: true }) };
});

function placeCypress(x, z, { scale = 1, sway = 0.75 } = {}) {
  const v = CYPRESS_POOL[Math.floor(rnd() * CYPRESS_POOL.length)];
  return popup(v.pts, null, { x, z, cross: true, materials: v.materials, scale, sway });
}

// Two-tier layered sea-thrift coastal bush
function coastalBushStack(x, z, { yaw = 0, scale = 1, sway = 0.55 } = {}) {
  const w = between(5.0, 6.8);
  const col = rnd() < 0.55 ? C.copper : C.cypressB;
  const inner = P2.mix(col, C.cream, 0.42);
  const node = layeredCard([
    { pts: P2.roughen(mound(w, w * 0.42, 6, 0.2), rnd), paint: paintCoastalBush(P2.shade(col, -0.08), { blossoms: false, sprigs: true }) },
    { pts: P2.roughen(mound(w * 0.74, w * 0.3, 5, 0.15), rnd), paint: paintCoastalBush(inner, { blossoms: true, sprigs: true }), z: 0.38 },
  ], H.cardOpts(x, z, scale, null, RES));
  return popup(null, null, { node, height: w * 0.42, x, z, yaw, scale, sway });
}

// Nested headland hillock (3-4 curved sails stepped lighter toward the camera)
function headlandHillock(x, z, { w = 4.6, h = 4.8, n = 4, col = '#8c9c84', yaw = 0 } = {}) {
  const layers = Array.from({ length: n }, (_, k) => ({
    pts: P2.roughen(peak(w * (1 - k * 0.1), h * (1 - k * 0.17), 0.18 + (k % 2 ? 0.08 : -0.05)), rnd),
    paint: paintHeadlandSail(P2.shade(col, -0.18 + k * 0.11)),
    z: k * 0.48,
  }));
  const node = layeredCard(
    layers.map((L, k) => ({ ...L, pts: L.pts.map(([px, py]) => [px + (k - 1) * w * 0.1, py]) })),
    H.cardOpts(x, z, 1, null, RES)
  );
  return popup(null, null, { node, height: h, x, z, yaw, solid: w * 0.42 });
}

// Coastal rock outcrop (3-4 slanted faceted crag cards)
function seaCragOutcrop(x, z, { n = 4, scale = 1 } = {}) {
  for (let k = 0; k < n; k++) {
    const h = (2.8 + rnd() * 2.0) * scale * (k === 1 ? 1.22 : 1);
    const w = h * (0.48 + rnd() * 0.12);
    popup(peak(w, h, 0.26 + rnd() * 0.2), paintCrag(P2.shade(C.stone, (rnd() - 0.5) * 0.14)), {
      x: x + (k - (n - 1) / 2) * w * 0.52,
      z: z + (k % 2) * 0.55 - k * 0.15,
      yaw: (rnd() - 0.5) * 0.45,
      solid: w * 0.42,
    });
  }
}

// ---- 4. The Hero: 3D Paper Lighthouse Keeper (T-crossed cards, zero clipping!) -------------------------------------
function keeperDoll() {
  const g = new H.THREE.Group(), body = new H.THREE.Group(); g.add(body);
  const PROFILE = -Math.PI / 2;
  const T = 0.05, GAP = 0.03, SIDE = 0.012;
  const card = ([pts, paint], seed, { x = 0, y = 0, z = 0, ry = 0, parent = body, back = 'mirror', name = '', cut = null } = {}) => {
    const m = makeCard(pts, { paint, paper: H.paper, thickness: T, edgeWidth: 0.04, pxPerUnit: 64, seed, back, folds: [], geomPts: cut });
    m.position.set(x, y, z); m.rotation.y = ry; m.name = name; parent.add(m); return m;
  };
  const ext = ([pts]) => pts.reduce((e, [x, y]) => ({
    x0: Math.min(e.x0, x), x1: Math.max(e.x1, x), y0: Math.min(e.y0, y), y1: Math.max(e.y1, y),
  }), { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity });
  const behind = (piece, z0) => z0 - T / 2 - GAP - ext(piece).x1;
  const band = (pts, lo, hi, k = 1) => [[lo, 1], [hi, -1]].reduce((poly, [v, s]) => {
    const out = [], ok = (p) => s * (p[k] - v) >= 0;
    poly.forEach((a, i) => {
      const b = poly[(i + 1) % poly.length];
      if (ok(a)) out.push(a);
      if (ok(a) !== ok(b)) {
        const t = (v - a[k]) / (b[k] - a[k]);
        out.push(k ? [a[0] + (b[0] - a[0]) * t, v] : [v, a[1] + (b[1] - a[1]) * t]);
      }
    });
    return out;
  }, pts);
  const plain = (c) => (P) => { P.gradient(P2.shade(c, 0.08), P2.shade(c, -0.1), 0.5); P.felt(); P.innerShade(P2.shade(c, -0.5), { alpha: 0.25, blurPx: 8 }); };

  const coat = '#e3a634', coatSide = '#cc9228', navy = '#2f4b66', skin = '#f1d7b6', hair = '#5c3b24', boots = '#3c2b22';
  const Z = { hat: 0.16, face: 0.08, coat: 0, legs: -0.16 };

  // Yellow rain slicker torso + brass buttons + striped collar
  const coatFront = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(coat); D.poly(gg, [[-0.42, 0], [0.42, 0], [0.34, 1.26], [-0.34, 1.26]]);
    gg.fillStyle = ink(navy); D.poly(gg, [[-0.26, 1.26], [0.26, 1.26], [0.12, 1.04], [-0.12, 1.04]]);
    gg.fillStyle = ink(C.cream, 'print'); D.rect(gg, -0.18, 1.12, 0.36, 0.05);
    gg.fillStyle = ink(P2.shade(coat, -0.22), 'print'); D.rect(gg, -0.34, 0.18, 0.22, 0.22, 0.04); D.rect(gg, 0.12, 0.18, 0.22, 0.22, 0.04);
    gg.fillStyle = ink(navy, 'print'); for (const by of [0.92, 0.68, 0.44]) D.ell(gg, 0.03, by, 0.04, 0.04);
  }, { w: 0.9, h: 1.32, name: 'coat' });
  const coatY = 0.78, cx = ext(coatFront), coatTop = coatY + cx.y1;
  card(coatFront, 901, { y: coatY, z: Z.coat, back: plain(P2.shade(coat, -0.06)), name: 'coat' });

  const coatSidePiece = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(coatSide); D.poly(gg, [[-0.26, 0], [0.26, 0], [0.2, 1.24], [-0.2, 1.24]]);
    gg.fillStyle = ink(P2.shade(coat, -0.25), 'print'); D.rect(gg, -0.02, 0.08, 0.04, 1.08);
  }, { w: 0.58, h: 1.3, name: 'coat side' });
  const TORSO = 0.32, coatSideZ = behind(coatSidePiece, Z.coat), coatBack = Z.coat - T / 2 - GAP - TORSO;
  card(coatSidePiece, 902, { y: 0.8, z: coatSideZ, ry: PROFILE, name: 'coat side', cut: band(coatSidePiece[0], coatBack - coatSideZ, 9, 0) });

  // Striding legs in navy trousers & sea boots
  const legFront = (i) => P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(navy); D.rect(gg, -0.1, 0.22, 0.2, 0.76, 0.05);
    gg.fillStyle = ink(boots); D.rect(gg, -0.12, 0, 0.24, 0.26, 0.07);
  }, { w: 0.3, h: 1.0, name: `leg ${i}` });
  const legSide = (i) => P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(P2.shade(navy, -0.08)); D.rect(gg, -0.1, 0.22, 0.2, 0.76, 0.05);
    gg.fillStyle = ink(boots); D.rect(gg, -0.1, 0, 0.3, 0.26, 0.08);
  }, { w: 0.45, h: 1.0, name: `leg ${i} side` });
  const hipX = ext(legFront(0)).x1 + T / 2 + SIDE;
  const legs = [-hipX, hipX].map((x, i) => {
    const hip = new H.THREE.Group(); hip.position.set(x, 0.95, Z.legs); body.add(hip);
    const side = legSide(i);
    card(legFront(i), 910 + i, { y: -0.97, parent: hip, name: `leg ${i}` });
    card(side, 920 + i, { y: -0.97, z: behind(side, 0), ry: PROFILE, parent: hip, name: `leg ${i} side` });
    return hip;
  });

  // Head & rosy coastal face
  const face = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(skin); D.ell(gg, 0, 0.38, 0.36, 0.38);
    gg.fillStyle = ink(hair, 'print'); D.rect(gg, -0.32, 0.52, 0.64, 0.14, 0.06);
    gg.fillStyle = ink(C.ink, 'print'); D.ell(gg, -0.12, 0.35, 0.04, 0.05); D.ell(gg, 0.12, 0.35, 0.04, 0.05);
    gg.fillStyle = ink('#d88a72', 'print'); D.ell(gg, -0.2, 0.26, 0.055, 0.035); D.ell(gg, 0.2, 0.26, 0.055, 0.035);
    gg.fillStyle = ink('#8a3a22', 'print'); D.rect(gg, -0.07, 0.17, 0.14, 0.03, 0.015);
  }, { w: 0.8, h: 0.8, name: 'face' });
  card(face, 904, { y: 1.88, z: Z.face, back: plain(hair), name: 'face' });
  const hatY = 2.42, headY = 1.86;
  const headSide = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(P2.shade(skin, -0.04)); D.ell(gg, 0, 0.38, 0.34, 0.38);
    gg.fillStyle = ink(hair); D.ell(gg, -0.12, 0.44, 0.24, 0.32);
    gg.fillStyle = ink(C.ink, 'print'); D.ell(gg, 0.22, 0.35, 0.03, 0.045);
  }, { w: 0.75, h: 0.8, name: 'head side' });
  const headSideZ = behind(headSide, Z.face);
  card(headSide, 905, {
    y: headY, z: headSideZ, ry: PROFILE, name: 'head side',
    cut: band(headSide[0], coatTop + GAP - headY, hatY - GAP - headY),
  });

  // Navy Sou'wester Mariner Hat with gold band
  const hatPiece = (c) => P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(c); D.poly(gg, [[-0.46, 0], [0.46, 0], [0.34, 0.14], [-0.34, 0.14]]);
    gg.fillStyle = ink(c); D.rect(gg, -0.32, 0.1, 0.64, 0.32, 0.14);
    gg.fillStyle = ink(C.ochre, 'print'); D.rect(gg, -0.32, 0.14, 0.64, 0.06);
  }, { w: 0.96, h: 0.5, name: 'hat' });
  card(hatPiece(navy), 906, { y: hatY, z: Z.hat, name: 'hat' });
  const hatSide = hatPiece(P2.shade(navy, -0.08));
  card(hatSide, 907, { y: hatY, z: behind(hatSide, Z.face), ry: PROFILE, name: 'hat side' });

  // Arms outside the coat + brass harbour lantern in right hand!
  const armArt = (c, name) => P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(c); D.rect(gg, -0.1, 0.14, 0.2, 0.66, 0.09);
    gg.fillStyle = ink(navy); D.rect(gg, -0.1, 0.12, 0.2, 0.09, 0.04);
    gg.fillStyle = ink(skin); D.ell(gg, 0, 0.08, 0.09, 0.08);
  }, { w: 0.3, h: 0.85, name });
  const shoulderX = cx.x1 + ext(armArt(coat, 'arm')).x1 + SIDE;
  const arms = [-shoulderX, shoulderX].map((x, i) => {
    const sh = new H.THREE.Group(); sh.position.set(x, 1.98, Z.coat); body.add(sh);
    const side = armArt(coatSide, `arm ${i} side`);
    card(armArt(coat, `arm ${i}`), 930 + i, { y: -0.8, parent: sh, name: `arm ${i}` });
    card(side, 940 + i, { y: -0.8, z: behind(side, 0), ry: PROFILE, parent: sh, name: `arm ${i} side` });
    return sh;
  });

  // Glowing brass harbour lantern hanging from the right hand
  const lanternPts = P2.fromDrawing((gg) => {
    D.rect(gg, -0.18, 0, 0.36, 0.1, 0.04);
    D.rect(gg, -0.15, 0.08, 0.3, 0.32, 0.05);
    D.poly(gg, [[-0.22, 0.38], [0, 0.54], [0.22, 0.38]]);
  }, { w: 0.5, h: 0.6, name: 'hand-lantern' });
  const lanternPaint = (P) => {
    const { box } = P;
    P.gradient(C.copper, P2.shade(C.copper, -0.25), 0.5); P.felt(0.5);
    P.glow((gg) => { gg.fillStyle = C.lamp; gg.fillRect(box.x0 + box.w * 0.22, box.y0 + box.h * 0.2, box.w * 0.56, box.h * 0.44); });
  };
  const handLantern = makeCard(lanternPts, { paper: H.paper, thickness: T, edgeWidth: 0.03, pxPerUnit: 64, seed: 950, back: 'mirror', folds: [], paint: lanternPaint });
  handLantern.position.set(0, -0.8 - GAP - 0.58, 0);
  handLantern.rotation.y = PROFILE;
  handLantern.name = 'hand lantern';
  arms[1].add(handLantern);
  H.glowing(arms[1]);

  const legLen = 0.97 * 1.25, stepLen = 1.2, R = stepLen / (2 * legLen);
  const leg = (ph, gait) => {
    const u = (ph / Math.PI) % 2, A = gait * R;
    if (u >= 1) return A * (3 - 2 * u);
    const e = u * u * (3 - 2 * u);
    return A * (2 * e - 1);
  };
  g.userData.stride = (walked, gait) => {
    const ph = (walked / stepLen) * Math.PI, l0 = leg(ph, gait), l1 = leg(ph + Math.PI, gait);
    legs[0].rotation.x = -l0; legs[1].rotation.x = -l1;
    arms[0].rotation.x = l0 * 0.72; arms[1].rotation.x = l1 * 0.28;
    body.position.y = Math.abs(Math.sin(ph)) * 0.05 * gait;
  };
  return g;
}

// ---- 5. Helpers: keep-outs, groups, life registry ------------------------------------------------------------------
const quayDist = (x, z) => { let d = 1e9; for (let s = -5; s <= 5; s += 0.3) d = Math.min(d, Math.hypot(x - quayX(z + s), s)); return d; };
const keepOut = [], mark = (x, z, r) => keepOut.push([x, z, r]);
const free = (x, z, m = 0) => !inWater(x, z, 1.3 + m) && quayDist(x, z) > 1.85 + m && keepOut.every(([hx, hz, r]) => Math.hypot(x - hx, z - hz) > r + m);

const LIFE = { chimneys: [], floaters: [], creatures: [] };
const BEHAVIOUR = { puffin: 'peck', crab: 'shy' };
const BACK_TO_FRONT = ['bush', 'rock', 'thriftPatch', 'trap', 'barrel', 'bollard', 'tuft', 'puffin', 'crab'];

function group(x, z, kinds, size = 1, ok = free) {
  const rank = (k) => { const i = BACK_TO_FRONT.indexOf(k); return i < 0 ? BACK_TO_FRONT.length : i; };
  kinds = kinds.slice().sort((a, b) => rank(a) - rank(b));
  clusterLayout(x, z, { n: kinds.length, size: size * 5.0, seed: Math.round(x * 13 + z * 7) & 1023 }).forEach((c, i) => {
    if (!ok(c.x, c.z, 0.2)) return;
    if (kinds[i] === 'bush') { coastalBushStack(c.x, c.z, { yaw: c.yaw, scale: c.scale * size }); return; }
    const [pts, paint] = K[kinds[i]]();
    const h = popup(pts, paint, {
      x: c.x, z: c.z, yaw: c.yaw, scale: c.scale * size,
      sway: ['tuft', 'thriftPatch'].includes(kinds[i]) ? 0.6 : 0,
    });
    if (BEHAVIOUR[kinds[i]]) LIFE.creatures.push([h, BEHAVIOUR[kinds[i]]]);
  });
}

// ---- 6. ?test or Full World ----------------------------------------------------------------------------------------
if (flags.TEST) {
  const doll = keeperDoll();
  H.setHero(popup(null, null, { node: doll, height: 3.1, x: 2, z: -4, sway: 0.2, scale: 1.25 }), { stride: doll.userData.stride });
  placeCypress(-3.2, -8, { scale: 1.0 });
  coastalBushStack(6.4, -6, {});
  popup(...K.trap(), { x: -0.5, z: -2.6, yaw: -0.2 });
  const bh = makeBoathouse({ w: 4.8, d: 3.8, wallH: 3.3, roofH: 2.3, wall: C.plaster, roof: C.coral, trim: C.slate, door: C.copper, seed: 81, x: 9, z: -11 });
  H.glowing(popup(null, null, { node: bh, height: 5.6, x: 9, z: -11, yaw: -0.3 }).group);
} else {
  buildWorld();
}

function buildWorld() {
  // 1. The Lighthouse on the rocky headland across the cove
  makeLighthouse(HEADLAND.x + 0.6, HEADLAND.z - 0.2);
  seaCragOutcrop(HEADLAND.x - 3.6, HEADLAND.z + 1.8, { n: 4, scale: 1.05 });
  coastalBushStack(HEADLAND.x + 3.6, HEADLAND.z + 1.4, { scale: 0.85, yaw: 0.2 });
  popup(...K.puffin(), { x: HEADLAND.x + 2.8, z: HEADLAND.z + 3.2, yaw: 0.4, scale: 1.15 });
  mark(HEADLAND.x, HEADLAND.z, 7.6);

  // 2. Open-built Walkable Wooden Harbour Pier jutting out into the cove from the promenade
  {
    const PW = 8.4, PD = 2.6, PH = 0.65;
    const pz = -3.8, px = shoreX(pz) - PW * 0.34;
    const posts = (w, h) => P2.fromDrawing((gg) => {
      D.rect(gg, -w / 2, h - 0.16, w, 0.16);
      const n = Math.max(2, Math.round(w / 1.05));
      for (let i = 0; i <= n; i++) D.rect(gg, -w / 2 + i * (w - 0.18) / n, 0, 0.18, h);
    }, { w: w + 0.1, h: h + 0.06, name: 'pier-posts' });
    const pier = platform({
      w: PW, d: PD, h: PH, paper: H.paper, seed: 241,
      facePts: posts(PW, PH),
      supportPts: posts(PW * 0.92, PH).map(([px0, py0]) => [px0, py0 - PH]),
      paints: {
        face: paintPlanks(C.woodDark, { planks: 2, vertical: true }),
        deck: paintPlanks(C.wood, { planks: Math.round(PW / 0.45), vertical: true }),
        support: paintPlanks(C.woodDark, { planks: 2, vertical: true }),
      },
      print: H.cardOpts(px, pz),
    });
    pier.name = 'harbour-pier';
    const pj = popup(null, null, { node: pier, height: PH, x: px, z: pz, level: true });
    walk.add(pier);
    H.spots.pier = [px, pz, PW, PD, PH];
    const po = pj.order + 0.45;
    // Mooring bollards & a glowing pier lamp riding the deck
    popup(...K.bollard(), { parent: pier.userData.deck, x: -PW / 2 + 0.65, z: -0.35, scale: 0.85, order: po });
    popup(...K.bollard(), { parent: pier.userData.deck, x: -PW / 2 + 2.4, z: -PD + 0.4, scale: 0.85, order: po });
    const plamp = popup(...K.lampPost(), { parent: pier.userData.deck, x: -PW / 2 + 0.65, z: -PD + 0.45, scale: 0.95, order: po + 0.1 });
    H.glowing(plamp.group);
    H.lamp(px - PW / 2 + 0.65, PH + 3.0, pz - PD + 0.45, 1.0, 12);
    mark(px + PW * 0.35, pz, 3.6);
  }

  // Water blocks walking except on the open pier deck!
  walk.block((x, z) => inWater(x, z, -0.15));

  // 3. Three Colour-Washed Harbour Boathouses & Harbourmaster's Kiosk along the cobbled promenade
  const homes = [
    { x: quayX(-11.5) + 5.8, z: -11.5, w: 5.2, d: 4.0, wallH: 3.6, roofH: 2.5, wall: C.plaster, roof: C.coral, trim: C.slate, door: C.copper, windows: 2, yaw: -0.22, seed: 71 },
    { x: quayX(-4.0) + 6.4, z: -4.0, w: 4.5, d: 3.6, wallH: 3.2, roofH: 2.2, wall: C.plasterOchre, roof: C.slate, trim: C.coral, door: C.woodDark, windows: 1, yaw: -0.44, seed: 75 },
    { x: quayX(-18.2) + 5.4, z: -18.2, w: 4.8, d: 3.8, wallH: 3.4, roofH: 2.4, wall: C.plasterBlue, roof: C.copper, trim: C.ochre, door: C.coral, windows: 2, yaw: 0.18, seed: 79 },
  ];
  const DOOR_SETS = [['trap', 'barrel', 'puffin'], ['bench', 'thriftPatch', 'barrel'], ['trap', 'bollard', 'crab']];
  homes.forEach((b, i) => {
    const node = makeBoathouse(b);
    const h = popup(null, null, { node, height: b.wallH + b.roofH, x: b.x, z: b.z, yaw: b.yaw, solid: Math.max(b.w, b.d) * 0.62 });
    if (node.userData.chimneyTop) LIFE.chimneys.push(node.userData.chimneyTop);
    H.glowing(h.group);
    H.lamp(b.x + Math.sin(b.yaw) * 2.5, 2.3, b.z + Math.cos(b.yaw) * 2.5, 0.95, 11);
    mark(b.x, b.z, 4.3);
    // Lived-in doorstep cluster
    const gx = b.x - 2.4, gz = b.z + 2.4;
    group(gx, gz, DOOR_SETS[i], 0.72, (px, pz) => quayDist(px, pz) > 1.7 && !inWater(px, pz, 0.8));
    mark(gx, gz, 2.0);
  });

  // Harbourmaster's Kiosk near the pier approach
  {
    const kx = quayX(0.2) - 4.4, kz = 0.2;
    if (!inWater(kx, kz, 0.6)) {
      makeKiosk(kx, kz, 601);
      mark(kx, kz, 2.8);
    }
  }

  // Harbour anchor monument, lamppost line, signpost, bench
  {
    const ax = quayX(-7.8) - 3.6, az = -7.8;
    popup(...K.anchor(), { x: ax, z: az, cross: 'half', scale: 1.35, solid: 0.9 });
    mark(ax, az, 2.0);
  }
  for (const [lz, sd] of [[-13.5, 1], [-5.2, 1], [1.8, -1]]) {
    const lx = quayX(lz) + sd * 2.15;
    if (!inWater(lx, lz, 0.4)) {
      const lp = popup(...K.lampPost(), { x: lx, z: lz, scale: 1.15 });
      H.glowing(lp.group);
      H.lamp(lx, 3.4, lz + 0.2, 0.75, 10);
      mark(lx, lz, 1.1);
    }
  }
  {
    const sx = quayX(-1.5) + 2.4, sz = -1.5;
    popup(...K.signpost(), { x: sx, z: sz, yaw: -0.35, scale: 1.05 });
    mark(sx, sz, 1.4);
  }
  {
    const bx = quayX(6.4) + 2.6, bz = 6.4;
    popup(...K.bench(), { x: bx, z: bz, yaw: -0.32, scale: 1.1 });
    mark(bx, bz, 2.1);
  }

  // 4. Bobbing Sailboats & Buoys in the Cove
  const boats = [
    [shoreX(-1.2) - 4.2, -1.2, 0.25, 1.45, C.coral, C.slate],
    [shoreX(-9.2) - 4.6, -9.2, -0.32, 1.35, C.slate, C.ochre],
    [shoreX(4.8) - 5.4, 4.8, 0.4, 1.5, C.copper, C.coral],
    [shoreX(-22) - 5.0, -22, -0.2, 1.4, C.ochre, C.slate],
  ];
  for (const [x, z, yaw, sc, hc, stc] of boats) {
    if (inWater(x, z, -0.5)) {
      const h = popup(...K.sailboat(hc, stc), { x, z, yaw, scale: sc, sway: 0.4 });
      LIFE.floaters.push([h, 0.45]);
    }
  }
  for (const [x, z] of [[shoreX(-5.8) - 6.8, -5.8], [shoreX(1.6) - 9.0, 1.6]]) {
    if (inWater(x, z, -0.8)) {
      const b = popup(...K.buoy(), { x, z, cross: true, scale: 1.05, sway: 0.5 });
      H.glowing(b.group);
      LIFE.floaters.push([b, 0.35]);
    }
  }

  // 5. Nested Headland Hillocks & Coastal Crags (midground & far edge volume)
  for (const [x, z, o] of [
    [26, -12, { w: 4.8, h: 5.2, col: '#849884', yaw: -0.22 }],
    [22, 4, { w: 4.0, h: 4.2, n: 3, col: '#9aa48a', yaw: -0.15 }],
    [16, -24, { w: 5.2, h: 5.6, col: '#7c9282', yaw: 0.14 }],
    [-26, -25, { w: 5.6, h: 6.0, col: '#768c84', yaw: 0.2 }],
  ]) {
    if (free(x, z, 1.2) || z < -20) { headlandHillock(x, z, o); mark(x, z, 3.6); }
  }
  seaCragOutcrop(shoreX(-20) + 2.4, -20, { n: 4, scale: 1.0 });
  mark(shoreX(-20) + 2.4, -20, 3.2);

  // 6. The Hero: Little Lighthouse Keeper on the cobbled promenade
  const doll = keeperDoll();
  const hero = popup(null, null, { node: doll, height: 3.1, x: HERO_AT[0], z: HERO_AT[1], sway: 0.2, scale: 1.25 });
  H.setHero(hero, {
    stride: doll.userData.stride,
    surface: (x, z, ws) => (ws ? 'wood' : 'grass'),
  });
  mark(HERO_AT[0], HERO_AT[1], 2.5);

  // 7. Dense Coastal Fill (seeded noise groups of cypresses, sea-thrift bushes, traps, rocks, puffins, crabs)
  rnd = P2.rng(808);
  const cellSeed = (gx, gz, salt) => (Math.imul(Math.round(gx * 10), 73856093) ^ Math.imul(Math.round(gz * 10), 19349663) ^ Math.imul(salt, 83492791)) >>> 0;
  const ph = [rnd() * 6.28, rnd() * 6.28, rnd() * 6.28, rnd() * 6.28];
  const lush = (x, z) => 0.5 + 0.24 * Math.sin(x * 0.12 + ph[0]) * Math.sin(z * 0.14 + ph[1]) + 0.16 * Math.sin(x * 0.21 + z * 0.15 + ph[2]) + 0.1 * Math.sin(x * 0.05 - z * 0.31 + ph[3]);
  const trees = [], placed = [];
  const DRESS = ['bush', 'bush', 'rock', 'rock', 'tuft', 'thriftPatch', 'thriftPatch', 'trap', 'barrel', 'bollard', 'puffin', 'crab'];
  const CAP = { puffin: 4, crab: 3, trap: 4, bollard: 4 }, used = {};
  const kindsFor = (n) => {
    const out = [];
    const avail = [...new Set(DRESS)].filter((k) => (used[k] || 0) < (CAP[k] ?? Infinity));
    n = Math.min(n, avail.length);
    while (out.length < n) {
      const k = DRESS[Math.floor(rnd() * DRESS.length)];
      if (!out.includes(k) && (used[k] || 0) < (CAP[k] ?? Infinity)) { out.push(k); used[k] = (used[k] || 0) + 1; }
    }
    return out;
  };

  const [hx0, hz0] = [hero.group.position.x, hero.group.position.z];
  const corridor = (x, z) => z > hz0 - 1 && z < hz0 + 16 && Math.abs(x - hx0) < 7 + (z - hz0) * 0.35;

  const fillGroups = (see) => {
    for (let gz = -44; gz <= 18; gz += 3.2) {
      for (let gx = -44; gx <= 44; gx += 3.2) {
        rnd = P2.rng(cellSeed(gx, gz, 23));
        const x = gx + (rnd() - 0.5) * 2.5, z = gz + (rnd() - 0.5) * 2.5, l = lush(x, z);
        if (!see(x, z, 0.12, 4) || l < 0.25 || placed.some(([px, pz]) => Math.hypot(x - px, z - pz) < 3.0)) continue;
        placed.push([x, z]);
        if (l > 0.56 && free(x, z, 1.5) && !corridor(x, z) && trees.every(([tx, tz]) => Math.hypot(x - tx, z - tz) > 5.0)) {
          trees.push([x, z]);
          placeCypress(x, z, { scale: between(0.88, 1.14) });
        } else if (free(x, z, 0.9)) {
          group(x, z, kindsFor(4 + Math.floor(rnd() * 3)), 1.1);
        }
      }
    }
  };
  fillGroups(H.inFrame);

  const fillSmall = (see, z0 = -30, x0 = 40) => {
    for (let gz = z0; gz <= 12; gz += 2.2) {
      for (let gx = -x0; gx <= x0; gx += 2.2) {
        rnd = P2.rng(cellSeed(gx, gz, 71));
        const x = gx + (rnd() - 0.5) * 1.6, z = gz + (rnd() - 0.5) * 1.6, l = lush(x, z);
        if (!see(x, z, 0.05, 1) || l < 0.26 || !free(x, z, 0.35) || placed.some(([px, pz]) => Math.hypot(x - px, z - pz) < 1.85)) continue;
        placed.push([x, z]);
        const k = ['tuft', 'thriftPatch', 'rock', 'tuft'][Math.floor(rnd() * 4)];
        popup(...K[k](), { x, z, yaw: (rnd() - 0.5) * 0.65, scale: 0.68 + rnd() * 0.24, sway: k !== 'rock' ? 0.6 : 0 });
      }
    }
  };
  fillSmall(H.inFrame);

  // Big heavily blurred pieces overlapping the bottom edge sell the miniature tilt-shift scale
  rnd = P2.rng(909);
  for (const [sx, dz, s, kind] of [[-0.95, 5.5, 1.9, 'bush'], [-0.25, 7.0, 1.65, 'bush'], [1.02, 6.4, 2.0, 'cypress'], [0.42, 7.8, 1.55, 'bush']]) {
    const p = H.groundAt(sx, -1); if (!p) continue;
    if (kind === 'cypress') placeCypress(p.x, p.z + dz, { scale: s, sway: 0.55 });
    else coastalBushStack(p.x, p.z + dz, { scale: s, yaw: (rnd() - 0.5) * 0.4 });
  }

  // Fill the walking reach ring at slightly coarser res
  const ring = (x, z, m, y) => H.inReach(x, z, 0.02, y) && !H.inFrame(x, z, m, y);
  RES = 0.75; fillGroups(ring); fillSmall(ring, -36, 44); RES = 1;
}

// ---- 7. A Living Coastal World (paper-life.js) ---------------------------------------------------------------------
let life = null;
if (!flags.TEST) {
  life = createLife({ scene: H.scene, camera: H.camera, heroHeight: H.heroHeight, seed: 53, wind: [0.92, 0.38] });
  life.flock({ size: 6, height: 3.6, colors: [C.cream, '#e5dfd2'] }); // gliding coastal seagulls
  life.fallers({ count: 38, cut: 'petal', colors: [C.cream, '#f2d8d4', C.ochre], size: [0.16, 0.24], land: 8 });
  life.puffs({ at: LIFE.chimneys, perEmitter: 3, life: 4.8, rise: 0.44, size: [0.22, 0.46], colors: [C.cream, '#e8e0cf'] });
  life.cloudShadows({ count: 4 });
  for (const [h, roam] of LIFE.floaters) life.critter(h.group, { behaviour: 'float', roam });
  for (const [h, behaviour] of LIFE.creatures) life.critter(h.group, { behaviour, hero: H.hero.group.position, walk: H.walk, roam: 1.1 });
  life.setNight({ night: 1, dusk: 0.5 }[flags.MOOD] ?? 0);
  life.reset(H.target);
  H.onStep((t, dt) => life.update(dt, H.target));
  H.onRestart(() => life.reset(H.target));
}

// ---- 8. Smooth Interactive Mood Switching (keys 1-4: Day / Golden / Dusk / Night) ----------------------------------
const MOOD_KEYS = { Digit1: 'day', Digit2: 'golden', Digit3: 'dusk', Digit4: 'night' };
let moodFrom = flags.MOOD || 'day', moodTo = moodFrom, moodT = 1;
window.addEventListener('keydown', (e) => {
  const next = MOOD_KEYS[e.code];
  if (!next || next === moodTo) return;
  moodFrom = moodTo; moodTo = next; moodT = 0;
});
H.onStep((t, dt) => {
  if (moodT < 1) {
    moodT = Math.min(1, moodT + dt * 0.9);
    const k = moodT * moodT * (3 - 2 * moodT);
    H.mixMood(moodFrom, moodTo, k);
    if (life) {
      const nVal = (m) => ({ night: 1, dusk: 0.5 }[m] ?? 0);
      life.setNight(nVal(moodFrom) + (nVal(moodTo) - nVal(moodFrom)) * k);
    }
  }
});

H.start();
if (new URLSearchParams(location.search).has('settled') && window.__papercraft) {
  window.__papercraft.restart();
  window.__papercraft.step(4.5);
  window.__papercraft.resume();
  console.log('PAPERCRAFT_STATS', JSON.stringify({
    pieces: window.__papercraft.pieces,
    cards: window.__papercraft.cards(),
    clips: window.__papercraft.clips().length,
    buildMs: Math.round(window.__papercraft.buildMs),
  }));
}
