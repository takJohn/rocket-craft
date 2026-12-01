// Rocket Craft — A 3D pop-up papercraft rocket lander built with Three.js and the Papercraft kit.
//
// PAPER SPEC:
// BRIEF      Retro-storybook desert mesa rocket-testing range ("Rocket Craft"), inspired by the GBC Rocket Boy game.
//            Pilot a 3D cardstock rocket from Launch Pad A across canyon mesas, radar towers, and desert winds to
//            land safely upright on 3 escalating landing pads.
// SUBJECT    Sun-baked terracotta & cream desert spaceport pop-up diorama; vermilion-and-cream cardstock rocket hero.
// STOCK      Warm cream cardstock (#f7f0e2), matte dead-flat finish, quiet fibre, kraft accents.
// PALETTE    Ground #e4cfa8, washes #d6b685 / #c8b496, road #c9b89c, lead terracotta #c85a38 / rust #b83c2b / sienna #9e462d,
//            accents retro teal #3b8686 & mustard gold #e3a83c, sage cactus #6e8554, cream #f5ebd6, ink #362118, shadow #8d4e2d.
// LIGHT      Clear desert day (warm side key, soft frontal fill, terracotta-amber shadow leak, warm sandstone far haze).
//            Toggleable to Golden Hour and Dusk with matching desert haze.
// LENS       26 deg FOV, 46 deg pitch, tilt-shift focus band tracking the rocket, big blurred foreground rocks at bottom edge.
// GROUND     Sandstone desert floor, curving service road bending twice, painted tarmac pads, gravel drifts. No water.
// LAYOUT     Launch Pad A [-14, 4] + gantry, Control Tower [-10, -12], Pad 1 [12, 2], Pad 2 [16, -13] (elevated),
//            Pad 3 [-2, -20] (high spire deck), nested terracotta mesa sails along far edges, desert cacti & boulder groups.
// MOTION     Hinge rise on startup, real-time 3D rocket flight (thrust, tilt, gravity, wind), rotating radar, leaning windsocks,
//            fluttering paper flame & drifting cardstock puff discs.
// LIFE       Desert dust motes, gliding paper desert hawks, refinery steam puffs.
// SOUND      Soft cardstock flaps on diorama fold/unfold, takeoff, touchdown, and crash.

import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, crossCard, layeredCard, prismFold, platform } from 'papercraft/lib/paperkit-3d.js';
import { createLife } from 'papercraft/lib/paper-life.js';
import { createHarness, MOODS } from './harness.js';

// ---- 1. Palette (Crisp Summer Morning Coastal Launch Range) ----------------------------------------------------------
const C = {
  ground: '#bdd69e',
  washA: '#aad090',
  washB: '#a4c8a6',
  washWarm: '#cde2a8',
  road: '#dde4e8',
  roadEdge: '#b7c7bd',
  tarmac: '#b0bec7',
  tarmacDark: '#8798a6',
  terra: '#4696c8',
  rust: '#e24b3f',
  sienna: '#6e948c',
  ochre: '#8fb49f',
  rose: '#7ea69c',
  teal: '#389e92',
  tealDark: '#266f70',
  gold: '#f2c138',
  cactus: '#5aa062',
  scrub: '#72b66c',
  cream: '#f7fafc',
  kraft: '#c8d4dc',
  stone: '#b8c4c9',
  ink: '#243546',
  glow: '#ffd25a',
};

const SUMMER_MOODS = {
  ...MOODS,
  morning: {
    key: '#fff7eb',
    ki: 3.15,
    dir: [-0.72, 0.72, 0.45],
    fill: '#b8d8f2',
    fi: 1.05,
    sky: '#d6eeff',
    skyG: '#9cc29a',
    si: 0.65,
    leak: '#5d7e9e',
    wrap: 0.32,
    post: {
      exposure: 0.87,
      tint: [0.99, 1.0, 1.035],
      saturation: 1.04,
      greenPull: 0.08,
      haze: '#c6e2f0',
      hazeStart: 40,
      hazeEnd: 108,
      hazeAmount: 0.22,
      shadowTint: '#3b5878',
      vignette: 0.02,
    },
  },
  afternoon: {
    key: '#fff0d8',
    ki: 3.3,
    dir: [-0.6, 0.82, 0.45],
    fill: '#c8e0f0',
    fi: 0.95,
    sky: '#e0f2ff',
    skyG: '#a5c496',
    si: 0.55,
    leak: '#668296',
    wrap: 0.3,
    post: {
      exposure: 0.86,
      tint: [1.0, 1.0, 1.02],
      saturation: 1.02,
      greenPull: 0.1,
      haze: '#cde2eb',
      hazeStart: 40,
      hazeEnd: 105,
      hazeAmount: 0.22,
      shadowTint: '#445c70',
      vignette: 0.025,
    },
  },
  golden: {
    ...MOODS.golden,
    leak: '#7c5d68',
    post: { ...MOODS.golden.post, haze: '#e6c8a8', shadowTint: '#4f3a4a', greenPull: 0.15 },
  },
};

// ---- 2. Missions & Pads ----------------------------------------------------------------------------------------------
const LAUNCH_PAD = { x: -14, z: 4, r: 3.4, y: 0.45, shape: 'circle', name: 'Launch Pad A' };

const MISSIONS = [
  {
    id: 0,
    code: 'PAD 1',
    name: 'Pad 1: Meadow Field',
    desc: 'Calm summer morning air. Lift off and touch down gently on Pad 01.',
    pad: { x: 12, z: 2, r: 3.6, y: 0.35, shape: 'circle', name: 'Pad 1' },
    wind: [0, 0],
    windLabel: 'CALM',
    fuel: 100,
  },
  {
    id: 1,
    code: 'PAD 2',
    name: 'Pad 2: Ridge Deck',
    desc: 'Elevated deck among the coastal hills. Watch the light morning breeze.',
    pad: { x: 15.5, z: -12.5, r: 3.1, hw: 3.1 * 0.96, y: 2.6, shape: 'box', name: 'Pad 2' },
    wind: [1.35, -0.35],
    windLabel: 'E 4 kt',
    fuel: 100,
  },
  {
    id: 2,
    code: 'PAD 3',
    name: 'Pad 3: Lookout Summit',
    desc: 'High landing platform past the radar tower. Brisk coastal gusts!',
    pad: { x: -2.5, z: -18.5, r: 2.8, hw: 2.8 * 0.96, y: 4.1, shape: 'box', name: 'Pad 3' },
    wind: [-2.1, 0.85],
    windLabel: 'WSW 7 kt',
    fuel: 110,
  },
];

const ALL_PADS = [
  { ...LAUNCH_PAD, kind: 'launch', padIdx: -1 },
  ...MISSIONS.map((m, i) => ({ ...m.pad, kind: 'pad', padIdx: i })),
];

// ---- 3. Harness Setup ------------------------------------------------------------------------------------------------
const H = createHarness({
  ground: C.ground,
  stock: '#f4f8fa',
  view: { pitch: 46, dist: 64, target: [0, 2.0, -5] },
  bounds: { x0: -68, x1: 68, z0: -68, z1: 42 },
  light: { key: '#fff7eb', fill: '#b8d8f2', sky: '#d6eeff', skyG: '#9cc29a', leak: '#5d7e9e' },
  lens: {
    exposure: 0.87,
    tint: [0.99, 1.0, 1.035],
    saturation: 1.04,
    greenPull: 0.08,
    haze: '#c6e2f0',
    hazeStart: 40,
    hazeEnd: 108,
    hazeAmount: 0.22,
    shadowTint: '#3b5878',
    vignette: 0.02,
  },
  moods: SUMMER_MOODS,
  mood: 'morning',
  play: false,
  roam: true,
  crossTurn: 26,
  subject: [0, -3],
});

const popup = (pts, paint, o = {}) => H.popup(pts, paint, o);
const D = P2.draw2;

// Curving desert service road bending twice across the range
const roadLine = P2.pathLine([
  [-38, 18],
  [-22, 11],
  [-14, 4],
  [-4, 7.5],
  [5, 1.5],
  [12, 2],
  [24, -4],
  [38, -14],
], 48);

const branchLine = P2.pathLine([
  [-4, 7.5],
  [-8, -2],
  [-10, -11],
  [-2.5, -18.5],
  [15.5, -12.5],
], 36);

// ---- 4. Printed Ground Sheet -----------------------------------------------------------------------------------------
H.printGround(({ g, ppu, X, Z, rnd, washes, torn, bandOf, line, drifts }) => {
  washes([C.washA, C.washWarm, C.washB, C.washA, C.washWarm]);

  // Subtle desert strata patches (torn warm sandstone panels)
  const patches = [
    [-26, -18, 16, 11, 0.25, C.washWarm],
    [26, 10, 15, 10, -0.3, C.washA],
    [4, -30, 20, 11, 0.15, C.washB],
    [-20, 16, 14, 9, -0.2, C.washA],
  ];
  for (const [px, pz, pw, pd, pa, col] of patches) {
    const ca = Math.cos(pa), sa = Math.sin(pa);
    const pts = [[-pw / 2, -pd / 2], [pw / 2, -pd / 2], [pw / 2, pd / 2], [-pw / 2, pd / 2]]
      .map(([u, v]) => [px + u * ca - v * sa, pz + u * sa + v * ca]);
    torn(pts, P2.rgba(col, 0.55));
  }

  // Service roads: torn dusty shoulder + lighter road surface + dashed cream centerline
  torn(bandOf(roadLine.pts, 1.85), P2.rgba(C.roadEdge, 0.5));
  torn(bandOf(roadLine.pts, 1.35), C.road);
  g.save();
  g.setLineDash([0.85 * ppu, 0.85 * ppu]);
  line(roadLine.pts, 0.16, P2.rgba(C.cream, 0.72));
  g.restore();

  torn(bandOf(branchLine.pts, 1.2), P2.rgba(C.roadEdge, 0.4));
  torn(bandOf(branchLine.pts, 0.88), P2.shade(C.road, 0.05));

  // Helper to paint a tarmac apron with concentric pad markings on the ground
  const paintApron = (cx, cz, r, label, accent) => {
    const circlePts = (rad, n = 28) => Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2;
      const wob = 1 + 0.025 * Math.sin(a * 5 + cx);
      return [cx + Math.cos(a) * rad * wob, cz + Math.sin(a) * rad * wob];
    });
    torn(circlePts(r * 1.32), P2.rgba(C.roadEdge, 0.55));
    torn(circlePts(r * 1.12), C.tarmac);

    g.save();
    g.translate(X(cx), Z(cz));
    // Outer ring
    g.strokeStyle = C.cream;
    g.lineWidth = 0.24 * ppu;
    g.beginPath();
    g.arc(0, 0, r * 0.92 * ppu, 0, Math.PI * 2);
    g.stroke();

    // Accent dashed inner ring
    g.strokeStyle = accent;
    g.lineWidth = 0.22 * ppu;
    g.setLineDash([0.65 * ppu, 0.45 * ppu]);
    g.beginPath();
    g.arc(0, 0, r * 0.64 * ppu, 0, Math.PI * 2);
    g.stroke();
    g.setLineDash([]);

    // Scorch center + stencil label
    g.fillStyle = P2.rgba(C.tarmacDark, 0.55);
    g.beginPath();
    g.arc(0, 0, r * 0.44 * ppu, 0, Math.PI * 2);
    g.fill();

    g.fillStyle = C.cream;
    g.font = `700 ${Math.round(r * 0.34 * ppu)}px "Courier New", monospace`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(label, 0, 0);
    g.restore();
  };

  paintApron(LAUNCH_PAD.x, LAUNCH_PAD.z, LAUNCH_PAD.r, 'LAUNCH', C.gold);
  paintApron(MISSIONS[0].pad.x, MISSIONS[0].pad.z, MISSIONS[0].pad.r, '01', C.teal);
  paintApron(MISSIONS[1].pad.x, MISSIONS[1].pad.z, MISSIONS[1].pad.r * 1.05, '', C.terra);
  paintApron(MISSIONS[2].pad.x, MISSIONS[2].pad.z, MISSIONS[2].pad.r * 1.05, '', C.terra);

  // Desert pebbles, gravel ticks, and wind-blown sand ripples
  drifts((x, y) => {
    const r = rnd();
    if (r < 0.6) {
      g.strokeStyle = P2.rgba(C.roadEdge, 0.42);
      g.lineWidth = 1.4;
      g.beginPath();
      g.moveTo(x - 4, y);
      g.quadraticCurveTo(x, y - 1.5, x + 5 + rnd() * 4, y + 0.5);
      g.stroke();
    } else {
      g.fillStyle = r < 0.82 ? P2.rgba(C.sienna, 0.36) : P2.rgba(C.cream, 0.55);
      g.beginPath();
      g.ellipse(x, y, 2.2 + rnd() * 2, 1.3 + rnd() * 1.2, rnd() * 3, 0, Math.PI * 2);
      g.fill();
    }
  });
});

// ---- 5. Layered Cardstock Piece Recipes ------------------------------------------------------------------------------
const rnd = P2.rng(404);
const between = (a, b) => a + rnd() * (b - a);

// Layered desert mesa sail (nested hills/buttes)
function mesaOutline(w, h, flatTop = 0.46) {
  const pts = [[-w / 2, 0], [w / 2, 0]];
  const hw = w / 2, tw = hw * flatTop;
  pts.push([hw * 0.84, h * 0.36]);
  pts.push([tw * 1.15, h * 0.88]);
  pts.push([tw * 0.88, h]);
  pts.push([0, h * 0.97]);
  pts.push([-tw * 0.92, h * 0.99]);
  pts.push([-tw * 1.18, h * 0.82]);
  pts.push([-hw * 0.82, h * 0.34]);
  return P2.roughen(pts, rnd);
}

function paintMesa(baseCol) {
  return (P) => {
    const { box, g } = P;
    P.gradient(P2.shade(baseCol, 0.14), P2.shade(baseCol, -0.18), 0.35);
    // Horizontal terracotta strata bands
    P.draw(() => {
      const bands = [
        [0.18, 0.12, P2.shade(baseCol, -0.22)],
        [0.44, 0.11, P2.shade(baseCol, 0.16)],
        [0.68, 0.10, P2.shade(baseCol, -0.26)],
        [0.86, 0.12, P2.shade(baseCol, 0.22)],
      ];
      for (const [ry, rh, col] of bands) {
        g.fillStyle = P2.rgba(col, 0.62);
        g.fillRect(box.x0 - 1, box.y0 + box.h * ry, box.w + 2, box.h * rh);
      }
    });
    P.marks('hatch', { color: P2.shade(baseCol, -0.35), alpha: 0.25, size: 0.08, angle: 0.12 });
    P.innerShade(C.ink, { alpha: 0.34, blurPx: 9 });
  };
}

// Summer morning tree (chunky lobed broadleaf crown on a sturdy trunk)
function saguaroPiece(scale = 1) {
  const h = between(4.8, 6.8) * scale;
  const w = h * between(0.72, 0.84);
  const pts = P2.fromDrawing((g) => {
    D.rect(g, -0.14, 0, 0.28, 0.52, 0.06);
    D.ell(g, 0, 0.92, 0.44, 0.40);
    D.ell(g, -0.28, 0.80, 0.26, 0.24);
    D.ell(g, 0.28, 0.82, 0.26, 0.24);
    D.ell(g, 0, 1.18, 0.28, 0.22);
  }, { w: 1.25, h: 1.48, name: 'summer-tree' }).map(([x, y]) => [x * w * 0.9, y * h * 0.72]);

  const col = [C.cactus, C.scrub, '#4f9968'][Math.floor(rnd() * 3)];
  const paint = (P) => {
    const { box, g } = P;
    P.gradient(P2.shade(col, 0.16), P2.shade(col, -0.16), 0.35);
    P.marks('scallop', { color: P2.shade(col, -0.28), alpha: 0.42, size: 0.14 });
    // Sturdy wood trunk at the base + sunny blossom dots in the crown
    P.draw(() => {
      g.fillStyle = '#8b6a52';
      g.fillRect(box.x0 + box.w * 0.36, box.y0, box.w * 0.28, box.h * 0.28);
      g.fillStyle = C.cream;
      for (let i = 0; i < 6; i++) {
        const bx = box.x0 + box.w * (0.24 + (i % 3) * 0.24 + (i > 2 ? 0.05 : 0));
        const by = box.y0 + box.h * (0.52 + Math.floor(i / 3) * 0.22);
        g.beginPath();
        g.arc(bx, by, box.w * 0.04, 0, Math.PI * 2);
        g.fill();
      }
    });
    P.innerShade(C.ink, { alpha: 0.26, blurPx: 6 });
  };
  return [P2.roughen(pts, rnd), paint];
}

// Desert scrub / agave bush
function scrubPiece(w = between(2.8, 4.4)) {
  const pts = P2.roughen(P2.shape.mound(rnd, { w, h: w * 0.54, lobes: 7, depth: 0.24 }), rnd);
  const base = rnd() < 0.5 ? C.scrub : C.cactus;
  const paint = (P) => {
    const { box, g } = P;
    P.gradient(P2.shade(base, 0.15), P2.shade(base, -0.2), 0.45);
    P.marks('scallop', { color: P2.shade(base, -0.32), alpha: 0.45, size: 0.14 });
    P.draw(() => {
      g.fillStyle = C.gold;
      for (let i = 0; i < 4; i++) {
        g.beginPath();
        g.arc(box.x0 + box.w * (0.24 + i * 0.18), box.y0 + box.h * (0.55 + (i % 2) * 0.16), box.w * 0.045, 0, Math.PI * 2);
        g.fill();
      }
    });
    P.innerShade(C.ink, { alpha: 0.3, blurPx: 6 });
  };
  return [pts, paint];
}

// Terracotta canyon boulder
function boulderPiece(w = between(3.2, 5.4), hRatio = between(0.5, 0.72)) {
  const pts = P2.roughen(P2.shape.mound(rnd, { w, h: w * hRatio, lobes: 4, depth: 0.12 }), rnd);
  const col = [C.stone, C.ochre, C.rose][Math.floor(rnd() * 3)];
  const paint = (P) => {
    const { box, g } = P;
    P.gradient(P2.shade(col, 0.16), P2.shade(col, -0.2), 0.38);
    // Facet shadow plane
    P.draw(() => {
      g.fillStyle = P2.rgba(P2.shade(col, -0.28), 0.48);
      g.beginPath();
      g.moveTo(box.x0 + box.w * 0.52, box.y0);
      g.lineTo(box.x0 + box.w, box.y0);
      g.lineTo(box.x0 + box.w * 0.85, box.y0 + box.h * 0.85);
      g.lineTo(box.x0 + box.w * 0.46, box.y0 + box.h * 0.92);
      g.closePath();
      g.fill();
    });
    P.marks('dot', { color: C.cream, alpha: 0.32, size: 0.03, density: 0.35 });
    P.innerShade(C.ink, { alpha: 0.35, blurPx: 7 });
  };
  return [pts, paint];
}

// Fuel barrel / cargo crate prop
function barrelPiece() {
  const pts = P2.fromDrawing((g) => {
    D.rect(g, -0.45, 0, 0.9, 1.15, 0.12);
  }, { w: 1.0, h: 1.2, name: 'barrel' }).map(([x, y]) => [x * 1.9, y * 1.9]);
  const col = rnd() < 0.5 ? C.teal : C.terra;
  const paint = (P) => {
    const { box, g } = P;
    P.gradient(P2.shade(col, 0.14), P2.shade(col, -0.2), 0.35);
    P.draw(() => {
      g.fillStyle = C.cream;
      g.fillRect(box.x0 - 1, box.y0 + box.h * 0.42, box.w + 2, box.h * 0.18);
      g.fillStyle = P2.shade(col, -0.35);
      g.fillRect(box.x0 - 1, box.y0 + box.h * 0.18, box.w + 2, box.h * 0.06);
      g.fillRect(box.x0 - 1, box.y0 + box.h * 0.76, box.w + 2, box.h * 0.06);
    });
    P.innerShade(C.ink, { alpha: 0.35, blurPx: 5 });
  };
  return [P2.roughen(pts, rnd), paint];
}

// Warning sign ("PAD", chevron)
function signPiece() {
  const pts = P2.fromDrawing((g) => {
    D.rect(g, -0.1, 0, 0.2, 1.35, 0.04);
    D.rect(g, -0.68, 0.72, 1.36, 0.68, 0.08);
  }, { w: 1.5, h: 1.45, name: 'sign' }).map(([x, y]) => [x * 2.1, y * 2.1]);
  const paint = (P) => {
    const { box, g } = P;
    P.fill(C.kraft);
    P.draw(() => {
      g.fillStyle = C.gold;
      g.fillRect(box.x0 + box.w * 0.08, box.y0 + box.h * 0.52, box.w * 0.84, box.h * 0.44);
      g.fillStyle = C.ink;
      g.fillRect(box.x0 + box.w * 0.18, box.y0 + box.h * 0.68, box.w * 0.64, box.h * 0.07);
      g.fillRect(box.x0 + box.w * 0.18, box.y0 + box.h * 0.80, box.w * 0.42, box.h * 0.06);
    });
    P.innerShade(C.ink, { alpha: 0.3, blurPx: 4 });
  };
  return [pts, paint];
}

// ---- 6. Landmarks & Collidable Obstacles -----------------------------------------------------------------------------
const obstacles = []; // { x, z, r, h, name }

// Pad deck top painter (painted concentric landing target on elevated platforms)
function padDeckPaint(code, accent) {
  return (P) => {
    const { box, g } = P;
    P.fill(C.tarmac);
    P.marks('dot', { color: C.tarmacDark, alpha: 0.3, size: 0.025, density: 0.4 });
    P.draw(() => {
      const cx = box.x0 + box.w / 2, cy = box.y0 + box.h / 2;
      const rad = Math.min(box.w, box.h) * 0.42;
      // Hazard border band
      g.strokeStyle = C.gold;
      g.lineWidth = rad * 0.16;
      g.strokeRect(box.x0 + rad * 0.14, box.y0 + rad * 0.14, box.w - rad * 0.28, box.h - rad * 0.28);
      // Concentric target circle
      g.strokeStyle = C.cream;
      g.lineWidth = rad * 0.12;
      g.beginPath();
      g.arc(cx, cy, rad * 0.84, 0, Math.PI * 2);
      g.stroke();
      g.strokeStyle = accent;
      g.lineWidth = rad * 0.1;
      g.beginPath();
      g.arc(cx, cy, rad * 0.52, 0, Math.PI * 2);
      g.stroke();
      g.save();
      g.translate(cx, cy);
      g.scale(1, -1);
      g.fillStyle = C.cream;
      g.font = `700 ${Math.round(rad * 0.52)}px "Courier New", monospace`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(code, 0, 0);
      g.restore();
    });
    P.innerShade(C.ink, { alpha: 0.32, blurPx: 6 });
  };
}

// Launch Pad A low plinth
const launchPlinth = prismFold(P2.shape.ngon(8, LAUNCH_PAD.r), {
  h: LAUNCH_PAD.y,
  roof: 'flat',
  center: true,
  paper: H.paper,
  seed: 10,
  paints: {
    wall: (P) => {
      P.fill(C.gold);
      P.marks('stripe', { color: C.ink, alpha: 0.72, size: 0.22, angle: 0.65 });
      P.innerShade(C.ink, { alpha: 0.35, blurPx: 4 });
    },
    roof: padDeckPaint('A', C.gold),
  },
  print: H.cardOpts(LAUNCH_PAD.x, LAUNCH_PAD.z),
});
popup(null, null, { node: launchPlinth, x: LAUNCH_PAD.x, z: LAUNCH_PAD.z, height: LAUNCH_PAD.y, level: true });

// Launch Gantry Tower next to Launch Pad A
const gantryPos = { x: LAUNCH_PAD.x - 4.4, z: LAUNCH_PAD.z - 1.2 };
const gantry = prismFold([[-1.1, -1.1], [1.1, -1.1], [1.1, 1.1], [-1.1, 1.1]], {
  h: 9.2,
  roof: 'flat',
  center: true,
  paper: H.paper,
  seed: 11,
  paints: {
    wall: (P) => {
      const { box, g } = P;
      P.fill(C.rust);
      P.draw(() => {
        // Printed girder cross-bracing
        g.strokeStyle = C.cream;
        g.lineWidth = box.w * 0.08;
        const tiers = 5;
        for (let i = 0; i < tiers; i++) {
          const y0 = box.y0 + (i / tiers) * box.h;
          const y1 = box.y0 + ((i + 1) / tiers) * box.h;
          g.strokeRect(box.x0 + box.w * 0.12, y0, box.w * 0.76, y1 - y0);
          g.beginPath();
          g.moveTo(box.x0 + box.w * 0.12, y0);
          g.lineTo(box.x0 + box.w * 0.88, y1);
          g.moveTo(box.x0 + box.w * 0.88, y0);
          g.lineTo(box.x0 + box.w * 0.12, y1);
          g.stroke();
        }
      });
      P.innerShade(C.ink, { alpha: 0.35, blurPx: 5 });
    },
    roof: (P) => { P.fill(C.tarmacDark); P.innerShade(C.ink, { alpha: 0.4, blurPx: 4 }); },
  },
  print: H.cardOpts(gantryPos.x, gantryPos.z),
});
popup(null, null, { node: gantry, x: gantryPos.x, z: gantryPos.z, height: 9.2 });
obstacles.push({ x: gantryPos.x, z: gantryPos.z, r: 1.5, h: 9.5, name: 'Launch Gantry' });

// Mission Control Tower (stepped folded prism + glowing windows + rotating radar dish)
const towerPos = { x: -10.5, z: -11.5 };
const controlTower = prismFold([[-2.4, -2.0], [2.4, -2.0], [2.4, 2.0], [-2.4, 2.0]], {
  h: 6.4,
  roof: 'flat',
  center: true,
  paper: H.paper,
  seed: 22,
  paints: {
    wall: (P) => {
      const { box, g } = P;
      P.gradient(C.cream, P2.shade(C.cream, -0.14), 0.4);
      P.draw(() => {
        // Teal accent band
        g.fillStyle = C.teal;
        g.fillRect(box.x0 - 1, box.y0 + box.h * 0.44, box.w + 2, box.h * 0.14);
        // Observation windows (warm glowing amber)
        g.fillStyle = C.ink;
        g.fillRect(box.x0 + box.w * 0.12, box.y0 + box.h * 0.66, box.w * 0.76, box.h * 0.22);
        g.fillStyle = C.glow;
        for (let i = 0; i < 3; i++) {
          g.fillRect(box.x0 + box.w * (0.16 + i * 0.24), box.y0 + box.h * 0.70, box.w * 0.18, box.h * 0.14);
        }
        // Ground door
        g.fillStyle = C.terra;
        g.fillRect(box.x0 + box.w * 0.38, box.y0, box.w * 0.24, box.h * 0.3);
      });
      P.innerShade(C.ink, { alpha: 0.3, blurPx: 6 });
    },
    roof: (P) => {
      P.fill(C.teal);
      P.marks('grid', { color: C.cream, alpha: 0.28, size: 0.18 });
      P.innerShade(C.ink, { alpha: 0.35, blurPx: 5 });
    },
  },
  print: H.cardOpts(towerPos.x, towerPos.z),
});
popup(null, null, { node: controlTower, x: towerPos.x, z: towerPos.z, height: 6.4 });
H.glowing(controlTower);
H.lamp(towerPos.x, 5.2, towerPos.z + 2.4, 0.9);
obstacles.push({ x: towerPos.x, z: towerPos.z, r: 2.8, h: 7.4, name: 'Control Tower' });

// Rotating cardstock radar dish atop Control Tower
const radarPivot = new THREE.Group();
radarPivot.position.set(towerPos.x, 6.45, towerPos.z);
H.scene.add(radarPivot);
const radarDishPts = P2.fromDrawing((g) => {
  D.rect(g, -0.1, 0, 0.2, 0.9, 0.04);
  D.ell(g, 0, 1.25, 0.78, 0.62);
}, { w: 1.7, h: 1.95, name: 'radar' }).map(([x, y]) => [x * 1.4, y * 1.4]);
const radarCard = makeCard(radarDishPts, {
  paper: H.paper,
  seed: 23,
  paint: (P) => {
    const { box, g } = P;
    P.fill(C.cream);
    P.draw(() => {
      g.strokeStyle = C.terra;
      g.lineWidth = box.w * 0.08;
      g.beginPath();
      g.arc(box.x0 + box.w * 0.5, box.y0 + box.h * 0.64, box.w * 0.32, 0, Math.PI * 2);
      g.stroke();
      g.fillStyle = C.teal;
      g.beginPath();
      g.arc(box.x0 + box.w * 0.5, box.y0 + box.h * 0.64, box.w * 0.12, 0, Math.PI * 2);
      g.fill();
    });
    P.innerShade(C.ink, { alpha: 0.3, blurPx: 5 });
  },
});
radarPivot.add(radarCard);

// Twin Fuel Silos near Mission Control
for (const [sx, sz, seed] of [[-16.2, -9.2, 30], [-18.8, -6.4, 31]]) {
  const silo = prismFold(P2.shape.ngon(10, 1.45), {
    h: 5.0,
    roof: 'pyramid',
    roofH: 1.1,
    center: true,
    paper: H.paper,
    seed,
    paints: {
      wall: (P) => {
        const { box, g } = P;
        P.gradient(C.cream, P2.shade(C.cream, -0.12), 0.4);
        P.draw(() => {
          g.fillStyle = C.terra;
          g.fillRect(box.x0 - 1, box.y0 + box.h * 0.68, box.w + 2, box.h * 0.16);
          g.fillStyle = C.teal;
          g.fillRect(box.x0 - 1, box.y0 + box.h * 0.16, box.w + 2, box.h * 0.12);
        });
        P.marks('dot', { color: C.ink, alpha: 0.3, size: 0.03, density: 0.3 });
        P.innerShade(C.ink, { alpha: 0.28, blurPx: 5 });
      },
      roof: (P) => { P.fill(C.teal); P.innerShade(C.ink, { alpha: 0.3, blurPx: 4 }); },
    },
    print: H.cardOpts(sx, sz),
  });
  popup(null, null, { node: silo, x: sx, z: sz, height: 6.1 });
  obstacles.push({ x: sx, z: sz, r: 1.7, h: 6.2, name: 'Fuel Silo' });
}

// Target Landing Pads: Pad 1 (low plinth), Pad 2 & Pad 3 (open built platforms on posts!)
const pad1Plinth = prismFold(P2.shape.ngon(8, MISSIONS[0].pad.r), {
  h: MISSIONS[0].pad.y,
  roof: 'flat',
  center: true,
  paper: H.paper,
  seed: 41,
  paints: {
    wall: (P) => { P.fill(C.teal); P.marks('stripe', { color: C.cream, alpha: 0.5, size: 0.22, angle: 0.5 }); },
    roof: padDeckPaint('01', C.teal),
  },
  print: H.cardOpts(MISSIONS[0].pad.x, MISSIONS[0].pad.z),
});
popup(null, null, { node: pad1Plinth, x: MISSIONS[0].pad.x, z: MISSIONS[0].pad.z, height: MISSIONS[0].pad.y, level: true });

const buildElevatedPad = (m, seed) => {
  const w = m.pad.hw * 2;
  const plat = platform({
    w,
    d: w,
    h: m.pad.y,
    paper: H.paper,
    seed,
    paints: {
      deck: padDeckPaint(m.code.replace('PAD ', '0'), C.terra),
      post: (P) => {
        P.fill(C.sienna);
        P.marks('stripe', { color: C.gold, alpha: 0.45, size: 0.16, angle: 0.4 });
        P.innerShade(C.ink, { alpha: 0.35, blurPx: 4 });
      },
    },
    print: H.cardOpts(m.pad.x, m.pad.z),
  });
  // platform() places its front face at z=0 and extends its deck from z=0 to z=-d,
  // so shift by +w/2 to center the deck directly over (m.pad.x, m.pad.z).
  popup(null, null, { node: plat, x: m.pad.x, z: m.pad.z + w / 2, height: m.pad.y, level: true });
};
buildElevatedPad(MISSIONS[1], 42);
buildElevatedPad(MISSIONS[2], 43);

// Pulsing cardstock target chevron marker that floats gently over the active target pad
const beaconGroup = new THREE.Group();
H.scene.add(beaconGroup);
const chevronPts = [[-1.1, 1.4], [0, 0], [1.1, 1.4], [0.55, 1.4], [0, 0.72], [-0.55, 1.4]];
const beaconCard = crossCard(chevronPts, {
  paper: H.paper,
  seed: 55,
  paint: (P) => {
    P.fill(C.gold);
    P.marks('stripe', { color: C.rust, alpha: 0.45, size: 0.16, angle: 0.7 });
    P.innerShade(C.ink, { alpha: 0.25, blurPx: 4 });
  },
});
beaconGroup.add(beaconCard);
H.glowing(beaconGroup);

// ---- 7. Canyon Mesas, Windsocks & Desert Fill ------------------------------------------------------------------------
// Nested terracotta mesa sails framing the back and sides
const mesaStacks = [
  [-32, -30, [[26, 15, C.sienna, 0], [21, 11.5, C.terra, 3.2], [16, 8.2, C.ochre, 6.2]]],
  [2, -34, [[28, 16, C.sienna, 0], [22, 12.2, C.rose, 3.5], [16, 8.6, C.ochre, 6.5]]],
  [34, -26, [[24, 14.5, C.sienna, 0], [19, 10.8, C.terra, 3.0], [14, 7.6, C.ochre, 5.8]]],
  [-38, -4, [[18, 11, C.rose, 0], [13, 7.8, C.ochre, 2.8]]],
  [36, 4, [[19, 11.5, C.terra, 0], [14, 8.0, C.ochre, 2.8]]],
];
for (const [mx, mz, layers] of mesaStacks) {
  H.stack(mx, mz, layers.map(([w, h, col, d]) => ({ pts: mesaOutline(w, h), paint: paintMesa(col), d })));
}

// Mid-field canyon spires (obstacles to navigate around on Mission 2 & 3!)
const spires = [
  { x: 4.5, z: -8.5, w: 4.2, h: 9.2 },
  { x: -7.5, z: -2.0, w: 3.6, h: 7.4 },
  { x: 8.5, z: -18.5, w: 4.4, h: 10.2 },
];
for (const sp of spires) {
  popup(mesaOutline(sp.w, sp.h, 0.32), paintMesa(C.terra), { x: sp.x, z: sp.z, cross: true });
  obstacles.push({ x: sp.x, z: sp.z, r: sp.w * 0.42, h: sp.h * 0.92, name: 'Canyon Spire' });
}

// Animated Windsocks (near Launch Pad & Pad 2)
const windsocks = [];
for (const [wx, wz] of [[-9.5, 5.8], [10.8, -11.2]]) {
  const polePts = [[-0.08, 0], [0.08, 0], [0.08, 3.4], [-0.08, 3.4]];
  popup(polePts, (P) => { P.fill(C.cream); P.innerShade(C.ink, { alpha: 0.3, blurPx: 3 }); }, { x: wx, z: wz });
  const sockPivot = new THREE.Group();
  sockPivot.position.set(wx, 3.1, wz);
  H.scene.add(sockPivot);
  const sockPts = [[0, -0.32], [1.65, -0.18], [1.65, 0.18], [0, 0.32]];
  const sockCard = makeCard(sockPts, {
    paper: H.paper,
    seed: 60 + Math.round(wx),
    paint: (P) => {
      P.fill(C.rust);
      P.marks('stripe', { color: C.cream, alpha: 0.85, size: 0.24, angle: Math.PI / 2 });
      P.innerShade(C.ink, { alpha: 0.28, blurPx: 3 });
    },
  });
  sockPivot.add(sockCard);
  windsocks.push(sockPivot);
}

// Clear-zone helper so desert props never clutter pads, roads, or landmarks
const isClear = (x, z) => {
  if (Math.hypot(x - LAUNCH_PAD.x, z - LAUNCH_PAD.z) < LAUNCH_PAD.r + 3.2) return false;
  for (const m of MISSIONS) {
    if (Math.hypot(x - m.pad.x, z - m.pad.z) < m.pad.r + 3.0) return false;
  }
  for (const ob of obstacles) {
    if (Math.hypot(x - ob.x, z - ob.z) < ob.r + 2.6) return false;
  }
  if (roadLine.dist(x, z) < 2.6 || branchLine.dist(x, z) < 2.1) return false;
  return true;
};

// Hand-placed desert groups (cacti, boulders, scrub, barrels, signs)
const propClusters = [
  [-18, 8], [-6, 10], [4, 9], [19, 8], [24, -2],
  [24, -15], [14, -23], [-14, -21], [-22, -14], [-24, 1],
  [1, -2], [8, -4], [-3, -12], [20, 14], [-11, 15],
  [6, 16], [-26, 12], [26, 12], [-28, -19], [25, -22],
];
for (const [cx, cz] of propClusters) {
  const count = 3 + Math.floor(rnd() * 3);
  for (let i = 0; i < count; i++) {
    const px = cx + between(-3.8, 3.8);
    const pz = cz + between(-3.4, 3.4);
    if (!isClear(px, pz)) continue;
    const roll = rnd();
    if (roll < 0.34) {
      const [pts, paint] = saguaroPiece(between(0.85, 1.15));
      popup(pts, paint, { x: px, z: pz, cross: true });
    } else if (roll < 0.66) {
      const [pts, paint] = boulderPiece();
      popup(pts, paint, { x: px, z: pz, cross: 'half' });
    } else if (roll < 0.86) {
      const [pts, paint] = scrubPiece();
      popup(pts, paint, { x: px, z: pz });
    } else if (roll < 0.94) {
      const [pts, paint] = barrelPiece();
      popup(pts, paint, { x: px, z: pz });
    } else {
      const [pts, paint] = signPiece();
      popup(pts, paint, { x: px, z: pz });
    }
  }
}

// Big blurred foreground canyon boulders & cacti overlapping the bottom edge (miniature scale cue!)
for (const [fx, fz, w] of [[-24, 21, 7.2], [-8, 23, 6.4], [11, 22, 7.6], [26, 20, 6.8]]) {
  const [pts, paint] = boulderPiece(w, 0.68);
  popup(pts, paint, { x: fx, z: fz });
}
for (const [fx, fz] of [[-16, 22], [19, 21]]) {
  const [pts, paint] = saguaroPiece(1.25);
  popup(pts, paint, { x: fx, z: fz, cross: true });
}

// ---- 8. The 3D Papercraft Rocket (Hero) ------------------------------------------------------------------------------
function buildRocket() {
  const root = new THREE.Group();
  root.name = 'rocket';
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // Rocket height ~ 4.0 units (hero scale)
  const hullPts = P2.fromDrawing((g) => {
    // Nosecone + cylindrical body + base nozzle + swept side fins
    D.poly(g, [[0, 1.95], [0.42, 1.32], [0.44, 0.32], [-0.44, 0.32], [-0.42, 1.32]]);
    // Left & right chunky swept fins
    D.poly(g, [[-0.4, 0.72], [-0.88, 0.2], [-0.82, 0.0], [-0.36, 0.28]]);
    D.poly(g, [[0.4, 0.72], [0.88, 0.2], [0.82, 0.0], [0.36, 0.28]]);
    // Nozzle bell
    D.poly(g, [[-0.24, 0.34], [0.24, 0.34], [0.3, 0.14], [-0.3, 0.14]]);
  }, { w: 1.9, h: 2.05, name: 'rocket-hull' }).map(([x, y]) => [x * 2.0, y * 2.0]);

  const paintHull = (showWindow) => (P) => {
    const { box, g } = P;
    P.gradient(C.cream, P2.shade(C.cream, -0.1), 0.35);
    P.draw(() => {
      // Vermilion nosecone
      g.fillStyle = C.rust;
      g.fillRect(box.x0 - 1, box.y0 + box.h * 0.68, box.w + 2, box.h * 0.34);
      // Teal racing stripe
      g.fillStyle = C.teal;
      g.fillRect(box.x0 - 1, box.y0 + box.h * 0.60, box.w + 2, box.h * 0.08);
      // Rust-red fins (left & right lower bands)
      g.fillStyle = C.rust;
      g.fillRect(box.x0, box.y0, box.w * 0.30, box.h * 0.36);
      g.fillRect(box.x0 + box.w * 0.70, box.y0, box.w * 0.30, box.h * 0.36);
      // Nozzle dark iron
      g.fillStyle = C.ink;
      g.fillRect(box.x0 + box.w * 0.34, box.y0, box.w * 0.32, box.h * 0.16);
      // Center rivet seam
      g.fillStyle = P2.rgba(C.ink, 0.35);
      for (let i = 0; i < 4; i++) {
        g.beginPath();
        g.arc(box.x0 + box.w * 0.36, box.y0 + box.h * (0.26 + i * 0.09), box.w * 0.015, 0, Math.PI * 2);
        g.arc(box.x0 + box.w * 0.64, box.y0 + box.h * (0.26 + i * 0.09), box.w * 0.015, 0, Math.PI * 2);
        g.fill();
      }
      // Porthole window on front/back plane
      if (showWindow) {
        const wx = box.x0 + box.w * 0.5;
        const wy = box.y0 + box.h * 0.45;
        const wr = box.w * 0.125;
        g.fillStyle = C.gold;
        g.beginPath(); g.arc(wx, wy, wr * 1.28, 0, Math.PI * 2); g.fill();
        g.fillStyle = C.tealDark;
        g.beginPath(); g.arc(wx, wy, wr, 0, Math.PI * 2); g.fill();
        g.fillStyle = C.cream;
        g.beginPath(); g.arc(wx - wr * 0.32, wy + wr * 0.32, wr * 0.28, 0, Math.PI * 2); g.fill();
      }
    });
    P.innerShade(C.ink, { alpha: 0.26, blurPx: 5 });
  };

  // Full 90-degree slotted cross turned ~24 deg so neither plane is ever edge-on to the camera
  const crossGroup = new THREE.Group();
  crossGroup.rotation.y = 0.42;
  const planeA = makeCard(hullPts, { paper: H.paper, seed: 101, paint: paintHull(true) });
  const planeB = makeCard(hullPts, { paper: H.paper, seed: 102, paint: paintHull(false) });
  planeB.rotation.y = Math.PI / 2;
  crossGroup.add(planeA, planeB);
  bodyPivot.add(crossGroup);

  // Crossed paper thruster flame plume (under the nozzle)
  const flamePivot = new THREE.Group();
  flamePivot.position.set(0, 0.35, 0);
  bodyPivot.add(flamePivot);
  const flamePts = [[0, 0], [0.58, -0.45], [0.42, -1.15], [0.62, -1.55], [0, -2.4], [-0.62, -1.55], [-0.42, -1.15], [-0.58, -0.45]];
  const flamePaint = (P) => {
    const { box, g } = P;
    P.gradient(C.gold, C.rust, 0.5);
    P.draw(() => {
      g.fillStyle = C.cream;
      g.beginPath();
      g.ellipse(box.x0 + box.w * 0.5, box.y0 + box.h * 0.72, box.w * 0.22, box.h * 0.22, 0, 0, Math.PI * 2);
      g.fill();
    });
  };
  const flameA = makeCard(flamePts, { paper: H.paper, seed: 103, paint: flamePaint });
  const flameB = makeCard(flamePts, { paper: H.paper, seed: 104, paint: flamePaint });
  flameB.rotation.y = Math.PI / 2;
  flamePivot.add(flameA, flameB);
  flamePivot.visible = false;

  // Ground alignment reticle (subtle paper ring directly beneath rocket so 3D landing is crystal clear!)
  const ringGeo = new THREE.RingGeometry(0.85, 1.18, 28);
  ringGeo.rotateX(-Math.PI / 2);
  const ringMat = new THREE.MeshBasicMaterial({ color: C.ink, transparent: true, opacity: 0.38, depthWrite: false });
  const reticle = new THREE.Mesh(ringGeo, ringMat);
  reticle.position.y = 0.04;
  H.scene.add(reticle);

  return { root, bodyPivot, crossGroup, flamePivot, reticle, ringMat };
}

const rocketModel = buildRocket();
H.scene.add(rocketModel.root);

// ---- 8b. Break-Apart Papercraft Rocket Debris (for crashes!) ---------------------------------------------------------
function buildRocketDebris() {
  const pieces = [];
  const addPiece = (pts, paint, seed, localPos, localRotY, popDir) => {
    const mesh = makeCard(pts, { paper: H.paper, seed, paint, back: 'mirror' });
    mesh.visible = false;
    H.scene.add(mesh);
    pieces.push({
      mesh,
      localPos: new THREE.Vector3(...localPos),
      localRotY,
      popDir: new THREE.Vector3(...popDir),
      vx: 0, vy: 0, vz: 0,
      rx: 0, ry: 0, rz: 0,
      settled: false,
      bounces: 0,
      flatTargetX: Math.PI / 2,
    });
  };

  // 1-2. Vermilion nosecone halves (un-slot from each other)
  const nosePts = [[-0.84, -0.46], [0.84, -0.46], [0, 0.80]];
  const paintNose = (P) => {
    P.gradient(P2.shade(C.rust, 0.1), P2.shade(C.rust, -0.14), 0.35);
    P.innerShade(C.ink, { alpha: 0.28, blurPx: 5 });
  };
  addPiece(nosePts, paintNose, 111, [0, 3.10, 0], 0, [0.35, 1.35, 0.35]);
  addPiece(nosePts, paintNose, 112, [0, 3.10, 0], Math.PI / 2, [-0.35, 1.25, -0.35]);

  // 3-4. Cream fuselage body halves (front with porthole window, side with rivets)
  const bodyPts = [[-0.88, -1.0], [0.88, -1.0], [0.84, 1.0], [-0.84, 1.0]];
  const paintBody = (showWindow) => (P) => {
    const { box, g } = P;
    P.gradient(C.cream, P2.shade(C.cream, -0.1), 0.35);
    P.draw(() => {
      // Teal racing stripe near top of body
      g.fillStyle = C.teal;
      g.fillRect(box.x0 - 1, box.y0 + box.h * 0.84, box.w + 2, box.h * 0.16);
      // Rivet seams
      g.fillStyle = P2.rgba(C.ink, 0.35);
      for (let i = 0; i < 4; i++) {
        g.beginPath();
        g.arc(box.x0 + box.w * 0.22, box.y0 + box.h * (0.14 + i * 0.17), box.w * 0.028, 0, Math.PI * 2);
        g.arc(box.x0 + box.w * 0.78, box.y0 + box.h * (0.14 + i * 0.17), box.w * 0.028, 0, Math.PI * 2);
        g.fill();
      }
      if (showWindow) {
        const wx = box.x0 + box.w * 0.5;
        const wy = box.y0 + box.h * 0.52;
        const wr = box.w * 0.24;
        g.fillStyle = C.gold;
        g.beginPath(); g.arc(wx, wy, wr * 1.28, 0, Math.PI * 2); g.fill();
        g.fillStyle = C.tealDark;
        g.beginPath(); g.arc(wx, wy, wr, 0, Math.PI * 2); g.fill();
        g.fillStyle = C.cream;
        g.beginPath(); g.arc(wx - wr * 0.32, wy + wr * 0.32, wr * 0.28, 0, Math.PI * 2); g.fill();
      }
    });
    P.innerShade(C.ink, { alpha: 0.26, blurPx: 5 });
  };
  addPiece(bodyPts, paintBody(true), 113, [0, 1.64, 0], 0, [0.9, 0.85, 0.4]);
  addPiece(bodyPts, paintBody(false), 114, [0, 1.64, 0], Math.PI / 2, [-0.9, 0.95, -0.4]);

  // 5-8. Four swept rust-red cardstock fins popping outward in 4 directions
  const leftFinPts = [[0.43, 0.84], [-0.53, -0.20], [-0.41, -0.60], [0.51, -0.04]];
  const rightFinPts = [[-0.43, 0.84], [0.53, -0.20], [0.41, -0.60], [-0.51, -0.04]];
  const paintFin = (P) => {
    P.gradient(P2.shade(C.rust, 0.08), P2.shade(C.rust, -0.18), 0.4);
    P.innerShade(C.ink, { alpha: 0.3, blurPx: 4 });
  };
  addPiece(leftFinPts, paintFin, 115, [-1.23, 0.60, 0], 0, [-1.4, 0.8, 0.25]);
  addPiece(rightFinPts, paintFin, 116, [1.23, 0.60, 0], 0, [1.4, 0.8, -0.25]);
  addPiece(leftFinPts, paintFin, 117, [0, 0.60, 1.23], Math.PI / 2, [0.25, 0.8, 1.4]);
  addPiece(rightFinPts, paintFin, 118, [0, 0.60, -1.23], Math.PI / 2, [-0.25, 0.8, -1.4]);

  // 9. Dark-iron nozzle bell
  const nozzlePts = [[-0.48, 0.20], [0.48, 0.20], [0.60, -0.20], [-0.60, -0.20]];
  const paintNozzle = (P) => {
    P.gradient(C.tarmacDark, C.ink, 0.45);
    P.innerShade(C.ink, { alpha: 0.35, blurPx: 4 });
  };
  addPiece(nozzlePts, paintNozzle, 119, [0, 0.48, 0], 0, [0.2, 0.55, -0.8]);

  return pieces;
}

const rocketDebris = buildRocketDebris();
let crashModalTimer = null;

function resetRocketDebris() {
  if (crashModalTimer) {
    clearTimeout(crashModalTimer);
    crashModalTimer = null;
  }
  rocketModel.crossGroup.visible = true;
  for (const d of rocketDebris) {
    d.mesh.visible = false;
  }
}

function scatterRocketDebris() {
  rocketModel.crossGroup.visible = false;
  rocketModel.root.position.set(state.x, state.y, state.z);
  rocketModel.bodyPivot.rotation.set(state.pitch, 0, state.roll);
  rocketModel.root.updateMatrixWorld(true);

  const baseQuat = new THREE.Quaternion();
  rocketModel.crossGroup.getWorldQuaternion(baseQuat);
  const localRotQ = new THREE.Quaternion();
  const yAxis = new THREE.Vector3(0, 1, 0);
  const worldPos = new THREE.Vector3();
  const worldPop = new THREE.Vector3();

  for (const d of rocketDebris) {
    worldPos.copy(d.localPos).applyMatrix4(rocketModel.crossGroup.matrixWorld);
    worldPos.y = Math.max(surfaceHeightAt(worldPos.x, worldPos.z).y + 0.25, worldPos.y);
    d.mesh.position.copy(worldPos);

    localRotQ.setFromAxisAngle(yAxis, d.localRotY);
    d.mesh.quaternion.copy(baseQuat).multiply(localRotQ);

    worldPop.copy(d.popDir).applyQuaternion(baseQuat);
    const popSpeed = 2.6 + Math.random() * 2.4;
    d.vx = state.vx * 0.42 + worldPop.x * popSpeed + (Math.random() - 0.5) * 1.4;
    d.vy = Math.max(1.8, Math.abs(state.vy) * 0.35) + worldPop.y * (2.4 + Math.random() * 1.8);
    d.vz = state.vz * 0.42 + worldPop.z * popSpeed + (Math.random() - 0.5) * 1.4;

    d.rx = (Math.random() - 0.5) * 10;
    d.ry = (Math.random() - 0.5) * 8;
    d.rz = (Math.random() - 0.5) * 10;
    d.settled = false;
    d.bounces = 0;
    d.flatTargetX = Math.random() < 0.5 ? Math.PI / 2 : -Math.PI / 2;
    d.mesh.visible = true;
  }
}

// ---- 9. Paper Smoke Puffs & Landing Confetti -------------------------------------------------------------------------
const puffs = [];
const puffGeo = new THREE.CircleGeometry(0.65, 14);
const puffMat = new THREE.MeshLambertMaterial({ color: C.cream, side: THREE.DoubleSide });
for (let i = 0; i < 28; i++) {
  const m = new THREE.Mesh(puffGeo, puffMat);
  m.visible = false;
  H.scene.add(m);
  puffs.push({ mesh: m, life: 0, maxLife: 1, vx: 0, vy: 0, vz: 0, spin: 0 });
}
let puffIdx = 0;
function spawnPuff(x, y, z, vx, vy, vz, scale = 0.7) {
  const p = puffs[puffIdx++ % puffs.length];
  p.mesh.visible = true;
  p.mesh.position.set(x, y, z);
  p.mesh.scale.setScalar(scale);
  p.mesh.rotation.set(-Math.PI / 2 + (Math.random() - 0.5) * 0.5, Math.random() * 6, 0);
  p.vx = vx; p.vy = vy; p.vz = vz;
  p.spin = (Math.random() - 0.5) * 3;
  p.life = 0;
  p.maxLife = 0.65 + Math.random() * 0.45;
}

const confetti = [];
const confGeo = new THREE.PlaneGeometry(0.42, 0.28);
const confCols = [C.rust, C.gold, C.teal, C.cream, C.terra];
for (let i = 0; i < 36; i++) {
  const m = new THREE.Mesh(confGeo, new THREE.MeshLambertMaterial({ color: confCols[i % confCols.length], side: THREE.DoubleSide }));
  m.visible = false;
  H.scene.add(m);
  confetti.push({ mesh: m, life: 0, maxLife: 2, vx: 0, vy: 0, vz: 0, rx: 0, ry: 0 });
}
function burstConfetti(x, y, z) {
  for (const c of confetti) {
    const a = Math.random() * Math.PI * 2;
    const sp = 2.5 + Math.random() * 5.5;
    c.mesh.visible = true;
    c.mesh.position.set(x, y + 1.5, z);
    c.vx = Math.cos(a) * sp;
    c.vy = 5.5 + Math.random() * 6.5;
    c.vz = Math.sin(a) * sp;
    c.rx = (Math.random() - 0.5) * 9;
    c.ry = (Math.random() - 0.5) * 9;
    c.life = 0;
    c.maxLife = 1.6 + Math.random() * 0.9;
  }
}

// ---- 10. Ambient World Life (paper-life.js) --------------------------------------------------------------------------
const life = createLife({ scene: H.scene, camera: H.camera, heroHeight: 4.0, seed: 77, wind: [0.92, -0.35] });
life.motes({ count: 26, cut: 'disc', colors: [C.cream, C.washWarm], size: [0.05, 0.09], speed: 0.35 });
life.flock({ count: 4, cut: 'birdWing', colors: [C.sienna, C.ink], size: [0.22, 0.3], altitude: [3.2, 5.2], speed: 1.5 });
life.puffs({ origin: [-16.2, 6.2, -9.2], count: 6, colors: [C.cream], size: [0.18, 0.34], rise: 1.1 });

// ---- 11. Rocket Flight Physics & Game State --------------------------------------------------------------------------
const keys = new Set();
const state = {
  missionIdx: 0,
  cleared: [false, false, false],
  totalScore: 0,
  phase: 'ready', // 'ready' | 'flying' | 'landed' | 'crashed'
  x: LAUNCH_PAD.x,
  y: LAUNCH_PAD.y,
  z: LAUNCH_PAD.z,
  vx: 0,
  vy: 0,
  vz: 0,
  pitch: 0, // rotation.x (forward/back)
  roll: 0,  // rotation.z (left/right)
  fuel: 100,
  maxFuel: 100,
  thrusting: false,
  flightTime: 0,
  puffTimer: 0,
  crashSpinX: 0,
  crashSpinZ: 0,
};

// HUD DOM references
const elScore = document.getElementById('score-val');
const elMissionName = document.getElementById('mission-name');
const elMissionDesc = document.getElementById('mission-desc');
const elPadBtns = [...document.querySelectorAll('#pad-buttons .pad-btn')];
const elFuelBar = document.getElementById('fuel-bar');
const elAlt = document.getElementById('alt-val');
const elVspd = document.getElementById('vspd-val');
const elTilt = document.getElementById('tilt-val');
const elDist = document.getElementById('dist-val');
const elWind = document.getElementById('wind-val');
const elStatus = document.getElementById('flight-status');
const elModal = document.getElementById('result-modal');
const elModalStamp = document.getElementById('modal-stamp');
const elModalTitle = document.getElementById('modal-title');
const elModalStars = document.getElementById('modal-stars');
const elModalMsg = document.getElementById('modal-msg');
const elModalStats = document.getElementById('modal-stats');
const elModalPrimary = document.getElementById('modal-primary');
const elModalSecondary = document.getElementById('modal-secondary');

function inPadFootprint(pad, x, z, margin = 0) {
  if (pad.shape === 'box') {
    const half = pad.hw + margin;
    return Math.abs(x - pad.x) <= half && Math.abs(z - pad.z) <= half;
  }
  return Math.hypot(x - pad.x, z - pad.z) <= pad.r + margin;
}

function pushOutOfPad(pad, x, z, margin = 0) {
  if (pad.shape === 'box') {
    const half = pad.hw + margin;
    const dx = x - pad.x;
    const dz = z - pad.z;
    const penX = half - Math.abs(dx);
    const penZ = half - Math.abs(dz);
    if (penX < penZ) {
      const sx = dx >= 0 ? 1 : -1;
      return { x: pad.x + sx * half, z, nx: sx, nz: 0 };
    }
    const sz = dz >= 0 ? 1 : -1;
    return { x, z: pad.z + sz * half, nx: 0, nz: sz };
  }
  const dx = x - pad.x;
  const dz = z - pad.z;
  const d = Math.hypot(dx, dz) || 1e-4;
  const nx = dx / d;
  const nz = dz / d;
  const rad = pad.r + margin;
  return { x: pad.x + nx * rad, z: pad.z + nz * rad, nx, nz };
}

function surfaceHeightAt(x, z) {
  for (const pad of ALL_PADS) {
    if (inPadFootprint(pad, x, z)) return { y: pad.y, kind: pad.kind, padIdx: pad.padIdx, pad };
  }
  return { y: 0, kind: 'ground', padIdx: -1, pad: null };
}

function loadMission(idx, resetFromLaunch = true) {
  state.missionIdx = idx;
  const m = MISSIONS[idx];
  state.phase = 'ready';
  if (resetFromLaunch) {
    state.x = LAUNCH_PAD.x;
    state.y = LAUNCH_PAD.y;
    state.z = LAUNCH_PAD.z;
  }
  state.vx = state.vy = state.vz = 0;
  state.pitch = state.roll = 0;
  state.fuel = state.maxFuel = m.fuel;
  state.thrusting = false;
  state.flightTime = 0;
  rocketModel.bodyPivot.rotation.set(0, 0, 0);
  rocketModel.flamePivot.visible = false;
  resetRocketDebris();

  elMissionName.textContent = m.name;
  elMissionDesc.textContent = m.desc;
  elWind.textContent = m.windLabel;
  elStatus.textContent = 'Hold SPACE to launch!';
  elModal.classList.remove('show');
  updatePadButtons();
}

function updatePadButtons() {
  elPadBtns.forEach((btn, i) => {
    btn.classList.toggle('active', i === state.missionIdx);
    btn.classList.toggle('cleared', state.cleared[i] && i !== state.missionIdx);
  });
}

function showResult(success, reason, stats = null) {
  elModalStamp.textContent = success ? 'SAFE LANDING' : 'CRASH LANDING';
  elModalStamp.className = `modal-stamp ${success ? 'success' : 'fail'}`;
  elModalTitle.textContent = success ? (state.cleared.every(Boolean) ? 'All Pads Cleared!' : 'Touchdown!') : 'Paper Crumple!';
  elModalStars.textContent = success ? '★'.repeat(stats.stars) + '☆'.repeat(3 - stats.stars) : '✕ ✕ ✕';
  elModalMsg.textContent = reason;
  if (stats) {
    elModalStats.style.display = 'block';
    elModalStats.innerHTML = `
      <div><span>Touchdown Speed</span><strong>${stats.speed.toFixed(1)} m/s</strong></div>
      <div><span>Fuel Remaining</span><strong>${Math.round(stats.fuelPct)}%</strong></div>
      <div><span>Mission Score</span><strong>+${stats.points} pts</strong></div>
    `;
  } else {
    elModalStats.style.display = 'none';
  }
  const hasNext = state.missionIdx < MISSIONS.length - 1;
  elModalPrimary.style.display = success ? 'inline-block' : 'none';
  elModalPrimary.textContent = hasNext ? 'Next Mission (Enter)' : 'Play Again (Enter)';
  elModal.classList.add('show');
}

function triggerCrash(reason) {
  state.phase = 'crashed';
  state.thrusting = false;
  rocketModel.flamePivot.visible = false;
  scatterRocketDebris();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    spawnPuff(state.x, state.y + 0.8, state.z, Math.cos(a) * 4.2, 1.4 + Math.random() * 2.2, Math.sin(a) * 4.2, 1.0);
  }
  H.recordFlap({ size: 0.9, up: false, pan: 0 });
  elStatus.textContent = 'Crashed — press R to relaunch';
  // Brief pause so the player sees the paper rocket burst apart before the modal appears
  if (crashModalTimer) clearTimeout(crashModalTimer);
  crashModalTimer = setTimeout(() => {
    crashModalTimer = null;
    if (state.phase === 'crashed') showResult(false, reason);
  }, 650);
}

function triggerLanding(impactVy) {
  const m = MISSIONS[state.missionIdx];
  state.phase = 'landed';
  state.vx = state.vy = state.vz = 0;
  state.pitch = state.roll = 0;
  state.y = m.pad.y;
  state.thrusting = false;
  rocketModel.flamePivot.visible = false;

  const fuelPct = (state.fuel / state.maxFuel) * 100;
  const smoothBonus = Math.round(Math.max(0, 6.2 - impactVy) * 45);
  const fuelBonus = Math.round(fuelPct * 4);
  const points = 250 + smoothBonus + fuelBonus;
  const stars = (impactVy < 2.8 && fuelPct > 35) ? 3 : (impactVy < 4.5 && fuelPct > 18) ? 2 : 1;

  state.cleared[state.missionIdx] = true;
  state.totalScore += points;
  elScore.textContent = `${state.totalScore} PTS`;
  updatePadButtons();
  burstConfetti(state.x, state.y, state.z);
  H.recordFlap({ size: 0.75, up: true, pan: 0 });
  elStatus.textContent = 'Safe touchdown!';
  showResult(true, `Clean landing on ${m.name}!`, { speed: impactVy, fuelPct, points, stars });
}

// Keyboard & UI listeners
addEventListener('keydown', (e) => {
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  keys.add(e.code);
  if (e.code === 'KeyR') loadMission(state.missionIdx);
  if (e.code === 'Enter' && state.phase === 'landed') {
    const next = state.missionIdx < MISSIONS.length - 1 ? state.missionIdx + 1 : 0;
    loadMission(next);
  }
});
addEventListener('keyup', (e) => keys.delete(e.code));
addEventListener('blur', () => keys.clear());

elPadBtns.forEach((btn) => {
  btn.addEventListener('click', () => loadMission(Number(btn.dataset.pad)));
});
elModalPrimary.addEventListener('click', () => {
  const next = state.missionIdx < MISSIONS.length - 1 ? state.missionIdx + 1 : 0;
  loadMission(next);
});
elModalSecondary.addEventListener('click', () => loadMission(state.missionIdx));

const moodList = ['morning', 'afternoon', 'golden'];
let moodIdx = 0;
const elMoodBtn = document.getElementById('mood-btn');
elMoodBtn.addEventListener('click', () => {
  moodIdx = (moodIdx + 1) % moodList.length;
  const next = moodList[moodIdx];
  H.mixMood(next);
  elMoodBtn.textContent = `Light: ${next[0].toUpperCase() + next.slice(1)}`;
});

let bookOpen = true;
const elFoldBtn = document.getElementById('fold-btn');
elFoldBtn.addEventListener('click', () => {
  bookOpen = !bookOpen;
  H.setOpen(bookOpen);
  elFoldBtn.textContent = bookOpen ? 'Fold Book' : 'Open Book';
});

// ---- 12. Fixed-Step Simulation Loop ----------------------------------------------------------------------------------
const GRAVITY = 11.2;
const THRUST = 22.8;
const MAX_TILT = 0.52; // ~30 deg
const SAFE_VY = 6.2;
const SAFE_VH = 5.0;
const SAFE_TILT = 0.44; // ~25 deg

H.onStep((time, dt) => {
  const m = MISSIONS[state.missionIdx];

  // Animate ambient world (radar, windsocks, target beacon, life)
  radarPivot.rotation.y = time * 0.75;
  const windAng = Math.atan2(-m.wind[1], m.wind[0] || 0.01);
  const windStr = Math.hypot(m.wind[0], m.wind[1]);
  for (const ws of windsocks) {
    ws.rotation.y = windStr > 0.1 ? windAng : Math.sin(time * 0.8) * 0.35;
    ws.rotation.z = windStr > 0.1 ? -0.15 + Math.sin(time * 7) * 0.08 : -0.85 + Math.sin(time * 2) * 0.05;
  }

  beaconGroup.position.set(m.pad.x, m.pad.y + 3.4 + Math.sin(time * 3.2) * 0.45, m.pad.z);
  beaconGroup.rotation.y = time * 1.1;

  life.update(dt, H.target);

  // Update smoke puffs
  for (const p of puffs) {
    if (!p.mesh.visible) continue;
    p.life += dt;
    if (p.life >= p.maxLife) { p.mesh.visible = false; continue; }
    const u = p.life / p.maxLife;
    p.mesh.position.x += p.vx * dt;
    p.mesh.position.y = Math.max(0.08, p.mesh.position.y + p.vy * dt);
    p.mesh.position.z += p.vz * dt;
    p.mesh.rotation.z += p.spin * dt;
    const s = (0.55 + u * 0.9) * (1 - u * 0.85);
    p.mesh.scale.setScalar(Math.max(0.01, s));
  }

  // Update landing confetti
  for (const c of confetti) {
    if (!c.mesh.visible) continue;
    c.life += dt;
    if (c.life >= c.maxLife) { c.mesh.visible = false; continue; }
    c.vy -= 12 * dt;
    c.mesh.position.x += c.vx * dt;
    c.mesh.position.y = Math.max(0.1, c.mesh.position.y + c.vy * dt);
    c.mesh.position.z += c.vz * dt;
    c.mesh.rotation.x += c.rx * dt;
    c.mesh.rotation.y += c.ry * dt;
  }

  // Flight controls & physics
  const wantThrust = keys.has('Space');
  const steerX = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
  const steerZ = (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) - (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0);

  if (state.phase === 'ready') {
    if (wantThrust && state.fuel > 0) {
      state.phase = 'flying';
      elStatus.textContent = 'In flight — steer gently to the pad';
      H.recordFlap({ size: 0.65, up: true, pan: -0.2 });
    }
  }

  if (state.phase === 'flying') {
    state.flightTime += dt;
    const targetRoll = -steerX * MAX_TILT;
    const targetPitch = steerZ * MAX_TILT;
    const tiltRate = 1 - Math.exp(-dt * 7.5);
    state.roll += (targetRoll - state.roll) * tiltRate;
    state.pitch += (targetPitch - state.pitch) * tiltRate;

    state.thrusting = wantThrust && state.fuel > 0;
    if (state.thrusting) {
      state.fuel = Math.max(0, state.fuel - 11.5 * dt);
      // Thrust vector along tilted rocket up-axis
      const ux = -Math.sin(state.roll);
      const uz = Math.sin(state.pitch);
      const uy = Math.cos(state.roll) * Math.cos(state.pitch);
      state.vx += ux * THRUST * dt;
      state.vy += uy * THRUST * dt;
      state.vz += uz * THRUST * dt;

      state.puffTimer += dt;
      if (state.puffTimer > 0.045) {
        state.puffTimer = 0;
        spawnPuff(
          state.x - ux * 0.4 + (Math.random() - 0.5) * 0.35,
          Math.max(0.15, state.y - 0.15),
          state.z - uz * 0.4 + (Math.random() - 0.5) * 0.35,
          -ux * 2.5 + (Math.random() - 0.5) * 2.4,
          -1.5 + Math.random() * 0.8,
          -uz * 2.5 + (Math.random() - 0.5) * 2.4,
          0.65
        );
      }
    }

    // Gravity + mission crosswind + gentle air drag
    state.vy -= GRAVITY * dt;
    state.vx += m.wind[0] * dt;
    state.vz += m.wind[1] * dt;
    const drag = Math.exp(-dt * 0.55);
    state.vx *= drag;
    state.vz *= drag;

    const prevX = state.x;
    const prevY = state.y;
    const prevZ = state.z;

    state.x += state.vx * dt;
    state.y += state.vy * dt;
    state.z += state.vz * dt;

    // Soft ceiling & range boundary
    state.x = THREE.MathUtils.clamp(state.x, -30, 30);
    state.z = THREE.MathUtils.clamp(state.z, -28, 16);
    if (state.y > 26) { state.y = 26; state.vy = Math.min(0, state.vy); }

    // Obstacle collisions (towers, silos, spires)
    for (const ob of obstacles) {
      const d = Math.hypot(state.x - ob.x, state.z - ob.z);
      if (d < ob.r + 0.75 && state.y < ob.h) {
        triggerCrash(`Clipped the ${ob.name}!`);
        break;
      }
    }

    // Pad top-deck (swept) + solid pad side collisions + ground touchdown
    if (state.phase === 'flying') {
      const ROCKET_RADIUS = 0.82;
      const impactVy = Math.abs(state.vy);
      const impactVh = Math.hypot(state.vx, state.vz);
      const tiltRad = Math.hypot(state.pitch, state.roll);
      let landedOnPad = false;

      // 1. Swept top-surface check: descending onto any pad deck from above
      for (const pad of ALL_PADS) {
        if (prevY >= pad.y - 0.15 && state.y <= pad.y) {
          const dy = prevY - state.y;
          const t = dy > 1e-5 ? THREE.MathUtils.clamp((prevY - pad.y) / dy, 0, 1) : 1;
          const hitX = prevX + (state.x - prevX) * t;
          const hitZ = prevZ + (state.z - prevZ) * t;
          if (inPadFootprint(pad, hitX, hitZ, 0.15) || inPadFootprint(pad, state.x, state.z, 0.15)) {
            state.y = pad.y;
            landedOnPad = true;

            if (pad.kind === 'pad' && pad.padIdx === state.missionIdx) {
              if (impactVy <= SAFE_VY && impactVh <= SAFE_VH && tiltRad <= SAFE_TILT) {
                triggerLanding(impactVy);
              } else {
                const why = impactVy > SAFE_VY
                  ? `Came in too fast (${impactVy.toFixed(1)} m/s)!`
                  : tiltRad > SAFE_TILT
                    ? `Too tilted on touchdown (${Math.round(THREE.MathUtils.radToDeg(tiltRad))}°)!`
                    : 'Too much sideways drift on touchdown!';
                triggerCrash(why);
              }
            } else if (impactVy > SAFE_VY + 1.2 || tiltRad > SAFE_TILT + 0.12) {
              triggerCrash(`Hard impact on ${pad.name} (${impactVy.toFixed(1)} m/s)!`);
            } else {
              state.vy = 0;
              state.vx *= 0.65;
              state.vz *= 0.65;
              if (state.fuel <= 0.5 && impactVh < 0.4) {
                triggerCrash('Out of fuel short of the landing pad!');
              }
            }
            break;
          }
        }
      }

      // 2. Solid pad side/wall collision: prevent flying through the sides or underside of elevated pads
      if (state.phase === 'flying' && !landedOnPad) {
        for (const pad of ALL_PADS) {
          if (state.y < pad.y - 0.12 && inPadFootprint(pad, state.x, state.z, ROCKET_RADIUS)) {
            const hitSpeed = Math.hypot(state.vx, state.vz);
            const pushed = pushOutOfPad(pad, state.x, state.z, ROCKET_RADIUS);
            state.x = pushed.x;
            state.z = pushed.z;
            const vn = state.vx * pushed.nx + state.vz * pushed.nz;
            if (vn < 0) {
              state.vx -= vn * pushed.nx;
              state.vz -= vn * pushed.nz;
            }
            if (pad.y >= 1.5 && hitSpeed > 3.2) {
              triggerCrash(`Clipped the side of ${pad.name}!`);
              break;
            }
          }
        }
      }

      // 3. Ground plane touchdown
      if (state.phase === 'flying' && !landedOnPad && state.y <= 0) {
        state.y = 0;
        if (impactVy > SAFE_VY + 1.2 || tiltRad > SAFE_TILT + 0.12) {
          triggerCrash(`Hard impact off-pad (${impactVy.toFixed(1)} m/s)!`);
        } else {
          // Gentle off-pad rest: can still lift off if fuel remains!
          state.vy = 0;
          state.vx *= 0.65;
          state.vz *= 0.65;
          if (state.fuel <= 0.5 && impactVh < 0.4) {
            triggerCrash('Out of fuel short of the landing pad!');
          }
        }
      }
    }
  } else if (state.phase === 'crashed') {
    const dragAir = Math.exp(-dt * 0.75);
    const settleLerp = 1 - Math.exp(-dt * 9);
    for (const d of rocketDebris) {
      if (!d.mesh.visible) continue;
      if (!d.settled) {
        d.vy -= GRAVITY * 0.88 * dt;
        d.vx *= dragAir;
        d.vz *= dragAir;
        d.mesh.position.x += d.vx * dt;
        d.mesh.position.y += d.vy * dt;
        d.mesh.position.z += d.vz * dt;
        d.mesh.rotation.x += d.rx * dt;
        d.mesh.rotation.y += d.ry * dt;
        d.mesh.rotation.z += d.rz * dt;

        const floorY = surfaceHeightAt(d.mesh.position.x, d.mesh.position.z).y + 0.08;
        if (d.mesh.position.y <= floorY) {
          d.mesh.position.y = floorY;
          if (d.vy < -1.5 && d.bounces < 2) {
            d.vy = -d.vy * 0.28;
            d.vx *= 0.58;
            d.vz *= 0.58;
            d.rx *= 0.5;
            d.ry *= 0.6;
            d.rz *= 0.5;
            d.bounces += 1;
          } else {
            d.vy = 0;
            d.settled = true;
            // Wrap Euler angles so the card settles onto its nearest flat face without unwinding spins
            const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
            d.mesh.rotation.x = wrap(d.mesh.rotation.x);
            d.mesh.rotation.y = wrap(d.mesh.rotation.y);
            d.mesh.rotation.z = wrap(d.mesh.rotation.z);
            d.flatTargetX = d.mesh.rotation.x >= 0 ? Math.PI / 2 : -Math.PI / 2;
          }
        }
      } else {
        // Slide to a stop and lay flat like real cardstock on the page/pad
        d.vx *= Math.exp(-dt * 7);
        d.vz *= Math.exp(-dt * 7);
        d.mesh.position.x += d.vx * dt;
        d.mesh.position.z += d.vz * dt;
        const floorY = surfaceHeightAt(d.mesh.position.x, d.mesh.position.z).y + 0.08;
        if (floorY < d.mesh.position.y - 0.15) {
          d.settled = false;
        } else {
          d.mesh.position.y = floorY;
          d.mesh.rotation.x += (d.flatTargetX - d.mesh.rotation.x) * settleLerp;
          d.mesh.rotation.z += (0 - d.mesh.rotation.z) * settleLerp;
        }
      }
    }
  }

  // Sync rocket mesh, flame plume, and ground reticle
  rocketModel.root.position.set(state.x, state.y, state.z);
  if (state.phase !== 'crashed') {
    rocketModel.bodyPivot.rotation.set(state.pitch, 0, state.roll);
  }
  rocketModel.flamePivot.visible = state.thrusting;
  if (state.thrusting) {
    const fl = 0.86 + Math.sin(time * 42) * 0.16;
    rocketModel.flamePivot.scale.set(1, fl, 1);
    rocketModel.flamePivot.rotation.y = time * 14;
  }

  const surfUnder = surfaceHeightAt(state.x, state.z);
  rocketModel.reticle.position.set(state.x, surfUnder.y + 0.05, state.z);
  const overTarget = surfUnder.kind === 'pad' && surfUnder.padIdx === state.missionIdx;
  rocketModel.ringMat.color.set(overTarget ? C.teal : C.ink);
  rocketModel.ringMat.opacity = state.y - surfUnder.y > 0.2 ? (overTarget ? 0.72 : 0.36) : 0.15;

  // Update telemetry HUD
  const fuelPct = (state.fuel / state.maxFuel) * 100;
  elFuelBar.style.width = `${fuelPct.toFixed(1)}%`;
  elFuelBar.classList.toggle('low', fuelPct < 25);

  const alt = Math.max(0, state.y - surfUnder.y);
  elAlt.textContent = `${alt.toFixed(1)} m`;

  const vspd = state.vy;
  elVspd.textContent = `${vspd >= 0 ? '+' : ''}${vspd.toFixed(1)} m/s`;
  elVspd.className = `telem-val ${vspd < -SAFE_VY ? 'danger' : vspd < -3.5 ? 'warn' : 'ok'}`;

  const tiltDeg = Math.round(THREE.MathUtils.radToDeg(Math.hypot(state.pitch, state.roll)));
  elTilt.textContent = `${tiltDeg}°`;
  elTilt.className = `telem-val ${tiltDeg > 25 ? 'danger' : tiltDeg > 16 ? 'warn' : 'ok'}`;

  const distPad = Math.hypot(state.x - m.pad.x, state.z - m.pad.z);
  elDist.textContent = `${distPad.toFixed(1)} m`;
});

// ---- 13. Camera Controller (tracks rocket + target pad cleanly inside the diorama) -----------------------------------
const camGoal = new THREE.Vector3(0, 2, -4);
const camPos = new THREE.Vector3();

H.setCameraController((time, dt, { camera, target, lights, fitShadow, view, shadowAt, setFocus }) => {
  const m = MISSIONS[state.missionIdx];
  // Blend between rocket and target pad so both stay readable, leaning heavily on rocket while flying
  const wPad = state.phase === 'flying' ? 0.22 : 0.32;
  const gx = THREE.MathUtils.clamp(state.x * (1 - wPad) + m.pad.x * wPad, -14, 14);
  const gz = THREE.MathUtils.clamp(state.z * (1 - wPad) + m.pad.z * wPad, -16, 4);
  const gy = 1.6 + state.y * 0.42;

  camGoal.set(gx, gy, gz);
  const k = 1 - Math.exp(-dt * 3.8);
  target.lerp(camGoal, k);

  const dist = 62 + Math.min(12, state.y * 0.55);
  const pitchRad = THREE.MathUtils.degToRad(view.pitch);
  const yawRad = THREE.MathUtils.degToRad(Math.sin(time * 0.16) * 0.6);

  camPos.set(
    target.x + Math.sin(yawRad) * Math.cos(pitchRad) * dist,
    target.y + Math.sin(pitchRad) * dist,
    target.z + Math.cos(yawRad) * Math.cos(pitchRad) * dist
  );
  camera.position.copy(camPos);
  camera.lookAt(target);

  // Tilt-shift focus band follows the rocket itself so the hero is always tack-sharp!
  setFocus(state.x, state.y + 1.4, state.z);

  if (target.distanceTo(shadowAt) > 2.0) {
    shadowAt.copy(target);
    fitShadow(lights, shadowAt);
  }
});

H.onRestart(() => {
  life.reset(H.target);
  loadMission(state.missionIdx);
});

loadMission(0);
H.start();
