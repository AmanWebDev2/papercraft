/*
PAPER SPEC — "Ares Outpost" (Interactive 3D Pop-Up Mars Crater Research Base)
BRIEF      A handcrafted pop-up Mars research base in three.js: totally different world from Earth
           (dusty peach-ochre regolith, oxidized steel, rust hab modules, geodesic bio-dome,
           retro-futurist paper rocket, rotating radar dish, solar arrays, and a drivable 3D paper
           Mars Rover hero).
SUBJECT    An orbital-crater research outpost: a hexagonal rust-and-cream Hab complex, a glowing
           teal-glass Geodesic Bio-Dome, an open-built steel Launch Platform with a towering paper
           Mars Rocket, rotating radar dish, solar panel arrays, oxygen tanks, and a drivable
           4-wheeled paper Mars Rover following rover tracks across the crater floor.
STOCK      Warm matte cardstock (#f6ede2), quiet two-octave fibre, kraft backs.
PALETTE    ground #dabba0 / wash #cba688 / pale dust #e6cdb4 / crater shadow #b88b6d
           lead: oxidized rust #b85238, slate-steel #4d6474, mission-cream #efe4d0, bio-teal #4c8f88
           accents: hazard-ochre #e5a638, solar-indigo #365070, glow-amber #ffc458, ink #34211a.
LIGHT      Martian Noon (hard-noon preset): key #ffe8cc (3.05), dusty rose-ochre fill #dfc0b8 (0.85),
           rust-umber shadow leak #8a4a38, dusty peach haze #d8b596.
           Switchable via 1/2/3: Martian Noon, Dust Sunset, Martian Night (with glowing portholes & beacons).
LENS       FOV 26, pitch 47 deg down, dist 64, focusBand 0.32, ramp 0.3, maxBlur 17 px@1080.
TYPES      prismFold (hex habs, oxygen silos, bio-dome drum), H.dome (5-slice geodesic bio-dome),
           platform (open-truss steel launch deck), crossCard (Mars rocket, beacon pylons, radar dish),
           layeredCard (red mesa outcrops, stepped canyon sails), facing cards (solar panels, crates,
           rock spires, comms relays), 3D multi-card Rover hero.
LIFE       Drifting ochre dust specks (fallers), coolant/gantry steam puffs (puffs), passing dust-cloud
           shadows, hovering amber survey drones (flyers), spinning radar dish (H.onStep).
*/
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, layeredCard, prismFold, platform, clusterLayout } from 'papercraft/lib/paperkit-3d.js';
import { createLife } from 'papercraft/lib/paper-life.js';
import { createHarness, MOODS } from './harness.js';

// ---- 1. Martian Palette & Moods ------------------------------------------------------------------------------------
const C = {
  ground: '#dabba0', wash: '#caa586', washWarm: '#e3cab2', craterFloor: '#c9a182',
  track: '#ead6bf', trackEdge: '#a87d60',
  rust: '#b85238', rustDark: '#8a3926', steel: '#4d6474', steelLight: '#7b92a0',
  cream: '#efe4d0', ochre: '#e5a638', bioTeal: '#4c8f88', solar: '#365070',
  mesa: '#b56a4c', mesaDark: '#8c4b36', rock: '#9c6852', lamp: '#ffc458', ink: '#34211a',
};

const MARS_MOODS = {
  ...MOODS,
  sunset: {
    ...MOODS.dusk,
    key: '#ff9e68', ki: 3.3, dir: [-0.88, 0.42, 0.48], fill: '#8e6c88', fi: 1.15,
    sky: '#d09088', skyG: '#6e4438', si: 0.75, leak: '#74383a', glow: 1.25, lamp: 6.5,
    post: { ...MOODS.dusk.post, haze: '#c98874', hazeStart: 22, hazeEnd: 78, hazeAmount: 0.45, shadowTint: '#361a24' },
  },
  night: {
    ...MOODS.night,
    key: '#b8c8f4', ki: 1.5, fill: '#647ab8', fi: 0.72, leak: '#222d68', glow: 1.65, lamp: 7.2,
    post: { ...MOODS.night.post, haze: '#141838', shadowTint: '#14193c' },
  },
};

// Curving rover track leading line (2+ bends across the crater floor)
const trackX = (z) => 5.5 + z * 0.45 + Math.sin(z * 0.14 + 0.6) * 3.0 + Math.sin(z * 0.25 - 0.7) * 2.1;
// Sunken printed crater basin on the upper-left
const CRATER = { x: -13.5, z: -9.0, rx: 10.2, rz: 7.6 };
const inCrater = (x, z, k = 1) => ((x - CRATER.x) / (CRATER.rx * k)) ** 2 + ((z - CRATER.z) / (CRATER.rz * k)) ** 2 < 1;

const HERO_AT = [trackX(0.5) + 0.4, 0.5];

const H = createHarness({
  ground: C.ground,
  stock: '#f6ede2',
  view: { pitch: 47, dist: 64, target: [0.5, 1.8, -5.5] },
  focus: [0, 1.8, -5.5],
  bounds: { x0: -64, x1: 64, z0: -62, z1: 38 },
  light: { key: '#ffe8cc', keyIntensity: 3.05, fill: '#dfc0b8', fillIntensity: 0.85, sky: '#fff0dc', ground: '#9c6e54', leak: '#8a4a38' },
  lens: { aoTint: '#5c2c1c', haze: '#d8b596', greenDesat: 0.08, shadowTint: '#3e1e14' },
  moods: MARS_MOODS,
  play: true,
  walkArea: { x0: -16, x1: 20, z0: -20, z1: 9 },
  camBox: { x0: -2, x1: 5, z0: -8, z1: -3 },
  subject: HERO_AT,
});
const { walk, flags } = H;
let RES = 1;
const popup = (pts, paint, o = {}) => H.popup(pts, paint, { res: RES, ...o });

// ---- 2. Printed Martian Regolith Ground (washes, concentric crater basin, twin rover tracks) -----------------------
H.printGround(({ g, ppu, X, Z, rnd, washes, torn, band, ribbon, drifts }) => {
  washes([C.wash, C.washWarm, C.wash, '#d6ae8e', C.washWarm]);

  // Sunken crater basin: concentric torn dust rings (never flat!)
  const craterPoly = (k) => Array.from({ length: 44 }, (_, i) => {
    const a = (i / 44) * Math.PI * 2;
    const w = 1 + 0.06 * Math.sin(a * 3 + 1.1) + 0.04 * Math.sin(a * 5 - 0.5);
    return [CRATER.x + Math.cos(a) * CRATER.rx * k * w, CRATER.z + Math.sin(a) * CRATER.rz * k * w];
  });
  torn(craterPoly(1.16), P2.rgba(C.track, 0.72));
  torn(craterPoly(1.0), C.craterFloor, 'rgba(246,237,226,0.45)');
  torn(craterPoly(0.68), P2.rgba(C.mesaDark, 0.32), 'rgba(0,0,0,0)');
  // Secondary small impact craters scattered across the regolith
  for (const [cx, cz, cr] of [[20, -18, 3.8], [24, 5, 3.2], [-26, 8, 4.4], [-4, -26, 3.6]]) {
    const poly = (k) => Array.from({ length: 24 }, (_, i) => {
      const a = (i / 24) * 6.283;
      return [cx + Math.cos(a) * cr * k, cz + Math.sin(a) * cr * 0.78 * k];
    });
    torn(poly(1.15), P2.rgba(C.track, 0.6));
    torn(poly(0.95), P2.rgba(C.craterFloor, 0.7), 'rgba(246,237,226,0.35)');
  }

  // Curving Rover Highway (torn pale dust corridor + twin tire tread ruts!)
  torn(band(trackX, (z) => 1.7 + Math.sin(z * 0.42) * 0.14), C.track);
  for (const sd of [-0.62, 0.62]) {
    ribbon((z) => trackX(z) + sd, 0.34, P2.rgba(C.trackEdge, 0.52), undefined, undefined, 0.1);
  }
  // Cross-tread rover tire marks along both ruts
  g.strokeStyle = P2.rgba(C.ink, 0.25); g.lineWidth = 0.08 * ppu;
  for (let z = H.bounds.z0; z <= H.bounds.z1; z += 0.48) {
    const cx = trackX(z);
    for (const sd of [-0.62, 0.62]) {
      g.beginPath(); g.moveTo(X(cx + sd - 0.16), Z(z)); g.lineTo(X(cx + sd + 0.16), Z(z)); g.stroke();
    }
  }

  // Wind-swept Martian sand ripples & iron-oxide pebbles in drifts
  drifts((x, y) => {
    const t = rnd();
    if (t < 0.62) {
      g.strokeStyle = P2.rgba(rnd() < 0.5 ? C.mesa : C.track, 0.52);
      g.lineWidth = 1.4;
      const l = 5 + rnd() * 9;
      g.beginPath(); g.moveTo(x - l * 0.5, y); g.quadraticCurveTo(x, y - 1.8, x + l * 0.5, y); g.stroke();
    } else {
      g.fillStyle = P2.rgba(rnd() < 0.5 ? C.rustDark : C.rock, 0.55);
      g.beginPath(); g.ellipse(x, y, 2.2 + rnd() * 2.2, 1.4 + rnd() * 1.3, rnd() * 3, 0, 7); g.fill();
    }
  });
});

// ---- 3. Sci-Fi Cardstock Printers (panels, rivets, portholes, hazard stripes, solar grids) -------------------------
let rnd = P2.rng(3030);
const D = P2.draw2;
const between = (a, b) => a + rnd() * (b - a);
const mound = (w, h, lobes = 5, depth = 0.16) => P2.shape.mound(rnd, { w, h, lobes, depth });
const peak = (w, h, lean = 0.22) => {
  const p = [[w / 2, 0]];
  for (let i = 1; i < 24; i++) {
    const t = i / 24, x = w / 2 - t * w, k = Math.min(1, Math.abs(x / (w / 2) - lean));
    p.push([x, h * (1 - Math.pow(k, 1.55)) * (0.95 + 0.05 * Math.sin(t * 10))]);
  }
  p.push([-w / 2, 0]);
  return p;
};

// Riveted aerospace hull panel painter
const paintHull = (base, accent, { porthole = true, hazard = false } = {}) => (P) => {
  const { box, g } = P;
  P.gradient(P2.shade(base, 0.1), P2.shade(base, -0.14), 0.45); P.felt(0.72);
  // Inset recessed hull plates with pale lit lips
  P.layer((gg) => {
    gg.fillStyle = P2.shade(base, 0.08);
    D.rect(gg, box.x0 + box.w * 0.08, box.y0 + box.h * 0.22, box.w * 0.84, box.h * 0.64, 0.12);
  }, P2.shade(base, 0.08), { lip: 0.72, shadow: 0.26 });
  // Base steel bulkhead band
  P.layer((gg) => {
    gg.fillStyle = accent;
    gg.fillRect(box.x0 - 0.1, box.y0, box.w + 0.2, box.h * 0.18);
  }, accent, { lip: 0.65, shadow: 0.24 });
  if (hazard) {
    P.marks('stripe', { color: C.ochre, alpha: 0.75, size: 0.18, region: { ...box, y1: box.y0 + box.h * 0.18 } });
  }
  // Rivet dots along panel edges
  P.draw(() => {
    g.fillStyle = P2.rgba(C.ink, 0.55);
    for (let i = 0; i < 5; i++) {
      const rx = box.x0 + box.w * (0.16 + i * 0.17);
      g.beginPath(); g.arc(rx, box.y0 + box.h * 0.82, 0.038, 0, 7); g.fill();
      g.beginPath(); g.arc(rx, box.y0 + box.h * 0.26, 0.038, 0, 7); g.fill();
    }
  });
  // Glowing round aerospace porthole
  if (porthole) {
    const cx = box.x0 + box.w * 0.5, cy = box.y0 + box.h * 0.54, pr = Math.min(box.w, box.h) * 0.16;
    P.layer((gg) => { gg.fillStyle = C.steel; gg.beginPath(); gg.arc(cx, cy, pr * 1.32, 0, 7); gg.fill(); }, C.steel, { lip: 0.65, shadow: 0.25 });
    P.glow((gg) => { gg.fillStyle = C.lamp; gg.beginPath(); gg.arc(cx, cy, pr, 0, 7); gg.fill(); });
    P.draw(() => {
      g.fillStyle = '#fff3c8'; g.beginPath(); g.arc(cx - pr * 0.2, cy + pr * 0.2, pr * 0.35, 0, 7); g.fill();
      g.strokeStyle = C.ink; g.lineWidth = 0.04; g.beginPath(); g.arc(cx, cy, pr, 0, 7); g.stroke();
    });
  }
  P.innerShade(P2.shade(base, -0.5), { alpha: 0.28, blurPx: 8 });
};

// Riveted roof deck painter
const paintDeck = (base) => (P) => {
  const { box, g } = P;
  P.gradient(P2.shade(base, 0.08), P2.shade(base, -0.14), 0.5); P.felt(0.7);
  P.marks('hatch', { color: P2.shade(base, -0.35), alpha: 0.35, size: 0.1, angle: 0 });
  P.marks('hatch', { color: P2.shade(base, -0.35), alpha: 0.28, size: 0.1, angle: Math.PI / 2 });
  P.draw(() => {
    g.strokeStyle = P2.rgba(C.ochre, 0.6); g.lineWidth = 0.07;
    g.strokeRect(box.x0 + 0.22, box.y0 + 0.22, box.w - 0.44, box.h - 0.44);
  });
};

// Red Martian Mesa / Rock spire painter (layered rust/ochre geological strata!)
const paintMesa = (base) => (P) => {
  const { box } = P;
  P.gradient(P2.shade(base, 0.14), P2.shade(base, -0.16), 0.48); P.felt(0.75);
  // Shaded facet on right
  P.layer((gg) => {
    gg.fillStyle = P2.shade(base, -0.24);
    gg.beginPath();
    gg.moveTo(box.x0 + box.w * 0.54, box.y1);
    gg.lineTo(box.x1 + 0.1, box.y0 - 0.1);
    gg.lineTo(box.x0 + box.w * 0.42, box.y0 - 0.1);
    gg.closePath(); gg.fill();
  }, P2.shade(base, -0.24), { lip: 0.7, shadow: 0.26 });
  // Horizontal sedimentary dust strata bands
  for (const [f0, fh, col] of [[0.28, 0.1, C.ochre], [0.58, 0.09, C.rustDark]]) {
    P.layer((gg) => {
      gg.fillStyle = col;
      gg.fillRect(box.x0 - 0.1, box.y0 + box.h * f0, box.w + 0.2, box.h * fh);
    }, col, { lip: 0.55, shadow: 0.2 });
  }
  P.marks('dot', { color: P2.shade(base, -0.45), alpha: 0.38, size: 0.035, density: 0.5 });
  P.innerShade(P2.shade(base, -0.55), { alpha: 0.34, blurPx: 8 });
};

// ---- 4. Hero Landmarks: Bio-Dome, Hab Modules, Launch Pad & Mars Rocket, Radar Dish --------------------------------
const LIFE = { vents: [], beacons: [] };

// Geodesic Bio-Dome (10-sided steel drum + 5-slice glowing teal-glass dome!)
function makeBioDome(x, z) {
  const drum = prismFold(P2.shape.ngon(10, 3.0), {
    h: 2.0, roof: 'flat', center: true, paper: H.paper, seed: 101,
    paints: { wall: paintHull(C.cream, C.rust, { porthole: true, hazard: true }), roof: paintDeck(C.steel) },
    print: H.cardOpts(x, z),
  });
  const h = popup(null, null, { node: drum, height: 5.5, x, z, solid: 3.3 });
  H.glowing(h.group);

  // 5-slice geodesic teal-glass dome with warm glowing interior panes!
  const slices = H.dome(0, 0, {
    r: 2.8, h: 3.1, n: 5,
    parent: drum.userData.top,
    order: h.order + 0.4,
    paint: (P) => {
      const { box, g } = P;
      P.gradient(C.bioTeal, P2.shade(C.bioTeal, -0.18), 0.45); P.felt(0.7);
      // Warm hydroponic greenhouse glow inside the dome ribs
      P.glow((gg) => {
        gg.fillStyle = '#ffe082';
        gg.beginPath(); gg.ellipse(0, box.y0 + box.h * 0.42, box.w * 0.26, box.h * 0.24, 0, 0, 7); gg.fill();
      });
      // Geodesic triangular frame struts
      P.draw(() => {
        g.strokeStyle = P2.rgba(C.cream, 0.72); g.lineWidth = 0.055;
        for (let i = -2; i <= 2; i++) {
          g.beginPath(); g.moveTo(i * box.w * 0.18, box.y0); g.lineTo(0, box.y1); g.stroke();
        }
        g.beginPath(); g.moveTo(box.x0, box.y0 + box.h * 0.48); g.lineTo(box.x1, box.y0 + box.h * 0.48); g.stroke();
      });
      P.innerShade(C.ink, { alpha: 0.25, blurPx: 8 });
    },
  });
  slices.forEach((s) => H.glowing(s.group));
  H.lamp(x, 3.6, z + 1.5, 1.35, 16);
  return h;
}

// Hexagonal Habitation Module (with optional spinning Radar Dish on its roof!)
function makeHabModule(x, z, { r = 2.6, hWall = 3.0, col = C.cream, accent = C.rust, radar = false, seed = 201 } = {}) {
  const hab = prismFold(P2.shape.ngon(6, r), {
    h: hWall, roof: 'flat', center: true, paper: H.paper, seed,
    paints: { wall: paintHull(col, accent, { porthole: true }), roof: paintDeck(C.steelLight) },
    print: H.cardOpts(x, z),
  });
  const h = popup(null, null, { node: hab, height: hWall + (radar ? 2.8 : 0.8), x, z, solid: r + 0.4 });
  H.glowing(h.group);
  H.lamp(x, 2.4, z + r, 0.95, 12);

  if (radar) {
    const dishPts = P2.fromDrawing((gg) => {
      D.rect(gg, -0.18, 0, 0.36, 0.9, 0.06);
      D.ell(gg, 0.2, 1.45, 0.95, 0.75);
      D.rect(gg, 0.75, 1.45, 0.55, 0.14, 0.04);
    }, { w: 2.5, h: 2.4, name: 'radar-dish' });
    const dish = popup(dishPts, (P) => {
      const { box } = P;
      P.gradient(C.cream, P2.shade(C.cream, -0.14), 0.45); P.felt(0.7);
      P.layer((gg) => { gg.fillStyle = C.rust; gg.beginPath(); gg.arc(box.x0 + box.w * 0.52, box.y0 + box.h * 0.62, 0.35, 0, 7); gg.fill(); }, C.rust, { lip: 0.6, shadow: 0.22 });
      P.glow((gg) => { gg.fillStyle = C.lamp; gg.beginPath(); gg.arc(box.x1 - 0.2, box.y0 + box.h * 0.64, 0.12, 0, 7); gg.fill(); });
    }, { parent: hab.userData.top, x: 0, z: 0, cross: 'half', order: h.order + 0.45 });
    H.glowing(dish.group);
    H.onStep((t) => { dish.group.rotation.y = Math.sin(t * 0.65) * 1.1; });
  }
  return h;
}

// Pressurized Oxygen Silo (8-sided tall tank + coolant steam emitter!)
function makeSilo(x, z, seed = 301) {
  const silo = prismFold(P2.shape.ngon(8, 1.15), {
    h: 4.4, roof: 'pyramid', roofH: 0.9, center: true, paper: H.paper, seed,
    paints: {
      wall: paintHull(C.steelLight, C.ochre, { porthole: false, hazard: true }),
      roof: (P) => { P.gradient(C.rust, P2.shade(C.rust, -0.16), 0.5); P.felt(0.65); },
    },
    print: H.cardOpts(x, z),
  });
  const h = popup(null, null, { node: silo, height: 5.3, x, z, solid: 1.45 });
  LIFE.vents.push({ object: silo, offset: [0, 5.3, 0] });
  return h;
}

// Piece library K: Mars Rocket, Solar Array, Beacon Pylon, Cargo Crate, Mesa Spire, Rock
const K = {
  rocket: () => [
    P2.fromDrawing((gg) => {
      // Chunky retro-futurist ogive rocket with 2 fat fins & thruster bell
      D.poly(gg, [[-1.6, 0], [-0.85, 0.4], [-0.85, 2.2], [-1.5, 0.6]]);
      D.poly(gg, [[1.6, 0], [0.85, 0.4], [0.85, 2.2], [1.5, 0.6]]);
      D.rect(gg, -0.65, 0.25, 1.3, 0.85, 0.1);
      D.ell(gg, 0, 3.8, 1.15, 3.4);
      D.poly(gg, [[-0.55, 6.4], [0, 7.8], [0.55, 6.4]]);
    }, { w: 3.6, h: 8.1, name: 'mars-rocket' }),
    (P) => {
      const { box, g } = P;
      P.gradient(C.cream, P2.shade(C.cream, -0.12), 0.45); P.felt(0.75);
      // Bold rust nosecone & tail bands
      P.layer((gg) => { gg.fillStyle = C.rust; gg.fillRect(box.x0 - 0.1, box.y0 + box.h * 0.72, box.w + 0.2, box.h * 0.3); }, C.rust, { lip: 0.65, shadow: 0.24 });
      P.layer((gg) => { gg.fillStyle = C.rust; gg.fillRect(box.x0 - 0.1, box.y0, box.w + 0.2, box.h * 0.22); }, C.rust, { lip: 0.65, shadow: 0.24 });
      P.layer((gg) => { gg.fillStyle = C.ochre; gg.fillRect(box.x0 - 0.1, box.y0 + box.h * 0.36, box.w + 0.2, box.h * 0.08); }, C.ochre, { lip: 0.6, shadow: 0.2 });
      // Glowing cockpit porthole
      const cy = box.y0 + box.h * 0.56;
      P.layer((gg) => { gg.fillStyle = C.steel; gg.beginPath(); gg.arc(0, cy, 0.52, 0, 7); gg.fill(); }, C.steel, { lip: 0.65, shadow: 0.24 });
      P.glow((gg) => { gg.fillStyle = C.lamp; gg.beginPath(); gg.arc(0, cy, 0.36, 0, 7); gg.fill(); });
      P.draw(() => { g.strokeStyle = C.ink; g.lineWidth = 0.045; g.beginPath(); g.arc(0, cy, 0.36, 0, 7); g.stroke(); });
      P.innerShade(C.ink, { alpha: 0.26, blurPx: 8 });
    },
  ],

  solarArray: () => [
    P2.fromDrawing((gg) => {
      D.rect(gg, -0.16, 0, 0.32, 1.0, 0.05);
      D.rect(gg, -1.6, 0.85, 3.2, 1.65, 0.12);
    }, { w: 3.4, h: 2.65, name: 'solar-array' }),
    (P) => {
      const { box, g } = P;
      P.gradient(C.solar, P2.shade(C.solar, -0.18), 0.48); P.felt(0.68);
      P.layer((gg) => { gg.fillStyle = C.steel; gg.fillRect(-0.18, box.y0, 0.36, box.h * 0.36); }, C.steel, { lip: 0.6, shadow: 0.24 });
      // Photovoltaic grid cells
      P.draw(() => {
        g.strokeStyle = P2.rgba(C.cream, 0.65); g.lineWidth = 0.045;
        for (let i = 1; i < 6; i++) {
          const x = box.x0 + (box.w * i) / 6;
          g.beginPath(); g.moveTo(x, box.y0 + box.h * 0.36); g.lineTo(x, box.y1 - 0.08); g.stroke();
        }
        for (const f of [0.55, 0.76]) {
          g.beginPath(); g.moveTo(box.x0 + 0.1, box.y0 + box.h * f); g.lineTo(box.x1 - 0.1, box.y0 + box.h * f); g.stroke();
        }
      });
    },
  ],

  beacon: () => [
    P2.fromDrawing((gg) => {
      D.rect(gg, -0.32, 0, 0.64, 0.28, 0.06);
      D.poly(gg, [[-0.22, 0.24], [0.22, 0.24], [0.1, 2.55], [-0.1, 2.55]]);
      D.ell(gg, 0, 2.75, 0.28, 0.32);
    }, { w: 0.8, h: 3.2, name: 'mars-beacon' }),
    (P) => {
      const { box } = P;
      P.gradient(C.steel, P2.shade(C.steel, -0.2), 0.5); P.felt(0.6);
      P.marks('stripe', { color: C.ochre, alpha: 0.7, size: 0.16, region: { ...box, y1: box.y0 + box.h * 0.35 } });
      P.glow((gg) => { gg.fillStyle = C.lamp; gg.beginPath(); gg.arc(0, box.y0 + box.h * 0.86, 0.22, 0, 7); gg.fill(); });
    },
  ],

  crate: () => [
    P2.fromDrawing((gg) => { D.rect(gg, -0.78, 0, 1.56, 1.15, 0.14); }, { w: 1.75, h: 1.3, name: 'cargo-crate' }),
    paintHull(C.ochre, C.steel, { porthole: false, hazard: true }),
  ],

  rock: () => {
    const w = between(2.8, 4.4);
    return [P2.roughen(mound(w, w * 0.54, 4, 0.14), rnd), paintMesa(C.rock)];
  },
};

function mesaOutcrop(x, z, { n = 4, scale = 1 } = {}) {
  for (let k = 0; k < n; k++) {
    const h = (3.0 + rnd() * 2.4) * scale * (k === 1 ? 1.25 : 1), w = h * (0.5 + rnd() * 0.15);
    popup(peak(w, h, 0.22 + rnd() * 0.2), paintMesa(P2.shade(C.mesa, (rnd() - 0.5) * 0.14)), {
      x: x + (k - (n - 1) / 2) * w * 0.55, z: z + (k % 2) * 0.5 - k * 0.15,
      yaw: (rnd() - 0.5) * 0.45, solid: w * 0.42,
    });
  }
}

function canyonSails(x, z, { w = 5.4, h = 5.2, n = 4, yaw = 0 } = {}) {
  const layers = Array.from({ length: n }, (_, k) => ({
    pts: P2.roughen(peak(w * (1 - k * 0.1), h * (1 - k * 0.17), 0.16 + (k % 2 ? 0.08 : -0.05)), rnd),
    paint: paintMesa(P2.shade(C.mesa, -0.18 + k * 0.11)),
    z: k * 0.5,
  }));
  const node = layeredCard(layers.map((L, k) => ({ ...L, pts: L.pts.map(([px, py]) => [px + (k - 1) * w * 0.12, py]) })), H.cardOpts(x, z, 1, null, RES));
  return popup(null, null, { node, height: h, x, z, yaw, solid: w * 0.42 });
}

// ---- 5. The Hero: 3D Paper Mars Rover (multi-card T-crossed chassis, spinning wheels, glowing camera mast!) --------
function roverHero() {
  const g = new H.THREE.Group(), body = new H.THREE.Group(); g.add(body);
  const PROFILE = -Math.PI / 2;
  const T = 0.05, GAP = 0.035;
  const card = ([pts, paint], seed, { x = 0, y = 0, z = 0, ry = 0, parent = body, back = 'mirror', name = '' } = {}) => {
    const m = makeCard(pts, { paint, paper: H.paper, thickness: T, edgeWidth: 0.038, pxPerUnit: 64, seed, back, folds: [] });
    m.position.set(x, y, z); m.rotation.y = ry; m.name = name; parent.add(m); return m;
  };

  // Rover chassis front card (facing +z) + side profile card wholly behind it (zero overlap!)
  const frontBody = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(C.cream); D.rect(gg, -0.58, 0, 1.16, 0.72, 0.14);
    gg.fillStyle = ink(C.ochre); D.rect(gg, -0.52, 0.1, 1.04, 0.18, 0.05);
    gg.fillStyle = ink(C.steel, 'print'); D.rect(gg, -0.36, 0.36, 0.72, 0.24, 0.06);
    gg.fillStyle = ink(C.lamp, 'print'); D.ell(gg, -0.22, 0.48, 0.09, 0.09); D.ell(gg, 0.22, 0.48, 0.09, 0.09);
  }, { w: 1.3, h: 0.85, name: 'rover-front' });
  card(frontBody, 801, { y: 0.45, z: 0.52, name: 'rover-front' });

  const sideBody = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(P2.shade(C.cream, -0.06)); D.rect(gg, -0.42, 0, 0.84, 0.7, 0.12);
    gg.fillStyle = ink(C.rust); D.rect(gg, -0.38, 0.12, 0.76, 0.2, 0.05);
    gg.fillStyle = ink(C.solar, 'print'); D.rect(gg, -0.32, 0.42, 0.64, 0.2, 0.04);
  }, { w: 0.96, h: 0.85, name: 'rover-side' });
  card(sideBody, 802, { y: 0.45, z: 0.0, ry: PROFILE, name: 'rover-side' });

  // Glowing Camera Mast standing cleanly on top of the front chassis
  const mast = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(C.steel); D.rect(gg, -0.1, 0, 0.2, 0.75, 0.04);
    gg.fillStyle = ink(C.cream); D.rect(gg, -0.34, 0.65, 0.68, 0.38, 0.1);
    gg.fillStyle = ink(C.ink, 'print'); D.ell(gg, -0.14, 0.84, 0.09, 0.09); D.ell(gg, 0.14, 0.84, 0.09, 0.09);
    gg.fillStyle = ink(C.lamp, 'print'); D.ell(gg, -0.14, 0.84, 0.045, 0.045);
  }, { w: 0.8, h: 1.12, name: 'rover-mast' });
  card(mast, 803, { y: 1.24, z: 0.52, name: 'rover-mast' });

  // Four rotating cardstock wheels mounted cleanly OUTSIDE the chassis
  const wheelPiece = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(C.ink); D.ell(gg, 0, 0, 0.34, 0.34);
    gg.fillStyle = ink(C.ochre, 'print'); D.ell(gg, 0, 0, 0.18, 0.18);
    gg.fillStyle = ink(C.cream, 'print'); D.rect(gg, -0.24, -0.04, 0.48, 0.08);
  }, { w: 0.78, h: 0.78, name: 'rover-wheel' });
  // Center the wheel outline around (0, 0) so rotation spins it on its axle
  const wPts = wheelPiece[0].map(([px, py]) => [px, py - 0.39]);
  const wheels = [];
  for (const [wx, wz, i] of [[-0.68, 0.36, 0], [0.68, 0.36, 1], [-0.68, -0.36, 2], [0.68, -0.36, 3]]) {
    const axle = new H.THREE.Group();
    axle.position.set(wx, 0.38, wz);
    body.add(axle);
    const wm = makeCard(wPts, { paint: wheelPiece[1], paper: H.paper, thickness: T, edgeWidth: 0.03, pxPerUnit: 64, seed: 810 + i, back: 'mirror', folds: [] });
    wm.rotation.y = PROFILE;
    wm.name = `wheel-${i}`;
    axle.add(wm);
    wheels.push(axle);
  }

  g.userData.stride = (walked, gait) => {
    const rot = walked * 2.8;
    for (const w of wheels) w.rotation.x = rot;
    body.position.y = Math.abs(Math.sin(walked * 5.2)) * 0.035 * gait;
  };
  return g;
}

// ---- 6. Build the Mars Outpost -------------------------------------------------------------------------------------
const trackDist = (x, z) => { let d = 1e9; for (let s = -5; s <= 5; s += 0.3) d = Math.min(d, Math.hypot(x - trackX(z + s), s)); return d; };
const keepOut = [], mark = (x, z, r) => keepOut.push([x, z, r]);
const free = (x, z, m = 0) => trackDist(x, z) > 2.0 + m && keepOut.every(([hx, hz, r]) => Math.hypot(x - hx, z - hz) > r + m);

if (flags.TEST) {
  const r = roverHero();
  H.setHero(popup(null, null, { node: r, height: 2.6, x: 2, z: -4, scale: 1.35 }), { stride: r.userData.stride, steps: false });
  makeBioDome(-4, -9);
  popup(...K.solarArray(), { x: 6, z: -6, yaw: -0.3 });
} else {
  buildMars();
}

function buildMars() {
  // 1. Open-Built Steel Launch Platform + Towering Paper Mars Rocket on the Crater Rim
  {
    const PW = 7.4, PD = 5.4, PH = 0.85, lx = CRATER.x + 2.2, lz = CRATER.z + 2.0;
    const posts = (w, h) => P2.fromDrawing((gg) => {
      D.rect(gg, -w / 2, h - 0.2, w, 0.2);
      const n = 5;
      for (let i = 0; i <= n; i++) D.rect(gg, -w / 2 + i * (w - 0.22) / n, 0, 0.22, h);
    }, { w: w + 0.1, h: h + 0.06, name: 'launch-truss' });
    const pad = platform({
      w: PW, d: PD, h: PH, paper: H.paper, seed: 441,
      facePts: posts(PW, PH),
      supportPts: posts(PW * 0.92, PH).map(([px, py]) => [px, py - PH]),
      paints: { face: paintDeck(C.steel), deck: paintDeck(C.steelLight), support: paintDeck(C.steel) },
      print: H.cardOpts(lx, lz),
    });
    pad.name = 'launch-pad';
    const ph = popup(null, null, { node: pad, height: PH, x: lx, z: lz, level: true });
    walk.add(pad);
    // Mars Rocket standing tall on the launch platform!
    const rocket = popup(...K.rocket(), { parent: pad.userData.deck, x: -0.6, z: -PD * 0.5, cross: true, scale: 1.25, order: ph.order + 0.4 });
    H.glowing(rocket.group);
    H.lamp(lx - 0.6, PH + 4.0, lz - PD * 0.3, 1.3, 16);
    LIFE.vents.push({ object: pad.userData.deck, offset: [1.4, 0.4, -PD * 0.5] });
    // Corner launch beacon
    const lb = popup(...K.beacon(), { parent: pad.userData.deck, x: PW * 0.38, z: -0.45, cross: true, scale: 0.9, order: ph.order + 0.5 });
    H.glowing(lb.group);
    mark(lx, lz - PD * 0.4, 5.8);
  }

  // 2. Geodesic Bio-Dome & Hexagonal Habitation Modules along the Rover Track
  makeBioDome(trackX(-11.0) + 6.4, -11.0);
  mark(trackX(-11.0) + 6.4, -11.0, 5.2);

  makeHabModule(trackX(-3.2) + 6.8, -3.2, { r: 2.5, hWall: 2.9, col: C.cream, accent: C.rust, radar: true, seed: 211 });
  mark(trackX(-3.2) + 6.8, -3.2, 4.4);

  makeHabModule(trackX(-17.5) + 5.8, -17.5, { r: 2.3, hWall: 2.7, col: C.steelLight, accent: C.ochre, seed: 215 });
  mark(trackX(-17.5) + 5.8, -17.5, 4.2);

  // Pressurized Oxygen Silos beside the Bio-Dome
  for (const [ox, oz, sd] of [[trackX(-7.5) + 9.8, -7.5, 311], [trackX(-9.2) + 11.4, -9.2, 315]]) {
    makeSilo(ox, oz, sd);
    mark(ox, oz, 2.2);
  }

  // Solar Panel Farm (angled rows catching the Martian sun)
  for (const [sx, sz, yaw] of [
    [trackX(2.4) - 5.2, 2.4, 0.25], [trackX(2.4) - 8.6, 1.4, 0.25],
    [trackX(-2.2) - 5.8, -2.2, 0.18], [trackX(-14.5) - 4.8, -14.5, 0.22],
  ]) {
    popup(...K.solarArray(), { x: sx, z: sz, yaw, scale: 1.05, solid: 1.1 });
    mark(sx, sz, 2.6);
  }

  // Glowing Navigation Beacons lining the Rover Highway
  for (const [bz, sd] of [[-13.5, 1], [-5.2, 1], [3.2, -1], [-8.8, -1]]) {
    const bx = trackX(bz) + sd * 2.3;
    const bh = popup(...K.beacon(), { x: bx, z: bz, cross: true, scale: 1.05 });
    H.glowing(bh.group);
    H.lamp(bx, 3.0, bz, 0.85, 11);
    LIFE.beacons.push([bx, bz]);
    mark(bx, bz, 1.3);
  }

  // Cargo Crates near the main Hab
  for (const [cx, cz, yaw] of [[trackX(-1.5) + 3.6, -1.5, -0.3], [trackX(-0.2) + 4.4, -0.2, 0.2], [trackX(-8.5) + 3.4, -8.5, -0.15]]) {
    popup(...K.crate(), { x: cx, z: cz, yaw, scale: 1.0, solid: 0.7 });
    mark(cx, cz, 1.5);
  }

  // Red Mesa Outcrops & Stepped Canyon Sails (Martian volume!)
  mesaOutcrop(CRATER.x - 6.5, CRATER.z - 2.0, { n: 4, scale: 1.15 });
  mark(CRATER.x - 6.5, CRATER.z - 2.0, 4.2);
  for (const [x, z, o] of [
    [24, -10, { w: 5.8, h: 5.4, yaw: -0.22 }],
    [22, 6, { w: 4.8, h: 4.4, n: 3, yaw: -0.15 }],
    [-22, -22, { w: 6.4, h: 6.0, yaw: 0.22 }],
    [10, -26, { w: 5.8, h: 5.6, yaw: 0.12 }],
    [-22, 4, { w: 5.2, h: 4.8, yaw: 0.25 }],
  ]) {
    canyonSails(x, z, o);
    mark(x, z, 4.5);
  }

  // The Hero: Drivable 3D Paper Mars Rover on the Rover Highway
  const rover = roverHero();
  const hero = popup(null, null, { node: rover, height: 2.6, x: HERO_AT[0], z: HERO_AT[1], scale: 1.35 });
  H.setHero(hero, { stride: rover.userData.stride, steps: false });
  mark(HERO_AT[0], HERO_AT[1], 2.5);

  // Seeded Martian Rock & Crate Fill
  rnd = P2.rng(5050);
  const placed = [];
  for (let gz = -36; gz <= 16; gz += 3.6) {
    for (let gx = -38; gx <= 38; gx += 3.6) {
      const x = gx + (rnd() - 0.5) * 2.6, z = gz + (rnd() - 0.5) * 2.6;
      if (!H.inReach(x, z, 0.08, 3) || !free(x, z, 1.2) || inCrater(x, z, 0.92)) continue;
      if (placed.some(([px, pz]) => Math.hypot(x - px, z - pz) < 3.4)) continue;
      if (rnd() < 0.45) continue;
      placed.push([x, z]);
      if (rnd() < 0.22) mesaOutcrop(x, z, { n: 3, scale: between(0.65, 0.9) });
      else popup(...K.rock(), { x, z, yaw: (rnd() - 0.5) * 0.7, scale: between(0.75, 1.15) });
    }
  }

  // Big blurred foreground red-rock mesas overlapping the bottom edge for miniature tilt-shift scale
  for (const [sx, dz, s] of [[-0.9, 5.2, 1.7], [0.88, 6.0, 1.8], [-0.15, 7.2, 1.45]]) {
    const p = H.groundAt(sx, -1);
    if (p) mesaOutcrop(p.x, p.z + dz, { n: 3, scale: s });
  }
}

// ---- 7. Living Martian World (paper-life.js: dust gusts, coolant steam, cloud shadows, amber survey drones) --------
let life = null;
if (!flags.TEST) {
  life = createLife({ scene: H.scene, camera: H.camera, heroHeight: H.heroHeight, seed: 88, wind: [0.96, 0.28] });
  life.fallers({ count: 55, cut: 'disc', colors: [C.track, C.mesa, C.ochre], size: [0.09, 0.15], fall: [0.28, 0.55], wind: 1.6, land: 5 });
  life.puffs({ at: LIFE.vents, perEmitter: 3, life: 4.2, rise: 0.46, size: [0.22, 0.45], colors: [C.cream, '#e8dcd0'] });
  life.flyers({ count: 6, colors: [C.lamp, '#ffdf88'], anchors: LIFE.beacons.length ? LIFE.beacons : [[0, -6]], roam: 4.0, glow: 1, day: 0.5, night: 1 });
  life.cloudShadows({ count: 4 });
  life.setNight({ night: 1, sunset: 0.5 }[flags.MOOD] ?? 0);
  life.reset(H.target);
  H.onStep((t, dt) => life.update(dt, H.target));
  H.onRestart(() => life.reset(H.target));
}

// ---- 8. Smooth Mood Switching (1: Martian Noon, 2: Dust Sunset, 3: Martian Night) ----------------------------------
const MOOD_KEYS = { Digit1: 'day', Digit2: 'sunset', Digit3: 'night' };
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
      const nv = (m) => ({ night: 1, sunset: 0.5 }[m] ?? 0);
      life.setNight(nv(moodFrom) + (nv(moodTo) - nv(moodFrom)) * k);
    }
  }
});

H.start();

if (new URLSearchParams(location.search).has('settled') && window.__papercraft) {
  window.__papercraft.restart();
  window.__papercraft.step(4.5);
  window.__papercraft.resume();
  console.log('MARS_STATS', JSON.stringify({
    pieces: window.__papercraft.pieces,
    cards: window.__papercraft.cards(),
    clips: window.__papercraft.clips().length,
    buildMs: Math.round(window.__papercraft.buildMs),
  }));
}
