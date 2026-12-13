"use strict";

/* =========================================================================
   ASCII Animals New Tab
   Animals are procedural shapes sampled onto a coarse cell grid. Solid parts
   become tinted square cells, wispy parts (tentacles, antennae, trails)
   become monospace glyphs.
   ========================================================================= */

// ---------- small math helpers ----------

const TAU = Math.PI * 2;
const sq = (x) => x * x;
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a = 0, b = 1) => a + Math.random() * (b - a);
const pick = (arr) => arr[(Math.random() * arr.length) | 0];
const ell = (u, v, cu, cv, ru, rv) => sq((u - cu) / ru) + sq((v - cv) / rv);
const angleDiff = (a, b) => {
  let d = (a - b) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
};

function hash2(i, j, s) {
  let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(s, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

function vnoise(x, y, s) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const sx = xf * xf * (3 - 2 * xf);
  const sy = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi, s);
  const b = hash2(xi + 1, yi, s);
  const c = hash2(xi, yi + 1, s);
  const d = hash2(xi + 1, yi + 1, s);
  return lerp(lerp(a, b, sx), lerp(c, d, sx), sy);
}

function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const t = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  return Math.hypot(px - (ax + dx * t), py - (ay + dy * t));
}

// ---------- sampler output (reused to avoid allocations) ----------

const out = { r: 0, g: 0, b: 0, a: 1, ch: null, shine: 0 };

function hit(c, a = 1, shine = 0, k = 1) {
  out.r = c[0] * k;
  out.g = c[1] * k;
  out.b = c[2] * k;
  out.a = a;
  out.ch = null;
  out.shine = shine;
  return true;
}

function glyph(chars, c, a = 1, k = 1) {
  out.r = c[0] * k;
  out.g = c[1] * k;
  out.b = c[2] * k;
  out.a = a;
  out.ch = chars;
  out.shine = 0;
  return true;
}

const mix = (c1, c2, t) => [lerp(c1[0], c2[0], t), lerp(c1[1], c2[1], t), lerp(c1[2], c2[2], t)];
const WHITE = [240, 244, 255];

/* =========================================================================
   Animals
   Each sampler works in sprite units: +u points the way the animal faces,
   v is lateral. `prep` runs once per frame per animal.
   `icon` is the 13x13 pixel art shown in the animal menu: each letter in
   `rows` is a colour from `ink` ([r, g, b] or [r, g, b, alpha]), "." is empty.
   `side: true` animals are drawn in profile (+u forward, +v down): they stay
   upright and mirror when heading left instead of turning with their path.
   ========================================================================= */

// unicorn manes, tails and sparkles
const RAINBOW = [
  [255, 122, 150],
  [255, 178, 96],
  [255, 226, 112],
  [132, 224, 150],
  [108, 186, 255],
  [178, 140, 255],
];
const rainbowAt = (t) => RAINBOW[clamp((t * RAINBOW.length) | 0, 0, RAINBOW.length - 1)];
// is (px, py) inside the triangle a-b-c?
function inTri(px, py, ax, ay, bx, by, cx, cy) {
  const d1 = (px - bx) * (ay - by) - (ax - bx) * (py - by);
  const d2 = (px - cx) * (by - cy) - (bx - cx) * (py - cy);
  const d3 = (px - ax) * (cy - ay) - (cx - ax) * (py - ay);
  return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
}
// phoenix fire, from the white-hot core (h = 0) to the tips (h = 1)
const fireColor = (P, h) => (h < 0.5 ? mix(P.core, P.mid, h * 2) : mix(P.mid, P.tip, Math.min(1, (h - 0.5) * 2)));
// hip u, hip v, gait offset, near side
const UNICORN_LEGS = [
  [3.0, 1.6, 0, true],
  [-3.4, 1.4, Math.PI, true],
  [3.4, 1.4, 0.7, false],
  [-3.0, 1.2, Math.PI + 0.7, false],
];

const ANIMALS = [
  {
    id: "butterflies",
    label: "Butterfly",
    swatch: [50, 135, 255],
    icon: {
      ink: { L: [92, 176, 255], W: [50, 135, 255], I: [24, 64, 170], b: [150, 180, 240], a: [150, 180, 240, 0.75] },
      rows: [
        "...a.....a...",
        "....a...a....",
        ".LLL..b..LLL.",
        "LWWWL.b.LWWWL",
        "LWIIW.b.WIIWL",
        "LWIIIWbWIIIWL",
        ".LWIIWbWIIWL.",
        "..LWWWbWWWL..",
        "..LWIIbIIWL..",
        ".LWIIWbWIIWL.",
        ".LWWW.b.WWWL.",
        "..LL..b..LL..",
        ".............",
      ],
    },
    radius: 10,
    count: 14,
    speed: 5.2,
    turn: 3.2,
    phaseRate: 9,
    mode: "flow",
    hoverShy: true,
    hint: "Tap to scatter the butterflies",
    direction: 30,
    spread: 0.3,
    trail: { chars: ".'`·", color: [90, 150, 255], life: 1.1, at: [[-4, 0]] },
    variants: [
      { wing: [50, 135, 255], inner: [24, 64, 170], edge: [12, 22, 56] },
      { wing: [92, 176, 255], inner: [38, 92, 200], edge: [16, 30, 70] },
      { wing: [42, 96, 236], inner: [20, 46, 140], edge: [10, 15, 46] },
    ],
    prep(e) {
      const c = 0.5 + 0.5 * Math.cos(e.phase);
      e.f = 0.14 + 0.86 * Math.pow(c, 0.75);
    },
    wobble(e, t) {
      return 0.55 * Math.sin(t * 1.7 + e.seed * 5) + 0.25 * Math.sin(t * 3.3 + e.seed);
    },
    sample(u, v, e) {
      const av = Math.abs(v);
      const P = e.pal;
      if (ell(u, v, 5.0, 0, 1.15, 1.0) < 1) return hit([30, 40, 72]);
      if (av < 0.7 && u > -5.2 && u < 4.4) return hit([38, 50, 88]);
      if (u > 5.8 && u < 9.3) {
        const cv = 0.45 + (u - 5.8) * 0.5;
        if (Math.abs(av - cv) < 0.5) return glyph(u > 8.4 ? "o" : ".", [150, 180, 240], 0.9);
      }
      if (av < 0.6) return false;
      const w = (av - 0.6) / e.f;
      const d1 = sq((u - 0.8 - 0.42 * w) / 3.7) + sq((w - 4.4) / 4.7);
      const d2 = sq((u + 3.1 + 0.15 * w) / 3.1) + sq((w - 3.3) / 3.7);
      const d = Math.min(d1, d2);
      if (d >= 1) return false;
      const shade = 0.58 + 0.42 * e.f;
      if (d > 0.7) {
        if (vnoise(u * 1.1 + 3, w * 1.1, e.seed) > 0.7) return hit(WHITE, 1, 0, shade);
        return hit(P.edge, 1, 0, shade);
      }
      const c = w < 1.3 ? P.inner : mix(P.inner, P.wing, clamp((w - 1.3) / 2.4, 0, 1));
      return hit(c, 1, 0.35, shade);
    },
  },
  {
    id: "koi",
    label: "Koi",
    swatch: [244, 196, 44],
    icon: {
      ink: { w: [236, 232, 226], r: [214, 48, 36], p: [30, 30, 36], f: [236, 232, 226, 0.55] },
      rows: [
        ".............",
        ".............",
        ".....fff.....",
        "...wwrrrw..ff",
        "..wrrrrwww.f.",
        ".wpwrrwwwwff.",
        "wwwwwwwrrwf..",
        ".wwrrwwrrwwf.",
        "..wwwwwwww.f.",
        "...wwwww...ff",
        "....ff.......",
        ".............",
        ".............",
      ],
    },
    radius: 13,
    count: 12,
    speed: 4.4,
    turn: 1.1,
    phaseRate: 5,
    mode: "wander",
    feeds: true,
    hint: "Click the water to feed the koi",
    retarget: [2.5, 6],
    direction: 0,
    spread: 0.9,
    trail: { chars: "~-~=", color: [150, 175, 210], life: 1.8, at: [[-10, 0]] },
    variants: [
      { base: [236, 232, 226], patch: [214, 48, 36], thr: 0.5 },
      { base: [236, 232, 226], patch: [205, 45, 35], thr: 0.55, dark: [30, 30, 34] },
      { base: [244, 196, 44], patch: [250, 150, 30], thr: 0.72 },
      { base: [240, 118, 38], patch: [255, 172, 72], thr: 0.68 },
      { base: [214, 220, 228], patch: [176, 186, 202], thr: 0.6 },
    ],
    prep(e, sway) {
      e.amp = 1.3 * (0.35 + sway);
    },
    sample(u, v, e) {
      if (u < -12.6 || u > 8.4) return false;
      const P = e.pal;
      const tw = clamp((8 - u) / 20, 0, 1);
      const vv = v - e.amp * Math.sin(e.phase - u * 0.34) * tw * tw * 1.6;
      const av = Math.abs(vv);
      let hw = 0;
      if (u > 3.6) hw = 3.0 * Math.sqrt(Math.max(0, 1 - sq((u - 3.6) / 4.7)));
      else if (u > -8) hw = 0.75 + 2.25 * Math.pow((u + 8) / 11.6, 1.25);
      if (av < hw) {
        if (u > 5.5 && u < 6.9 && av > hw - 1.15 && av < hw - 0.2) return hit([22, 22, 26]);
        const n = vnoise(u * 0.3 + e.seed * 7, vv * 0.42, e.seed);
        let c = n > P.thr ? P.patch : P.base;
        if (P.dark && vnoise(u * 0.45, vv * 0.5 + 9, e.seed + 3) > 0.68) c = P.dark;
        const k = hw - av < 0.65 ? 0.78 : av < 0.5 ? 1.05 : 1;
        return hit(c, 1, 0.2, k);
      }
      const fin = mix(P.base, WHITE, 0.25);
      if (u > 0.2 && u < 3.4 && ell(u + (av - hw) * 0.45, av, 1.6, hw + 1.1, 1.3, 1.3) < 1) return hit(fin, 0.55);
      if (u <= -7.4) {
        const t = -7.4 - u;
        const fw = 0.55 + t * 0.72;
        if (av < fw && !(t > 3.7 && av < (t - 3.7) * 1.1)) return hit(fin, 0.62);
      }
      return false;
    },
  },
  {
    id: "jellyfish",
    label: "Jellyfish",
    swatch: [232, 56, 182],
    icon: {
      ink: { B: [232, 56, 182], c: [255, 172, 230], a: [240, 112, 202, 0.7] },
      rows: [
        "....BBBBB....",
        "..BBBBBBBBB..",
        ".BBccBBBBBBB.",
        ".BcccBBBBBBB.",
        "BBBccBBBBBBBB",
        "BBBBBBBBBBBBB",
        "B.B.B.B.B.B.B",
        ".a..a...a..a.",
        "..a..a.a..a..",
        ".a..a...a..a.",
        "..a..a.a..a..",
        ".a...a.a...a.",
        "....a...a....",
      ],
    },
    scale: 1.35,
    radius: 17,
    count: 9,
    speed: 3.2,
    turn: 0.6,
    phaseRate: 2.6,
    mode: "flow",
    rippleChars: "°",
    hint: "Tap to make the jellyfish pulse away",
    onScare(e) {
      // start a fresh contraction right away
      e.phase = Math.floor(e.phase / TAU) * TAU + TAU + 0.1;
    },
    direction: 0,
    spread: 0.12,
    trail: { chars: "°.o", color: [220, 120, 210], life: 1.4, at: [[-15, -2], [-15, 2]] },
    variants: [
      { bell: [232, 56, 182], core: [255, 172, 230], arm: [240, 112, 202] },
      { bell: [168, 78, 240], core: [226, 182, 255], arm: [190, 122, 250] },
      { bell: [255, 96, 142], core: [255, 192, 208], arm: [255, 132, 172] },
    ],
    prep(e) {
      const c = Math.pow(Math.max(0, Math.sin(e.phase)), 2);
      e.c = c;
      e.Rw = 5.4 * (1 - 0.2 * c);
      e.H = 4.6 * (1 + 0.18 * c);
      e.speedMod = 0.35 + 1.4 * c;
    },
    wobble(e, t) {
      return 0.18 * Math.sin(t * 0.4 + e.seed * 3);
    },
    sample(u, v, e) {
      const av = Math.abs(v);
      const P = e.pal;
      if (u >= -0.5) {
        const d = sq(Math.max(u, 0) / e.H) + sq(v / e.Rw);
        if (d < 1) {
          if (u < 0 && ((Math.floor((v + 40) * 0.8) & 1) === 1)) return false;
          const glow = 1 + 0.35 * e.c;
          if (d < 0.32) return hit(P.core, 0.95, 0.2, glow);
          if (d > 0.78) return hit(P.bell, 0.95, 0, 0.72 * glow);
          return hit(P.bell, 0.95, 0.15, glow);
        }
        return false;
      }
      const depth = -u;
      if (depth > 16) return false;
      const armW = 1.5 + 0.5 * Math.sin(e.phase * 0.8 + depth * 0.6);
      if (depth < 8.5 && av < armW * (1 - depth / 12)) return glyph("$§%&", P.arm, 0.95 - depth * 0.05);
      const pull = 1 - 0.12 * e.c;
      for (let k = -4.3; k <= 4.4; k += 2.15) {
        if (Math.abs(k) < 1) continue;
        const cx = k * pull + 0.9 * Math.sin(e.phase * 0.7 + depth * 0.42 + k) * (depth / 12);
        if (Math.abs(v - cx) < 0.6) return glyph("()|:", P.arm, 0.85 * (1 - depth / 16), 0.8);
      }
      return false;
    },
  },
  {
    id: "dragonflies",
    label: "Dragonfly",
    swatch: [50, 220, 120],
    icon: {
      ink: { g: [50, 220, 120], n: [24, 118, 90], e: [120, 230, 170], w: [160, 236, 214, 0.55] },
      rows: [
        "....ee.ee....",
        "....eegee....",
        "......g......",
        ".wwwwwgwwwww.",
        "wwwwwwgwwwwww",
        "......g......",
        ".wwwwwgwwwww.",
        "wwwwwwgwwwwww",
        "......n......",
        "......g......",
        "......n......",
        "......g......",
        "......n......",
      ],
    },
    radius: 13,
    count: 11,
    speed: 8,
    turn: 4,
    phaseRate: 38,
    mode: "wander",
    hoverShy: true,
    hint: "Tap to send the dragonflies darting",
    retarget: [0.8, 2.6],
    direction: 60,
    spread: 0.55,
    trail: { chars: ".·", color: [120, 230, 170], life: 0.9, at: [[-12, 0]] },
    variants: [
      { body: [50, 220, 120], band: [24, 118, 90], eye: [30, 150, 110] },
      { body: [56, 200, 150], band: [20, 96, 80], eye: [24, 130, 100] },
      { body: [62, 170, 255], band: [24, 70, 150], eye: [40, 110, 200] },
    ],
    prep(e, sway, t) {
      e.beat = 0.8 + 0.2 * Math.cos(e.phase);
      const dart = 0.5 + 0.5 * Math.sin(t * 1.3 + e.seed * 9);
      e.speedMod = 0.12 + 1.7 * dart * dart;
    },
    sample(u, v, e) {
      const av = Math.abs(v);
      const P = e.pal;
      if (ell(u, v, 2.6, 0, 1.0, 1.5) < 1) return av > 0.5 ? hit(P.eye) : hit(P.body, 1, 0, 0.8);
      if (ell(u, v, 0.4, 0, 1.9, 1.15) < 1) return hit(P.body, 1, 0.2, 0.9);
      if (u < -1 && u > -12.5 && av < (u > -3 ? 0.62 : 0.5)) {
        return hit(((-u * 0.75) | 0) & 1 ? P.band : P.body, 1, 0.15);
      }
      if (av > 0.6) {
        const w = (av - 0.6) / e.beat;
        for (let k = 0; k < 2; k++) {
          const base = k ? -0.3 : 1.1;
          const tilt = k ? -0.12 : 0.22;
          const len = k ? 5.8 : 6.4;
          const perp = u - base - tilt * w;
          const d = sq((w - len * 0.5 - 0.2) / (len * 0.55)) + sq(perp / 1.15);
          if (d < 1) {
            if (w > len * 0.86 && Math.abs(perp) < 0.6) return hit([70, 84, 98], 0.9);
            return hit([196, 232, 255], d > 0.6 ? 0.55 : 0.38);
          }
        }
      }
      return false;
    },
  },
  {
    id: "frogs",
    label: "Frog",
    swatch: [104, 184, 76],
    icon: {
      ink: { s: [104, 184, 76], d: [52, 110, 40], e: [196, 224, 112], p: [24, 32, 20] },
      rows: [
        "..ee.....ee..",
        "..epsssssep..",
        "...sssssss...",
        "s..sdsssds..s",
        ".s.sssssss.s.",
        "..sssssssss..",
        "..ssdsssdss..",
        "..sssssssss..",
        ".sssssssssss.",
        "ss.sssssss.ss",
        "s...sssss...s",
        "ss.........ss",
        ".............",
      ],
    },
    radius: 11,
    count: 10,
    speed: 3.4,
    turn: 2,
    phaseRate: 3.2,
    mode: "wander",
    rippleChars: "o°",
    hint: "Tap to make the frogs leap",
    onScare(e) {
      // kick off a leap immediately
      e.phase = Math.floor(e.phase / TAU) * TAU + TAU + 0.05;
    },
    retarget: [2, 5],
    direction: 0,
    spread: 1,
    trail: { chars: "o°.", color: [120, 190, 150], life: 1.5, at: [[-6, 0]] },
    variants: [
      { skin: [104, 184, 76], spot: [52, 110, 40], eye: [196, 224, 112] },
      { skin: [150, 170, 70], spot: [82, 96, 36], eye: [214, 214, 120] },
      { skin: [72, 170, 130], spot: [30, 100, 80], eye: [170, 226, 160] },
    ],
    prep(e) {
      const s = Math.max(0, Math.sin(e.phase));
      e.ext = 0.5 + 0.5 * Math.sin(e.phase - 0.5);
      e.speedMod = 0.08 + 2.6 * s * s * s;
    },
    sample(u, v, e) {
      const av = Math.abs(v);
      const P = e.pal;
      if (ell(u, av, 3.1, 1.85, 1.0, 1.0) < 1) {
        if (ell(u, av, 3.25, 2.0, 0.48, 0.48) < 1) return hit([16, 22, 16]);
        return hit(P.eye);
      }
      const rv = 3.0 * (1 - 0.28 * Math.max(0, (u - 0.4) / 4.6));
      if (ell(u, v, 0.4, 0, 4.6, rv) < 1) {
        if (vnoise(u * 0.55 + 4, v * 0.55, e.seed) > 0.68) return hit(P.spot);
        return hit(P.skin, 1, 0.15, av < 0.6 ? 1.08 : 1);
      }
      const x = e.ext;
      const kx = lerp(-1.2, -5.2, x);
      const ky = lerp(4.8, 3.4, x);
      const fx = lerp(-4.4, -9.8, x);
      const fy = lerp(4.6, 2.9, x);
      if (segDist(u, av, -2.6, 2.0, kx, ky) < 0.95 || segDist(u, av, kx, ky, fx, fy) < 0.7) return hit(P.skin, 1, 0, 0.84);
      if (ell(u, av, fx - 0.6, fy, 1.3, 1.1) < 1) return hit(P.skin, 0.9, 0, 0.72);
      const hx = lerp(3.8, 3.2, x);
      const hy = lerp(4.2, 4.4, x);
      if (segDist(u, av, 2.0, 2.3, hx, hy) < 0.55) return hit(P.skin, 1, 0, 0.84);
      return false;
    },
  },
  {
    id: "cranes",
    label: "Crane",
    swatch: [214, 220, 238],
    icon: {
      ink: { w: [226, 230, 240], k: [120, 126, 146], r: [222, 42, 42], y: [204, 190, 150], l: [150, 155, 170, 0.8] },
      rows: [
        "......rr.....",
        "...yyyww.....",
        ".......w.....",
        ".......w.....",
        "......ww.....",
        "...wwwwww....",
        "..kwwwwwww...",
        "..kkkwwwww...",
        "....kkwww....",
        "......l......",
        "......l......",
        "......l......",
        ".....ll......",
      ],
    },
    scale: 1.15,
    radius: 15,
    count: 8,
    speed: 5.5,
    turn: 0.5,
    phaseRate: 3.4,
    mode: "flow",
    hint: "Tap to turn the flock",
    direction: 315,
    spread: 0.12,
    trail: { chars: "'`.", color: [190, 200, 225], life: 1.0, at: [[-9, 0]] },
    variants: [
      { white: [226, 230, 240], black: [44, 46, 54], feather: [78, 82, 96], crown: [222, 42, 42] },
      { white: [214, 220, 238], black: [50, 54, 62], feather: [88, 92, 106], crown: [210, 52, 52] },
      { white: [172, 180, 196], black: [64, 68, 78], feather: [98, 104, 120], crown: [200, 56, 56] },
    ],
    prep(e) {
      e.f = 0.55 + 0.45 * Math.cos(e.phase);
      e.span = 3.5 + 9.5 * e.f;
    },
    wobble(e, t) {
      return 0.08 * Math.sin(t * 0.5 + e.seed * 2);
    },
    sample(u, v, e) {
      const av = Math.abs(v);
      const P = e.pal;
      if (u > 9.0 && u < 10.8 && av < 0.34) return hit([196, 186, 136]);
      if (ell(u, v, 8.3, 0, 0.95, 0.78) < 1) return u > 8.3 && av < 0.42 ? hit(P.crown) : hit(P.black);
      if (u > 2.3 && u <= 8.3 && av < 0.5) return hit(u > 4.6 ? P.black : P.white);
      if (ell(u, v, -1, 0, 3.8, 1.45) < 1) return hit(P.white, 1, 0.1);
      if (u < -4.4 && u > -6.0 && av < 0.9) return hit(P.black);
      if (u <= -5.6 && u > -10.5 && Math.abs(av - 0.45) < 0.32) return glyph(":|", [130, 130, 136], 0.8);
      if (av >= 1.1 && av < 1.1 + e.span) {
        const w = av - 1.1;
        const s = w / e.span;
        const uf = 1.5 - 1.7 * s - (s > 0.82 ? sq((s - 0.82) * 9) * 0.5 : 0);
        const ub = -2.5 - 1.0 * s + (s > 0.74 ? sq((s - 0.74) * 6.5) : 0);
        if (u < uf && u > ub) {
          if (u - ub < 0.55 && ((w * 1.4) | 0) & 1) return false;
          const shade = 0.72 + 0.28 * e.f;
          if (s > 0.84 || (s < 0.74 && u - ub < (uf - ub) * 0.4)) return hit(P.feather, 1, 0, shade);
          return hit(P.white, 1, 0.1, shade);
        }
      }
      return false;
    },
  },
  {
    id: "crabs",
    label: "Crab",
    swatch: [204, 82, 52],
    icon: {
      ink: { S: [204, 82, 52], d: [120, 40, 26], c: [226, 110, 70], e: [240, 230, 220], l: [204, 82, 52, 0.75] },
      rows: [
        "cc.........cc",
        "c.c.......c.c",
        "cc..e...e..cc",
        ".c..e...e..c.",
        "..cSSSSSSSc..",
        "..SSSSSSSSS..",
        "lSSSdSSSdSSSl",
        ".SSSSSSSSSSS.",
        "lSSSSSSSSSSSl",
        "..SSSSSSSSS..",
        ".l.l.....l.l.",
        "l..l.....l..l",
        ".............",
      ],
    },
    scale: 1.2,
    radius: 11,
    count: 10,
    speed: 2.8,
    turn: 2,
    phaseRate: 14,
    mode: "wander",
    hoverShy: true,
    rippleChars: ":.",
    hint: "Tap near the crabs to startle them",
    retarget: [2, 6],
    direction: 90,
    spread: 1,
    facing: Math.PI / 2,
    trail: { chars: ":.;", color: [200, 160, 120], life: 1.6, at: [[0, -5], [0, 5]] },
    variants: [
      { shell: [204, 82, 52], dark: [120, 40, 26], claw: [226, 110, 70] },
      { shell: [226, 124, 48], dark: [140, 64, 26], claw: [240, 150, 80] },
      { shell: [170, 56, 50], dark: [96, 28, 26], claw: [200, 84, 70] },
    ],
    prep(e, sway, t) {
      const walk = 0.5 + 0.5 * Math.sin(t * 0.7 + e.seed * 11);
      e.walk = e.scared > 0 ? 1 : walk > 0.3 ? walk : 0;
      e.speedMod = 1.3 * e.walk;
      e.phaseMod = e.walk;
      e.open = 0.5 + 0.5 * Math.sin(t * 1.7 + e.seed * 4);
    },
    sample(u, v, e) {
      const av = Math.abs(v);
      const P = e.pal;
      const d = ell(u, v, 0, 0, 3.0, 5.0);
      if (d < 1 && u < 3.0) {
        if (vnoise(u * 0.7, v * 0.7 + 5, e.seed) > 0.72) return hit(P.dark);
        if (d > 0.75) return hit(mix(P.shell, P.dark, 0.45));
        return hit(P.shell, 1, 0.15, u > 1 && av < 2 ? 1.15 : 1);
      }
      if (u >= 3.0 && u < 4.4 && Math.abs(av - 1.3) < 0.4) return u > 3.8 ? hit([20, 20, 20]) : hit(P.dark);
      if (segDist(u, av, 2.2, 3.0, 4.2, 4.0) < 0.7) return hit(P.claw, 1, 0, 0.9);
      if (ell(u, av, 5.6, 4.1, 1.9, 1.5) < 1) {
        if (u > 5.9 && Math.abs(av - 4.1) < 0.5 * e.open) return false;
        return hit(P.claw, 1, 0.2);
      }
      const side = v > 0 ? 0 : Math.PI;
      for (let i = 0; i < 4; i++) {
        const ub = 1.0 - i * 1.2;
        const ab = 4.5 - Math.abs(i - 1.5) * 0.2;
        const jig = 0.6 * Math.sin(e.phase + i * 1.9 + side);
        const ku = ub * 1.3 + 0.3 + jig * 0.5;
        const ut = ub * 1.85 - 0.6 + jig;
        if (segDist(u, av, ub, ab, ku, 7.3) < 0.5) return hit(P.shell, 1, 0, 0.85);
        if (segDist(u, av, ku, 7.3, ut, 9.8) < 0.45) return hit(P.dark, 1, 0, 1.15);
      }
      return false;
    },
  },
  {
    id: "fireflies",
    label: "Firefly",
    swatch: [214, 240, 90],
    icon: {
      ink: { a: [150, 140, 120, 0.8], h: [206, 112, 70], w: [190, 200, 215, 0.35], b: [104, 88, 68], G: [222, 250, 110], g: [222, 250, 110, 0.45] },
      rows: [
        "....a...a....",
        ".....a.a.....",
        ".....hhh.....",
        "..w..hhh..w..",
        ".ww.bbbbb.ww.",
        ".www.bbb.www.",
        "..ww.bbb.ww..",
        "...g.GGG.g...",
        "..g.GGGGG.g..",
        ".g..GGGGG..g.",
        "..g..GGG..g..",
        "....g...g....",
        "......g......",
      ],
    },
    scale: 1.25,
    radius: 9,
    count: 22,
    speed: 2.4,
    turn: 2.2,
    phaseRate: 2.1,
    mode: "wander",
    hoverDrawn: true,
    rippleChars: "*·",
    hint: "The fireflies follow your cursor, tap to make them flash",
    onScare(e) {
      // flash right away
      e.phase = Math.floor(e.phase / TAU) * TAU + TAU + Math.PI / 2;
    },
    retarget: [1.5, 4],
    direction: 0,
    spread: 1,
    trail: { chars: "·.", color: [200, 236, 110], life: 1.3, at: [[-3, 0]] },
    variants: [
      { glow: [214, 240, 90], body: [86, 72, 56], head: [206, 112, 70] },
      { glow: [255, 210, 90], body: [92, 70, 52], head: [214, 96, 64] },
      { glow: [150, 255, 170], body: [70, 78, 60], head: [196, 124, 80] },
    ],
    prep(e, sway, t) {
      const s = Math.max(0, Math.sin(e.phase));
      e.g = s * s * s; // brief flashes, long dark spells
      e.flap = Math.sin(t * 40 + e.seed);
      e.speedMod = 0.45 + 0.75 * (0.5 + 0.5 * Math.sin(t * 0.8 + e.seed * 7));
    },
    sample(u, v, e) {
      const av = Math.abs(v);
      const P = e.pal;
      const g = e.g;
      // the lantern at the tip of the abdomen
      if (ell(u, v, -2.4, 0, 1.25, 0.95) < 1) return hit(mix([70, 74, 40], P.glow, 0.25 + 0.75 * g), 1, 0.5 * g, 0.75 + 0.55 * g);
      if (ell(u, v, 1.8, 0, 0.7, 0.75) < 1) return hit([40, 34, 30]);
      if (ell(u, v, 1.0, 0, 0.75, 1.0) < 1) return hit(P.head);
      if (ell(u, av, -0.6, 0.5, 1.8, 0.62) < 1) return hit(P.body, 1, 0.1);
      if (ell(u, av, -0.4, 1.55 + 0.35 * e.flap, 1.3, 0.6) < 1) return hit([180, 190, 200], 0.3);
      if (u > 2.3 && u < 3.7 && Math.abs(av - 0.3 - (u - 2.3) * 0.6) < 0.32) return glyph("'`", [150, 140, 120], 0.7);
      // halo, in glyphs
      if (g > 0.04) {
        const r = Math.hypot(u + 2.4, v);
        const reach = 1.8 + 4.6 * g;
        if (r < reach) return glyph(r < 2.6 ? "*+" : "·.", P.glow, Math.min(1, (1 - r / reach) * g * 1.6));
      }
      return false;
    },
  },
  {
    id: "turtles",
    label: "Sea turtle",
    swatch: [204, 150, 72],
    icon: {
      ink: { s: [176, 170, 128], k: [30, 32, 26], R: [206, 156, 88], S: [176, 120, 60], D: [110, 70, 32], f: [150, 146, 108] },
      rows: [
        ".....sss.....",
        ".....ksk.....",
        "......s......",
        "ff..RRRRR..ff",
        ".ffRSSDSSRff.",
        "...RSDSDSR...",
        "...RSSDSSR...",
        "...RSDSDSR...",
        "...RSSDSSR...",
        "..fRSDSDSRf..",
        ".ff.RRRRR.ff.",
        "......s......",
        ".............",
      ],
    },
    scale: 1.2,
    radius: 13,
    count: 6,
    speed: 2.6,
    turn: 0.8,
    phaseRate: 2.2,
    mode: "flow",
    rippleChars: "°o",
    hint: "Tap to make the turtles paddle away",
    onScare(e) {
      // start a power stroke right away
      e.phase = Math.floor(e.phase / TAU) * TAU + TAU - Math.PI / 2;
    },
    direction: 20,
    spread: 0.35,
    trail: { chars: "o°.", color: [150, 196, 210], life: 1.6, at: [[-7, 0]] },
    variants: [
      { shell: [176, 120, 60], seam: [96, 60, 28], rim: [206, 156, 88], skin: [176, 170, 128], spot: [112, 100, 70] },
      { shell: [124, 110, 64], seam: [70, 60, 34], rim: [152, 136, 82], skin: [150, 160, 120], spot: [92, 102, 72] },
      { shell: [112, 124, 82], seam: [60, 70, 44], rim: [140, 150, 100], skin: [140, 156, 124], spot: [84, 98, 74] },
    ],
    prep(e) {
      e.sweep = Math.sin(e.phase); // -1: flippers reach forward, 1: swept back
      e.speedMod = 0.5 + 0.85 * Math.max(0, Math.cos(e.phase)); // faster on the power stroke
    },
    wobble(e, t) {
      return 0.25 * Math.sin(t * 0.3 + e.seed * 5);
    },
    sample(u, v, e) {
      const av = Math.abs(v);
      const P = e.pal;
      if (ell(u, v, 5.5, 0, 1.7, 1.3) < 1) {
        if (ell(u, av, 6.0, 0.75, 0.34, 0.34) < 1) return hit([24, 26, 22]);
        return hit(vnoise(u * 1.3, v * 1.3 + 3, e.seed) > 0.62 ? P.spot : P.skin, 1, 0.1);
      }
      if (u > 3.4 && u < 4.4 && av < 1.0) return hit(P.skin, 1, 0, 0.85);
      // shell: a rim of marginal plates around a mottled back, ridged along the spine
      const d = ell(u, v, -0.4, 0, 4.4, 3.6);
      if (d < 1) {
        if (d > 0.74) return hit(((Math.atan2(v, u + 0.4) * 4) | 0) & 1 ? P.rim : mix(P.rim, P.seam, 0.35));
        if (Math.abs(av - 1.4) < 0.3) return hit(P.seam);
        if (vnoise(u * 0.8 + 11, v * 0.8, e.seed) > 0.64) return hit(P.seam, 1, 0, 1.1);
        return hit(P.shell, 1, 0.2, av < 1.4 ? 1.08 : 1);
      }
      // front flippers: long curved blades that row back and forth
      const a = 0.15 + 0.6 * e.sweep;
      const fu = -Math.sin(a);
      const fv = Math.cos(a);
      let pu = u - 2.0;
      let pv = av - 2.9;
      let t = pu * fu + pv * fv;
      if (t > -0.3 && t < 7.2) {
        const w = 0.35 + 1.05 * (1 - t / 7.2);
        if (Math.abs(-pu * fv + pv * fu - 0.05 * t * t) < w) return hit(P.skin, 1, 0.1, 0.92);
      }
      // rear flippers: short paddles
      const b = 1.0 + 0.25 * e.sweep;
      pu = u + 3.9;
      pv = av - 2.2;
      t = pu * -Math.sin(b) + pv * Math.cos(b);
      if (t > -0.2 && t < 2.8 && Math.abs(-pu * Math.cos(b) + pv * -Math.sin(b)) < 0.35 + 0.5 * (1 - t / 2.8)) return hit(P.skin, 1, 0, 0.82);
      if (u < -4.6 && u > -6.3 && av < 0.5 * (u + 6.3)) return hit(P.skin, 1, 0, 0.82);
      return false;
    },
  },
  {
    id: "mantas",
    label: "Manta ray",
    swatch: [96, 156, 210],
    icon: {
      ink: { c: [56, 86, 128], T: [78, 116, 164], P: [206, 218, 236], t: [140, 160, 190, 0.7] },
      rows: [
        ".............",
        "....c...c....",
        "....cTTTc....",
        "...TTTTTTT...",
        ".TTTPTTTPTTT.",
        "TTTPPTTTPPTTT",
        "TTTTTTTTTTTTT",
        "T...TTTTT...T",
        ".....TTT.....",
        "......t......",
        "......t......",
        "......t......",
        "......t......",
      ],
    },
    scale: 1.3,
    radius: 16,
    count: 5,
    speed: 3.4,
    turn: 0.55,
    phaseRate: 1.5,
    mode: "flow",
    rippleChars: "~",
    hint: "Tap to send the mantas gliding off",
    direction: 300,
    spread: 0.25,
    trail: { chars: "~-", color: [120, 170, 210], life: 1.3, at: [[-1.5, -11], [-1.5, 11]] },
    variants: [
      { top: [62, 100, 144], dark: [36, 56, 88], patch: [204, 216, 234] },
      { top: [82, 84, 152], dark: [46, 44, 98], patch: [214, 208, 242] },
      { top: [52, 118, 136], dark: [28, 68, 82], patch: [198, 228, 228] },
    ],
    prep(e) {
      e.f = Math.cos(e.phase);
      e.span = 12.5 * (0.8 + 0.2 * e.f); // the wingtips rise and fall, so the span seen from above breathes
      e.speedMod = 0.85 + 0.25 * Math.max(0, Math.sin(e.phase));
    },
    wobble(e, t) {
      return 0.12 * Math.sin(t * 0.35 + e.seed * 2);
    },
    sample(u, v, e) {
      const av = Math.abs(v);
      const P = e.pal;
      if (ell(u, av, 5.0, 1.35, 1.15, 0.5) < 1) return hit(P.dark, 1, 0, 1.1);
      if (u < -4.6 && u > -15) return av < 0.4 ? glyph("-~", mix(P.top, WHITE, 0.3), 0.85 - (-4.6 - u) * 0.05) : false;
      const s = av / e.span;
      if (s >= 1) return false;
      const lead = 4.6 - 1.2 * s - 5.0 * s * s * s; // a broad head, then wings swept back to the tips
      const back = -5 + 3.4 * Math.pow(s, 0.7);
      if (u >= lead || u <= back) return false;
      const shade = (0.8 + 0.2 * e.f) * (1.06 - 0.22 * s);
      if (ell(u, av, 3.7, 1.55, 0.4, 0.4) < 1) return hit([16, 20, 28]);
      if (s > 0.16 && s < 0.5 && u < lead - 0.8 && u > lead - 2.8 && u > back + 1) return hit(P.patch, 1, 0.1, shade);
      if (lead - u < 0.55 || u - back < 0.55) return hit(P.dark, 1, 0, shade);
      return hit(P.top, 1, 0.08, shade);
    },
  },
  {
    id: "unicorns",
    label: "Unicorn",
    swatch: [255, 150, 210],
    icon: {
      ink: { H: [250, 214, 110], E: [226, 220, 240], W: [240, 238, 250], k: [50, 36, 70], R: [255, 122, 150], O: [255, 178, 96], Y: [255, 226, 112], G: [132, 224, 150], B: [108, 186, 255], P: [178, 140, 255] },
      rows: [
        "...........H.",
        "..........H..",
        ".....E...H...",
        "....RWWWWW...",
        "...ROWWWkWW..",
        "..ROYWWWWWWW.",
        ".ROYGWWWWWWWW",
        "ROYGBWWW.WWWW",
        "OYGBPWWW..WW.",
        "YGBP.WWW.....",
        "GBP..WWW.....",
        "BP...WWW.....",
        "P....WWW.....",
      ],
    },
    scale: 1.1,
    radius: 12,
    count: 7,
    speed: 6.5,
    turn: 1,
    phaseRate: 6.5,
    mode: "flow",
    side: true,
    rippleChars: "*+·",
    hint: "Tap to send the unicorns galloping off in a burst of sparkles",
    direction: 90,
    spread: 0.2,
    // a six-band rainbow streams from the rump; sparkles twinkle along its edges
    rainbow: { at: [-4.6, -0.2], length: 34 },
    trail: { chars: "*+·", color: [255, 246, 220], life: 1.4, at: [[-6, -3.4], [-6, 3.0]] },
    variants: [
      { coat: [240, 238, 250], shade: [196, 192, 222], horn: [250, 214, 110], hoof: [176, 164, 200] },
      { coat: [252, 224, 238], shade: [216, 178, 204], horn: [255, 226, 140], hoof: [190, 150, 180] },
      { coat: [224, 228, 255], shade: [178, 184, 226], horn: [240, 206, 120], hoof: [150, 156, 200] },
    ],
    prep(e) {
      e.bob = -0.5 * Math.abs(Math.sin(e.phase)); // rises on each stride
    },
    wobble(e, t) {
      return 0.22 * Math.sin(t * 0.5 + e.seed * 3);
    },
    sample(u, v, e) {
      const P = e.pal;
      v -= e.bob;
      // horn: a thin golden spiral, pointing up and forward
      const hu = u - 7.2;
      const hv = v + 5.9;
      const ht = hu * 0.581 - hv * 0.814;
      if (ht > 0 && ht < 3.4 && Math.abs(hu * 0.814 + hv * 0.581) < 0.12 + 0.42 * (1 - ht / 3.4)) {
        return hit(P.horn, 1, 0.4, ((ht * 2.6) | 0) & 1 ? 1.12 : 0.82);
      }
      if (ell(u, v, 7.45, -5.35, 0.32, 0.32) < 1) return hit([46, 34, 66]);
      if (ell(u, v, 7.0, -5.0, 1.55, 1.15) < 1 || ell(u, v, 8.5, -4.35, 1.1, 0.8) < 1) return hit(P.coat, 1, 0.15);
      if (segDist(u, v, 6.3, -5.8, 6.0, -7.0) < 0.42) return hit(P.shade);
      // mane: rainbow locks along the back of the neck
      const mt = clamp(((u - 6.2) * -3.3 + (v + 6.3) * 4.0) / 27.0, 0, 1);
      const mx = lerp(6.2, 2.9, mt);
      const my = lerp(-6.3, -2.3, mt);
      if (Math.hypot(u - mx, v - my) < 0.85 + 0.35 * Math.sin(mt * 9 - e.phase * 1.5)) return hit(rainbowAt(mt), 1, 0.2);
      if (segDist(u, v, 4.1, -1.2, 6.3, -4.6) < 1.35 || ell(u, v, 3.8, -0.4, 1.8, 2.0) < 1) return hit(P.coat, 1, 0.1);
      if (ell(u, v, 0, 0, 5.3, 2.7) < 1) return hit(P.coat, 1, 0.12, v > 1.6 ? 0.86 : 1);
      // tail: rainbow bands that stream back and wave
      if (u < -4.4 && u > -10.8) {
        const s = (-4.4 - u) / 6.4;
        const vc = -1.2 + 2.6 * s * s + 0.8 * Math.sin(s * 5 - e.phase * 1.2) * s;
        const hw = 1.25 - 0.55 * s;
        if (Math.abs(v - vc) < hw) return hit(rainbowAt((v - vc + hw) / (2 * hw)), 1, 0.2);
      }
      // legs: near pair first so they sit in front of the far pair
      for (const [x, y, off, near] of UNICORN_LEGS) {
        const th = 0.6 * Math.sin(e.phase + off);
        const fold = 0.95 * Math.max(0, Math.sin(e.phase + off + 1.4));
        const kx = x + 2.1 * Math.sin(th);
        const ky = y + 2.1 * Math.cos(th);
        const th2 = x > 0 ? th - fold : th + fold * 0.8;
        const fx = kx + 2.4 * Math.sin(th2);
        const fy = ky + 2.4 * Math.cos(th2);
        const shade = near ? 1 : 0.72;
        if (segDist(u, v, x, y, kx, ky) < 0.62) return hit(P.coat, 1, 0, shade * 0.95);
        if (segDist(u, v, kx, ky, fx, fy) < 0.45) {
          return Math.hypot(u - fx, v - fy) < 0.6 ? hit(P.hoof, 1, 0, shade) : hit(P.coat, 1, 0, shade * 0.9);
        }
      }
      return false;
    },
  },
  {
    id: "dragons",
    label: "Dragon",
    swatch: [232, 84, 52],
    icon: {
      ink: { W: [112, 30, 34], B: [176, 44, 38], Y: [236, 176, 96], h: [250, 204, 96], e: [255, 224, 90], f: [255, 150, 50], F: [255, 236, 150] },
      rows: [
        "..W....W.....",
        "..WW..WW.....",
        "..WWWWWW..h..",
        "...WWWWW.hBB.",
        "....WWW.BBeBF",
        "...BBBBBBBBff",
        "..BBBBBBB..Ff",
        "BBYYYYYY....f",
        "B..B...B.....",
        "B............",
        ".B...........",
        "..BB.........",
        ".............",
      ],
    },
    scale: 1.05,
    radius: 19,
    count: 5,
    speed: 5,
    turn: 0.9,
    phaseRate: 3.6,
    mode: "flow",
    side: true,
    rippleChars: "*^",
    hint: "Tap to make the dragons breathe fire",
    onScare(e) {
      e.fireUntil = simTime + 0.9;
    },
    direction: 90,
    spread: 0.25,
    trail: { chars: "°·.", color: [160, 140, 132], life: 1.2, at: [[-14, 1.6]] },
    variants: [
      { body: [176, 44, 38], belly: [236, 176, 96], wing: [112, 30, 34], spike: [250, 204, 96] },
      { body: [52, 140, 76], belly: [196, 224, 124], wing: [30, 88, 54], spike: [232, 222, 120] },
      { body: [92, 64, 140], belly: [196, 160, 236], wing: [58, 40, 96], spike: [210, 180, 255] },
    ],
    prep(e, sway, t) {
      e.wing = lerp(-0.55, 1.15, 0.5 + 0.5 * Math.sin(e.phase)); // wing angle above level
      e.speedMod = 0.8 + 0.35 * Math.max(0, -Math.cos(e.phase)); // the downstroke pushes
      // a burst of fire every so often; a tap sets one off at once
      const cycle = (t * 0.22 + e.seed * 0.013) % 1;
      e.fire = t < (e.fireUntil || 0) ? 1 : cycle < 0.14 ? Math.sin((cycle / 0.14) * Math.PI) : 0;
      e.t = t;
    },
    wobble(e, t) {
      return 0.2 * Math.sin(t * 0.45 + e.seed * 2);
    },
    sample(u, v, e) {
      const P = e.pal;
      if (e.fire > 0.05 && u > 10.8) {
        const d = u - 10.8;
        const len = 7.5 * e.fire;
        const cv = -2.4 + 0.12 * d + 0.25 * Math.sin(d * 1.7 - e.t * 14);
        const w = 0.35 + 0.42 * d;
        if (d < len && Math.abs(v - cv) < w) {
          const heat = 1 - d / len;
          const c = heat > 0.66 ? [255, 236, 150] : heat > 0.33 ? [255, 150, 50] : [220, 60, 36];
          if (heat > 0.45 && Math.abs(v - cv) < w * 0.55) return hit(c, 0.95, 0.6, 1.1);
          return glyph("*^~", c, 0.5 + 0.5 * heat);
        }
      }
      if (segDist(u, v, 7.7, -3.7, 6.2, -5.1) < 0.32 || segDist(u, v, 8.4, -3.8, 7.4, -5.3) < 0.28) return hit(P.spike, 1, 0.2);
      if (ell(u, v, 8.75, -3.25, 0.3, 0.26) < 1) return hit([255, 224, 90], 1, 0.6, 1.2);
      if (ell(u, v, 8.3, -3.0, 1.75, 1.05) < 1 || ell(u, v, 10.0, -2.85, 1.25, 0.6) < 1) return hit(P.body, 1, 0.15);
      if (ell(u, v, 9.7, -2.15 + 0.5 * e.fire, 1.15, 0.42) < 1) return hit(P.belly, 1, 0, 0.9);
      if (segDist(u, v, 3.4, -0.6, 7.0, -2.7) < 1.1) return hit(P.body, 1, 0.1);
      // the near wing: a membrane from shoulder to tip and back to the hip, scalloped
      const tx = -1.8;
      const ty = -1.4 - 8.8 * Math.sin(e.wing);
      if (inTri(u, v, 1.4, -1.4, tx, ty, -3.4, -0.9)) {
        const ex = -3.4 - tx;
        const ey = -0.9 - ty;
        const len = Math.hypot(ex, ey);
        const q = clamp(((u - tx) * ex + (v - ty) * ey) / (len * len), 0, 1);
        const edge = Math.abs((u - tx) * ey - (v - ty) * ex) / len;
        if (edge >= 0.9 * Math.abs(Math.sin(q * Math.PI * 3))) {
          if (segDist(u, v, 1.4, -1.4, tx, ty) < 0.4) return hit(P.body, 1, 0, 0.9);
          return hit(P.wing, 0.95, 0.05, 0.85 + 0.25 * ((e.wing + 0.55) / 1.7));
        }
      }
      if (ell(u, v, 0, 0, 4.6, 1.9) < 1) {
        if (v > 0.7) return hit(P.belly, 1, 0.1, ((u * 1.4) | 0) & 1 ? 1 : 0.88);
        return hit(P.body, 1, 0.15, vnoise(u * 0.9, v * 0.9, e.seed) > 0.66 ? 0.8 : 1);
      }
      if (Math.abs(u) < 4.2) {
        const top = -1.9 * Math.sqrt(1 - sq(u / 4.6));
        const tooth = 1 - Math.abs(((u * 0.9 + 10) % 1) * 2 - 1);
        if (v < top && v > top - 0.9 * tooth) return hit(P.spike, 1, 0.2);
      }
      if (segDist(u, v, 2.0, 1.3, 2.9, 2.6) < 0.45 || segDist(u, v, -2.6, 1.2, -1.6, 2.7) < 0.5) return hit(P.body, 1, 0, 0.85);
      // tail, waving, with a spade at the tip
      if (u < -3.8 && u > -15.4) {
        const s = Math.min(1, (-3.8 - u) / 10.7);
        const cv = 0.3 + 1.2 * s + 0.9 * Math.sin(s * 4.5 - e.phase * 0.8) * s;
        if (Math.abs(v - cv) < 1.25 * (1 - s) + 0.18) return hit(v - cv > 0.3 * (1 - s) ? P.belly : P.body, 1, 0.1);
        const ce = 1.5 + 0.9 * Math.sin(4.5 - e.phase * 0.8);
        if (Math.abs(u + 14.4) + Math.abs(v - ce) * 1.3 < 1.0) return hit(P.spike, 1, 0.2);
      }
      return false;
    },
  },
  {
    id: "phoenixes",
    label: "Phoenix",
    swatch: [255, 128, 40],
    icon: {
      ink: { C: [255, 244, 190], Y: [255, 214, 90], O: [255, 150, 48], R: [214, 48, 30] },
      rows: [
        "......Y......",
        ".....YCY.....",
        "R....OCO....R",
        "RO..OOCOO..OR",
        "ROOOOYCYOOOOR",
        ".ROOYYCYYOOR.",
        "..RROYCYORR..",
        "....OYCYO....",
        ".....OCO.....",
        "....O.C.O....",
        "...R..O..R...",
        "..R...R...R..",
        ".R....R....R.",
      ],
    },
    scale: 1.15,
    radius: 16,
    count: 6,
    speed: 5.2,
    turn: 0.7,
    phaseRate: 3.2,
    mode: "flow",
    rippleChars: "*^",
    hint: "Tap to make the phoenixes flare",
    onScare(e) {
      e.flareAt = simTime;
    },
    direction: 30,
    spread: 0.2,
    trail: { chars: "*·'", color: [255, 150, 60], life: 1.4, at: [[-13, -1.2], [-13, 1.2], [-11, 0]] },
    variants: [
      { core: [255, 238, 150], mid: [255, 150, 48], tip: [214, 48, 30] },
      { core: [224, 246, 255], mid: [96, 176, 255], tip: [64, 64, 220] },
      { core: [255, 226, 255], mid: [224, 112, 255], tip: [132, 40, 204] },
    ],
    prep(e, sway, t) {
      e.f = 0.55 + 0.45 * Math.cos(e.phase);
      e.span = 4 + 9.5 * e.f;
      e.t = t;
      e.glow = 1 + 0.5 * clamp(1 - (t - (e.flareAt ?? -9)) / 1.2, 0, 1);
    },
    wobble(e, t) {
      return 0.12 * Math.sin(t * 0.6 + e.seed * 3);
    },
    sample(u, v, e) {
      const av = Math.abs(v);
      const P = e.pal;
      const flick = 0.82 + 0.36 * vnoise(u * 0.7 + e.t * 5, v * 0.7 - e.t * 3, e.seed);
      if (u > 6.6 && u < 7.8 && av < 0.4 - (u - 6.6) * 0.3) return hit([250, 214, 120], 1, 0.3, e.glow);
      if (ell(u, v, 5.9, 0, 0.95, 0.8) < 1) return ell(u, av, 6.2, 0.42, 0.18, 0.18) < 1 ? hit([40, 20, 10]) : hit(P.core, 1, 0.5, e.glow);
      if (u > 3.4 && u < 5.2 && av < 0.3 + (5.2 - u) * 0.35) return glyph("^*", fireColor(P, 0.3 + (5.2 - u) * 0.3), 0.9);
      if (ell(u, v, 2.0, 0, 3.4, 1.35) < 1) return hit(fireColor(P, (av / 1.35) * 0.5), 1, 0.4, e.glow * flick);
      // tail: three streamers of flame
      if (u < -1.0 && u > -14.5) {
        const s = (-1.0 - u) / 13.5;
        for (let k = -1; k <= 1; k++) {
          const cv = k * (0.5 + 2.6 * s) + 0.7 * Math.sin(s * 6 - e.phase * 1.3 + k) * s;
          if (Math.abs(v - cv) < 0.75 * (1 - s) + 0.2) {
            if (s < 0.6) return hit(fireColor(P, 0.2 + s), 1, 0.3, e.glow * flick);
            return glyph("~^*", fireColor(P, 0.3 + s * 0.7), (1 - s) * 1.6);
          }
        }
      }
      // wings: feathers of fire, hottest at the root
      if (av >= 1.0 && av < 1.0 + e.span) {
        const w = av - 1.0;
        const s = w / e.span;
        const uf = 3.0 - 1.8 * s;
        const ub = -1.4 - 2.6 * s + 0.9 * Math.abs(Math.sin(w * 1.6));
        if (u < uf && u > ub) {
          if (s > 0.8 && u - ub < 0.8) return glyph("^*", fireColor(P, 1), 0.8);
          return hit(fireColor(P, s * 0.85 + ((uf - u) / (uf - ub)) * 0.25), 1, 0.35, (0.78 + 0.22 * e.f) * e.glow * flick);
        }
      }
      return false;
    },
  },
  {
    id: "ghosts",
    label: "Ghost",
    swatch: [200, 212, 255],
    icon: {
      ink: { G: [226, 232, 255], S: [160, 172, 226], k: [24, 26, 52] },
      rows: [
        ".............",
        "....SGGGS....",
        "...GGGGGGG...",
        "..SGGGGGGGS..",
        "..GGkkGkkGG..",
        "..GGkkGkkGG..",
        "..GGGGGGGGG..",
        "..GGGGkGGGG..",
        "..GGGGGGGGG..",
        "..GGGGGGGGG..",
        "..SGGGGGGGS..",
        "..G.GG.GG.G..",
        "..S..S..S..S.",
      ],
    },
    scale: 1.45,
    radius: 8,
    count: 8,
    speed: 2.2,
    turn: 1.3,
    phaseRate: 2.4,
    mode: "wander",
    side: true,
    rippleChars: "oO",
    hint: "The ghosts fade away when your cursor comes close",
    retarget: [2, 5],
    direction: 90,
    spread: 1,
    trail: { chars: "~·", color: [190, 200, 240], life: 1.2, at: [[-2.5, 4.2]] },
    variants: [
      { body: [226, 232, 255], shade: [160, 172, 226] },
      { body: [204, 255, 224], shade: [120, 200, 160] },
      { body: [234, 214, 255], shade: [170, 142, 226] },
    ],
    prep(e, sway, t) {
      // they fade as the cursor comes near
      let target = 1;
      if (pointer.active) target = clamp((Math.hypot(pointer.x - e.x, pointer.y - e.y) / R.dpr - 60) / 220, 0.12, 1);
      e.vis = e.vis === undefined ? target : lerp(e.vis, target, 0.08);
      e.bob = 0.6 * Math.sin(t * 1.6 + e.seed);
    },
    sample(u, v, e) {
      const P = e.pal;
      v -= e.bob;
      u += 0.35 * (v + 1); // the hem trails behind as it drifts
      const a = 0.82 * e.vis;
      if (ell(u, v, 1.1, -2.0, 0.42, 0.68) < 1 || ell(u, v, 2.35, -2.05, 0.38, 0.64) < 1) return hit([20, 22, 44], a);
      const spooked = e.scared > 0.05;
      if (ell(u, v, 1.9, -0.5, spooked ? 0.55 : 0.4, spooked ? 0.75 : 0.3) < 1) return hit([20, 22, 44], a);
      if (ell(u, v, 3.2, 0.3, 1.1, 0.55) < 1) return hit(P.body, a, 0.1, 0.92);
      const hw = 2.9;
      if (Math.abs(u) > hw) return false;
      const top = -2.2 - 2.4 * Math.sqrt(1 - sq(u / hw));
      const hem = 3.4 + 0.6 * Math.sin(u * 2.1 - e.phase * 2);
      if (v > hem && v < hem + 1.4 && ((u * 1.5 + 10) | 0) & 1) return glyph("~", P.shade, a * 0.6);
      if (v < top || v > hem) return false;
      return hit(Math.abs(u) > hw - 0.6 || v < top + 0.6 ? P.shade : P.body, a, 0.12);
    },
  },
  {
    id: "whales",
    label: "Whale",
    swatch: [86, 136, 204],
    icon: {
      ink: { W: [70, 100, 150], D: [44, 62, 96], P: [170, 190, 220], k: [16, 20, 30], s: [210, 230, 250, 0.85] },
      rows: [
        "...s.s.......",
        "....s........",
        "...s.s.......",
        "............D",
        ".WWWWWWW...DD",
        "WWWWWWWWWW.DD",
        "WkWWWWWWWWWWD",
        "WWWWWWWWWWWD.",
        ".PPPPPPPWWD..",
        "..PPPPP......",
        "....D........",
        "...D.........",
        ".............",
      ],
    },
    scale: 1.2,
    radius: 17,
    count: 3,
    speed: 2,
    turn: 0.35,
    phaseRate: 1.3,
    mode: "flow",
    rippleChars: "~o",
    hint: "Tap to make the whales dive",
    onScare(e) {
      e.diveAt = simTime;
    },
    direction: 80,
    spread: 0.3,
    trail: { chars: "~-", color: [130, 170, 210], life: 1.8, at: [[-14, 0]] },
    variants: [
      { top: [86, 114, 162], pale: [178, 198, 228], dark: [58, 78, 116] },
      { top: [112, 120, 136], pale: [210, 214, 224], dark: [76, 82, 96] },
      { top: [70, 104, 124], pale: [170, 212, 222], dark: [46, 70, 86] },
    ],
    prep(e, sway, t) {
      e.beat = Math.cos(e.phase);
      e.dive = clamp(1 - (t - (e.diveAt ?? -9)) / 3.5, 0, 1);
      const cycle = (t * 0.11 + e.seed * 0.0137) % 1;
      e.spout = e.dive > 0 ? 0 : cycle < 0.09 ? cycle / 0.09 : 0; // rises from 0 to 1, then stops
      e.speedMod = 1 + 0.8 * e.dive;
    },
    wobble(e, t) {
      return 0.1 * Math.sin(t * 0.25 + e.seed);
    },
    sample(u, v, e) {
      const P = e.pal;
      const dim = 1 - 0.6 * e.dive; // diving: it sinks into the dark
      const a = 1 - 0.45 * e.dive;
      if (e.spout > 0) {
        const r = Math.hypot(u - 8.6, v);
        const out = 0.8 + 4.2 * e.spout;
        if (r < out && r > out - 1.8) return glyph("o°.:", [210, 230, 250], (1 - e.spout) * 0.9 + 0.1);
      }
      const vv = v - 0.5 * Math.sin(e.phase) * sq(clamp((4 - u) / 16, 0, 1));
      const av = Math.abs(vv);
      let hw = 0;
      if (u > 4) hw = 3.6 * Math.sqrt(Math.max(0, 1 - sq((u - 4) / 8.4)));
      else if (u > -10.5) hw = 0.6 + 3.0 * Math.pow((u + 10.5) / 14.5, 1.1);
      if (av < hw) {
        if (u > 8.2 && u < 9.0 && av > 0.15 && av < 0.6) return hit(P.dark, a, 0, dim);
        if (av > hw - 0.5) return hit(P.dark, a, 0, dim);
        return hit(vnoise(u * 0.6, vv * 0.6, e.seed) > 0.72 ? P.pale : P.top, a, 0.12, dim * (av < 0.8 ? 1.08 : 1));
      }
      // long pectoral fins, rowing a little with the tail
      const fx = 0.4 - 0.5 * e.beat;
      if (u < 5.6 && av > 2) {
        const d = segDist(u, av, 5.0, 2.9, fx, 10.0);
        const q = clamp(((u - 5.0) * (fx - 5.0) + (av - 2.9) * 7.1) / (sq(fx - 5.0) + 50.41), 0, 1);
        const w = 1.1 - 0.7 * q;
        if (d < w) return hit(d > w - 0.4 ? P.pale : P.top, a, 0.1, dim);
      }
      // flukes: they foreshorten as the tail beats up and down
      if (u < -10.0 && u > -15.5) {
        const span = 5.6 * (0.72 + 0.28 * Math.abs(e.beat));
        const s = av / span;
        if (s < 1) {
          const lead = -10.2 - 3.6 * Math.pow(s, 1.6);
          const back = -12.6 - 1.2 * s + (s < 0.12 ? (0.12 - s) * 7 : 0);
          if (u < lead && u > back) return hit(u - back < 0.45 ? P.dark : P.top, a, 0.1, dim * 0.95);
        }
      }
      return false;
    },
  },
  {
    id: "sharks",
    label: "Shark",
    swatch: [120, 140, 164],
    icon: {
      ink: { S: [110, 124, 142], F: [80, 92, 108], P: [200, 208, 220], k: [16, 18, 22] },
      rows: [
        ".............",
        "......F......",
        ".....FF......",
        "....FFF.....F",
        "..SSSSSSSS.FF",
        ".SkSSSSSSSSFF",
        "SSSSSSSSSSSSF",
        ".PPPPPPSSSS.F",
        "..PPPP.F.....",
        "........F....",
        ".............",
        ".............",
        ".............",
      ],
    },
    scale: 1.15,
    radius: 13,
    count: 5,
    speed: 5,
    turn: 1.5,
    phaseRate: 3.2,
    mode: "wander",
    hoverDrawn: { near: 150, reach: 560, swirl: 1.6 },
    rippleChars: "~",
    hint: "The sharks circle your cursor",
    retarget: [2, 5],
    direction: 0,
    spread: 1,
    trail: { chars: "~-", color: [130, 170, 210], life: 1.4, at: [[-11, 0]] },
    variants: [
      { top: [132, 146, 164], fin: [100, 112, 128], eye: [16, 18, 22] },
      { top: [96, 138, 190], fin: [70, 104, 150], eye: [14, 16, 24] },
      { top: [156, 146, 124], fin: [120, 110, 92], eye: [16, 14, 12], hammer: true },
    ],
    prep(e) {
      e.speedMod = 0.85 + 0.3 * Math.max(0, Math.cos(e.phase));
    },
    sample(u, v, e) {
      const P = e.pal;
      const vv = v - 0.9 * Math.sin(e.phase - u * 0.32) * sq(clamp((2 - u) / 11, 0, 1));
      const av = Math.abs(vv);
      if (P.hammer && u > 5.6 && u < 7.2 && av < 3.4) {
        if (av > 2.7 && u > 6.0 && u < 6.8) return hit(P.eye);
        return hit(P.top, 1, 0.1, av > 2.8 ? 0.85 : 1);
      }
      let hw = 0;
      if (u > 1.5) hw = 1.95 * Math.sqrt(Math.max(0, 1 - sq((u - 1.5) / (P.hammer ? 5.8 : 7.0))));
      else if (u > -8.4) hw = 0.38 + 1.57 * Math.pow((u + 8.4) / 9.9, 1.2);
      if (av < hw) {
        if (!P.hammer && u > 5.6 && u < 6.5 && av > hw - 0.75 && av < hw - 0.15) return hit(P.eye);
        if (u > -2.0 && u < 1.8 && av < 0.38) return hit(P.fin, 1, 0, 0.9); // dorsal fin, seen from above
        return hit(P.top, 1, 0.15, av > hw - 0.45 ? 0.82 : 1.04);
      }
      if (inTri(u, av, 2.6, 1.5, -1.8, 5.2, 0.0, 1.4)) return hit(P.fin);
      if (u <= -8.0 && u > -12.2) {
        const s = (-8 - u) / 4.2;
        if (av < 0.45 + 0.9 * s && !(s > 0.6 && av < (s - 0.6) * 1.8)) return hit(P.fin);
      }
      return false;
    },
  },
  {
    id: "octopuses",
    label: "Octopus",
    swatch: [214, 88, 96],
    icon: {
      ink: { O: [204, 72, 64], o: [244, 150, 120], E: [250, 226, 150], k: [20, 16, 18] },
      rows: [
        "....OOOOO....",
        "...OOoOOOO...",
        "..OOOOOOoOO..",
        "..OOOOOOOOO..",
        "..OEkOOOEkO..",
        "..OOOOOOOOO..",
        "...OOOOOOO...",
        ".O.O.O.O.O.O.",
        "O..O.O.O.O..O",
        ".O.O..O..O.O.",
        "..O.O.O.O.O..",
        ".O..O...O..O.",
        ".............",
      ],
    },
    scale: 1.1,
    radius: 12,
    count: 6,
    speed: 2.4,
    turn: 1.4,
    phaseRate: 1.8,
    mode: "wander",
    rippleChars: "@%",
    hint: "Tap to make the octopuses squirt ink",
    onScare(e) {
      inkPuff(e);
    },
    retarget: [2, 6],
    direction: 0,
    spread: 1,
    trail: { chars: "°o.", color: [170, 200, 220], life: 1.4, at: [[-7, 0]] },
    variants: [
      { body: [204, 72, 64], spot: [244, 150, 120], eye: [250, 226, 150] },
      { body: [140, 72, 176], spot: [206, 148, 236], eye: [236, 230, 170] },
      { body: [212, 184, 104], spot: [70, 150, 255], eye: [250, 240, 190], rings: true },
    ],
    prep(e) {
      e.spread = 0.5 + 0.45 * (0.5 + 0.5 * Math.sin(e.phase));
      e.speedMod = 0.3 + 1.4 * Math.max(0, Math.cos(e.phase)); // a push each time the arms close
    },
    sample(u, v, e) {
      const P = e.pal;
      const av = Math.abs(v);
      if (ell(u, av, 1.0, 1.7, 0.6, 0.55) < 1) return ell(u, av, 1.05, 1.75, 0.22, 0.4) < 1 ? hit([20, 16, 18]) : hit(P.eye);
      const md = ell(u, v, 3.0, 0, 3.4, 2.3);
      if (md < 1) {
        const n = vnoise(u * 0.8, v * 0.8, e.seed);
        if (P.rings) return hit(n > 0.6 && n < 0.7 ? P.spot : P.body, 1, 0.2);
        return hit(n > 0.68 ? P.spot : P.body, 1, 0.2, md > 0.75 ? 0.85 : 1);
      }
      // eight arms trailing back from under the head, curling as they go
      const bx = u - 0.2;
      const r = Math.hypot(bx, v);
      if (r <= 0.6) return hit(P.body);
      const phi = Math.atan2(v, -bx);
      for (let i = 0; i < 8; i++) {
        if (r > 8.4 + 2.2 * hash2(i, 0, e.seed)) continue;
        const base = ((i - 3.5) / 3.5) * e.spread * 1.9;
        const curl = 0.45 * Math.sin(e.phase * 1.2 - r * 0.55 + i * 1.3) * (r / 10);
        const w = (0.85 * (1 - r / 10.5) + 0.18) / Math.max(r, 0.8);
        const d = Math.abs(angleDiff(phi, base + curl));
        if (d < w) {
          if (P.rings && hash2((r * 1.5) | 0, i, e.seed) > 0.6) return hit(P.spot);
          return hit(P.body, 1, 0.1, d < w * 0.4 ? 1.05 : 0.85);
        }
      }
      return false;
    },
  },
  {
    id: "axolotls",
    label: "Axolotl",
    swatch: [250, 160, 190],
    icon: {
      ink: { G: [236, 88, 128], B: [250, 196, 212], k: [24, 20, 26], m: [200, 120, 140] },
      rows: [
        ".............",
        "G.G.......G.G",
        ".GG.......GG.",
        "GGGBBBBBBBGGG",
        ".GBBBBBBBBBG.",
        "GGBkBBBBBkBGG",
        ".GBBBBBBBBBG.",
        "..BBBmmmBBB..",
        "...BBBBBBB...",
        "....B...B....",
        ".............",
        ".............",
        ".............",
      ],
    },
    scale: 1.35,
    radius: 11,
    count: 7,
    speed: 2.2,
    turn: 1.6,
    phaseRate: 4,
    mode: "wander",
    rippleChars: "°o",
    hint: "Tap to make the axolotls wiggle away",
    retarget: [2, 5],
    direction: 0,
    spread: 1,
    trail: { chars: "°o.", color: [200, 200, 230], life: 1.3, at: [[-9, 0]] },
    variants: [
      { body: [250, 196, 212], gill: [236, 88, 128], fin: [255, 226, 234] },
      { body: [250, 214, 132], gill: [240, 132, 72], fin: [255, 236, 190] },
      { body: [104, 98, 120], gill: [176, 84, 128], fin: [150, 142, 166] },
      { body: [180, 190, 244], gill: [122, 108, 226], fin: [214, 218, 252] },
    ],
    prep(e) {
      e.speedMod = 0.4 + 0.9 * Math.max(0, Math.sin(e.phase * 0.5)); // swims in spurts
    },
    sample(u, v, e) {
      const P = e.pal;
      const vv = v - 0.8 * Math.sin(e.phase - u * 0.6) * sq(clamp((-1 - u) / 8, 0, 1));
      const av = Math.abs(vv);
      // feathery gills, three a side
      for (let g = 0; g < 3; g++) {
        const ang = 0.35 + g * 0.5 + 0.12 * Math.sin(e.phase * 0.7 + g);
        const gx = -Math.sin(ang) * 2.8;
        const gy = Math.cos(ang) * 2.8;
        const d = segDist(u, av, 3.4, 1.8, 3.4 + gx, 1.8 + gy);
        if (d < 0.42) return hit(P.gill, 1, 0.2);
        const along = ((u - 3.4) * gx + (av - 1.8) * gy) / 7.84;
        if (d < 0.95 && along > 0.15 && Math.sin(along * 22) > 0) return hit(P.gill, 0.75, 0, 0.85);
      }
      if (ell(u, vv, 4.1, 0, 1.9, 2.2) < 1) return ell(u, av, 4.7, 1.45, 0.28, 0.28) < 1 ? hit([24, 20, 26]) : hit(P.body, 1, 0.2);
      if (ell(u, vv, -0.5, 0, 3.6, 1.35) < 1) return hit(P.body, 1, 0.15, av < 0.4 ? 1.06 : 1);
      if (segDist(u, av, 1.5, 1.1, 2.3, 2.6) < 0.38 || segDist(u, av, -2.4, 1.0, -1.8, 2.5) < 0.38) return hit(P.body, 1, 0, 0.88);
      if (u < -3.6 && u > -10) {
        const s = (-3.6 - u) / 6.4;
        if (av < 0.9 * (1 - s) + 0.2) return hit(P.body, 1, 0.1, 0.95);
        if (av < 1.6 * (1 - s * 0.6)) return hit(P.fin, 0.6);
      }
      return false;
    },
  },
  {
    id: "elves",
    label: "Elf",
    swatch: [90, 200, 110],
    icon: {
      ink: { b: [250, 214, 110], H: [200, 40, 50], w: [240, 240, 240], S: [240, 200, 170], E: [226, 178, 148], k: [30, 24, 30], m: [130, 40, 52] },
      rows: [
        "........b....",
        ".......HH....",
        "......HHH....",
        ".....HHHH....",
        "....HHHHHH...",
        "...wwwwwwww..",
        "E..SSSSSSS..E",
        ".EESkSSSkSEE.",
        "..ESSSSSSSE..",
        "...SmSSSmS...",
        "....SmmmS....",
        ".....SSS.....",
        ".............",
      ],
    },
    scale: 1.5,
    radius: 9,
    count: 9,
    speed: 6.5,
    turn: 2.6,
    phaseRate: 9,
    mode: "wander",
    side: true,
    sneaky: true,
    rippleChars: "hi",
    hint: "Keep still and the elves sneak up on you. Move, and they scatter",
    retarget: [1, 3],
    direction: 90,
    spread: 1,
    trail: { chars: "*·", color: [250, 214, 110], life: 0.9, at: [[-2.4, -8]] },
    variants: [
      { tunic: [56, 150, 72], hat: [200, 40, 50], skin: [240, 200, 170], stripe: [236, 236, 236] },
      { tunic: [190, 46, 52], hat: [48, 140, 70], skin: [204, 152, 112], stripe: [250, 214, 110] },
      { tunic: [70, 96, 190], hat: [140, 60, 170], skin: [150, 102, 74], stripe: [236, 236, 236] },
    ],
    prep(e, sway, t) {
      e.bob = -1.1 * Math.abs(Math.sin(e.phase * 0.5)); // a bouncy little run
      e.flop = 0.5 * Math.sin(t * 3 + e.seed); // the tip of the hat flops about
    },
    sample(u, v, e) {
      const P = e.pal;
      v -= e.bob;
      // pointy hat with a bell on the end
      const hx = -2.6 + e.flop;
      if (ell(u, v, hx - 0.1, -8.4, 0.45, 0.45) < 1) return hit([250, 214, 110], 1, 0.6, 1.15);
      if (inTri(u, v, -1.3, -4.1, 1.5, -4.1, hx, -8.1)) return hit(P.hat, 1, 0.15);
      if (Math.abs(v + 4.1) < 0.4 && u > -1.5 && u < 1.7) return hit([240, 240, 240]);
      // head: a pointed ear, a sly eye, a grin and a pointy nose
      if (inTri(u, v, -0.4, -3.6, -0.4, -2.7, -2.5, -4.4)) return hit(mix(P.skin, [120, 70, 60], 0.15));
      if (ell(u, v, 0.9, -3.25, 0.22, 0.28) < 1) return hit([30, 24, 30]);
      if (segDist(u, v, 0.6, -2.45, 1.3, -2.75) < 0.2) return hit([130, 40, 52]);
      if (ell(u, v, 1.5, -3.0, 0.45, 0.28) < 1 || ell(u, v, 0.2, -3.1, 1.25, 1.1) < 1) return hit(P.skin, 1, 0.1);
      // arms swing as it runs
      const sw = 0.9 * Math.sin(e.phase);
      if (segDist(u, v, 0.1, -1.6, 0.1 + 1.6 * Math.sin(sw), -1.6 + 1.6 * Math.cos(sw)) < 0.32) return hit(P.tunic, 1, 0, 0.85);
      // tunic with a belt
      const half = 0.85 + 0.35 * clamp((v + 2) / 2.8, 0, 1);
      if (v > -2.1 && v < 0.8 && Math.abs(u) < half) {
        if (Math.abs(v + 0.3) < 0.22) return Math.abs(u) < 0.3 ? hit([250, 214, 110]) : hit([70, 46, 30]);
        return hit(P.tunic, 1, 0.12);
      }
      // striped legs and curly shoes
      for (const side of [1, -1]) {
        const a = 0.65 * Math.sin(e.phase) * side;
        const fx = 1.9 * Math.sin(a);
        const fy = 0.8 + 1.9 * Math.cos(a);
        const shade = side > 0 ? 1 : 0.75;
        if (ell(u, v, fx + 0.45, fy + 0.2, 0.75, 0.32) < 1 || ell(u, v, fx + 1.15, fy - 0.15, 0.22, 0.22) < 1) return hit(P.hat, 1, 0, shade * 0.9);
        if (segDist(u, v, 0, 0.8, fx, fy) < 0.32) {
          const stripe = ((Math.hypot(u, v - 0.8) * 2.4) | 0) & 1;
          return hit(stripe ? P.stripe : P.tunic, 1, 0, shade);
        }
      }
      return false;
    },
  },
];

const ANIMAL_BY_ID = Object.fromEntries(ANIMALS.map((a) => [a.id, a]));

/* =========================================================================
   Settings
   ========================================================================= */

const STORAGE_KEY = "asciiNewtab.v1";

function defaultTune() {
  return Object.fromEntries(ANIMALS.map((a) => [a.id, { direction: a.direction, spread: a.spread }]));
}

const DEFAULTS = {
  animal: "butterflies",
  name: "",
  clock24: false,
  shortcuts: true,
  shortcutRows: 1,
  density: 1,
  speed: 1,
  size: 1,
  depth: 0.6,
  sway: 0.5,
  cell: 9,
  trails: true,
  bokeh: true,
  random: false,
  reach: 220,
  scare: 1,
  splatter: true,
  blood: true,
  weather: false, // off until asked for: it is the only thing that goes online
  weatherCity: "",
  fahrenheit: /^en-US$/i.test(navigator.language),
  tune: defaultTune(),
};

let settings = structuredClone(DEFAULTS);

// Firefox exposes the promise-based `browser` namespace, Chromium only `chrome`.
// Opened as a plain file, neither carries the extension APIs and we fall back.
const ext = [globalThis.browser, globalThis.chrome].find((api) => api && api.runtime && api.runtime.getManifest) || null;
const hasExtStorage = !!(ext && ext.storage && ext.storage.sync);

async function loadSettings() {
  let saved = null;
  try {
    if (hasExtStorage) {
      const res = await ext.storage.sync.get(STORAGE_KEY);
      saved = res[STORAGE_KEY] || null;
    } else {
      saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    }
  } catch {
    saved = null;
  }
  settings = sanitizeSettings(saved);
}

// Stored settings can come from older versions, another device or a corrupted
// sync entry, so every field is type-checked and clamped before use.
function sanitizeSettings(raw) {
  const s = structuredClone(DEFAULTS);
  if (!raw || typeof raw !== "object") return s;
  const ranges = Object.fromEntries(CONTROLS.filter((c) => c.type === "range").map((c) => [c.key, c]));
  const num = (v, c, fallback) => (typeof v === "number" && Number.isFinite(v) ? clamp(v, c.min, c.max) : fallback);

  for (const key of Object.keys(DEFAULTS)) {
    if (key === "tune" || !(key in raw)) continue;
    const v = raw[key];
    const def = DEFAULTS[key];
    if (typeof def === "boolean") s[key] = typeof v === "boolean" ? v : def;
    else if (typeof def === "number") s[key] = ranges[key] ? num(v, ranges[key], def) : typeof v === "number" && Number.isFinite(v) ? v : def;
    else if (typeof def === "string") s[key] = typeof v === "string" ? v : def;
  }
  s.name = s.name.slice(0, 40);
  s.weatherCity = s.weatherCity.slice(0, 60);
  if (!ANIMAL_BY_ID[s.animal]) s.animal = DEFAULTS.animal;

  const tune = raw.tune && typeof raw.tune === "object" ? raw.tune : {};
  for (const A of ANIMALS) {
    const t = tune[A.id] && typeof tune[A.id] === "object" ? tune[A.id] : {};
    s.tune[A.id] = {
      direction: num(t.direction, ranges.direction, A.direction),
      spread: num(t.spread, ranges.spread, A.spread),
    };
  }
  return s;
}

let saveTimer = 0;
function saveSettings() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      if (hasExtStorage) ext.storage.sync.set({ [STORAGE_KEY]: settings });
      else localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      /* storage is best effort */
    }
  }, 250);
}

/* =========================================================================
   Renderer
   ========================================================================= */

const world = document.getElementById("world");
const bokehCanvas = document.getElementById("bokeh");
const ctx = world.getContext("2d", { alpha: false });
const bctx = bokehCanvas.getContext("2d");

const BG = [13, 16, 22];
const BG_PACKED = (255 << 24) | (BG[2] << 16) | (BG[1] << 8) | BG[0];
const GRID_LINE = "rgba(5, 6, 9, 0.94)";

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

const R = {
  dpr: 1,
  W: 0,
  H: 0,
  cell: 9,
  cols: 0,
  rows: 0,
  line: 1,
  lo: document.createElement("canvas"),
  loCtx: null,
  img: null,
  buf: null,
  blo: document.createElement("canvas"),
  bloCtx: null,
  bimg: null,
  bbuf: null,
  overlay: document.createElement("canvas"),
  occ: null,
  tLife: null,
  tChar: null,
  tCol: null,
  font: "",
};
R.loCtx = R.lo.getContext("2d");
R.bloCtx = R.blo.getContext("2d");

function resize() {
  R.dpr = window.devicePixelRatio || 1;
  R.W = Math.round(window.innerWidth * R.dpr);
  R.H = Math.round(window.innerHeight * R.dpr);
  R.cell = Math.max(4, Math.round(settings.cell * R.dpr));
  R.line = Math.max(1, Math.round(R.dpr));
  R.cols = Math.ceil(R.W / R.cell) + 1;
  R.rows = Math.ceil(R.H / R.cell) + 1;

  for (const c of [world, bokehCanvas]) {
    c.width = R.W;
    c.height = R.H;
  }

  R.lo.width = R.blo.width = R.cols;
  R.lo.height = R.blo.height = R.rows;
  R.img = R.loCtx.createImageData(R.cols, R.rows);
  R.buf = new Uint32Array(R.img.data.buffer);
  R.bimg = R.bloCtx.createImageData(R.cols, R.rows);
  R.bbuf = new Uint32Array(R.bimg.data.buffer);

  const n = R.cols * R.rows;
  R.occ = new Int16Array(n);
  R.tLife = new Float32Array(n);
  R.tChar = new Uint8Array(n);
  R.tCol = new Uint8Array(n * 3);
  R.stain = new Float32Array(n);
  R.stamp = new Uint32Array(n);
  stains.length = 0;
  for (const e of entities) e.ribbon = null; // ribbons are kept in cells, which just changed

  R.font = `600 ${Math.round(R.cell * 1.02)}px "Geist Mono", ui-monospace, monospace`;
  drawOverlay();
}

function drawOverlay() {
  const o = R.overlay;
  o.width = R.W;
  o.height = R.H;
  const g = o.getContext("2d");
  g.clearRect(0, 0, R.W, R.H);
  g.fillStyle = GRID_LINE;
  for (let i = 0; i <= R.cols; i++) g.fillRect(i * R.cell, 0, R.line, R.H);
  for (let j = 0; j <= R.rows; j++) g.fillRect(0, j * R.cell, R.W, R.line);
  const rg = g.createRadialGradient(R.W / 2, R.H * 0.45, Math.min(R.W, R.H) * 0.2, R.W / 2, R.H * 0.5, Math.hypot(R.W, R.H) * 0.62);
  rg.addColorStop(0, "rgba(0,0,0,0)");
  rg.addColorStop(1, "rgba(0,0,0,0.55)");
  g.fillStyle = rg;
  g.fillRect(0, 0, R.W, R.H);
}

/* ---------- entities ---------- */

let entities = [];
let bokehs = [];
let seedCounter = 1;
let simTime = 0;
let current = DEFAULTS.animal; // the animal shown in this tab (can differ from the saved pick in random mode)
const pointer = { x: -1e9, y: -1e9, active: false, movedAt: 0 };
const foods = []; // koi pellets: { x, y, vx, vy, age, life, tint }
const ripples = []; // tap feedback: { x, y, age, dur, maxR, chars, color }

function scaleFor(e) {
  const far = 1 - settings.depth * 0.62;
  return settings.size * (e.A.scale || 1) * lerp(far, 1.12, e.z) * (e.bokeh ? 1.7 : 1);
}

function makeEntity(A, opts = {}) {
  const tune = settings.tune[A.id];
  const dirRad = ((tune.direction - 90) * Math.PI) / 180;
  const e = {
    A,
    x: opts.x ?? rand(0, R.W),
    y: opts.y ?? rand(0, R.H),
    z: opts.z ?? Math.pow(Math.random(), 0.85),
    seed: (seedCounter++ * 2654435761) >>> 16,
    pal: pick(A.variants),
    phase: rand(0, TAU),
    rateMul: rand(0.85, 1.15),
    speedMul: rand(0.75, 1.25),
    baseOff: rand(-1, 1),
    heading: 0,
    target: 0,
    retargetAt: 0,
    fade: opts.fade ?? 0,
    leaving: false,
    bokeh: !!opts.bokeh,
    speedMod: 1,
    phaseMod: 1,
    lastTrail: -1,
    trailFlip: 0,
    scared: 0,
    scareX: 0,
    scareY: 0,
    heat: 0, // taps that landed on it lately; too many and it bursts
    ribbon: null, // unicorns: recent path of the rainbow, in cells
    ribbonLen: 0,
  };
  e.heading = e.target = dirRad + (A.mode === "flow" ? e.baseOff * Math.PI * tune.spread * 0.35 : rand(-1, 1) * Math.PI * tune.spread);
  return e;
}

function desiredCount(A) {
  const area = (window.innerWidth * window.innerHeight) / (1440 * 900);
  return Math.max(1, Math.round(A.count * settings.density * clamp(area, 0.35, 2.2)));
}

function syncPopulation(initial = false) {
  const A = ANIMAL_BY_ID[current];
  const live = entities.filter((e) => !e.leaving && e.A === A);
  const want = desiredCount(A);
  if (live.length < want) {
    for (let i = live.length; i < want; i++) entities.push(makeEntity(A, { fade: initial ? 1 : 0 }));
  } else if (live.length > want) {
    live.slice(want).forEach((e) => (e.leaving = true));
  }
  const bWant = settings.bokeh && !reducedMotion.matches ? 2 : 0;
  bokehs = bokehs.filter((b) => b.A === A || b.fade > 0);
  bokehs.forEach((b) => {
    if (b.A !== A) b.leaving = true;
  });
  const liveB = bokehs.filter((b) => !b.leaving);
  for (let i = liveB.length; i < bWant; i++) bokehs.push(makeEntity(A, { bokeh: true, z: 1, fade: initial ? 1 : 0 }));
  liveB.slice(bWant).forEach((b) => (b.leaving = true));
}

function showAnimal(id) {
  if (!ANIMAL_BY_ID[id] || id === current) return false;
  current = id;
  entities.forEach((e) => (e.leaving = true));
  bokehs.forEach((b) => (b.leaving = true));
  foods.length = 0;
  syncPopulation();
  showHint();
  return true;
}

function switchAnimal(id) {
  if (!showAnimal(id)) return;
  settings.animal = id;
  rememberShown(id);
  saveSettings();
}

/* ---------- taps: feeding and startling ---------- */

function tapReach() {
  return settings.reach * R.dpr;
}

function addRipple(x, y, opts = {}) {
  ripples.push({ x, y, age: 0, dur: opts.dur ?? 0.9, maxR: opts.maxR ?? 6, chars: opts.chars ?? "·", color: opts.color ?? [200, 210, 230] });
  if (ripples.length > 24) ripples.shift();
}

function tap(x, y) {
  const A = ANIMAL_BY_ID[current];
  const pale = mix(A.swatch, WHITE, 0.55);
  hideHint();
  if (settings.splatter && overTap(x, y)) return;

  if (A.feeds) {
    const n = 6 + ((Math.random() * 4) | 0);
    for (let i = 0; i < n; i++) {
      const a = rand(0, TAU);
      const r = Math.sqrt(Math.random()) * 2.6 * R.cell;
      const s = rand(0.3, 1.2) * R.cell;
      foods.push({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, vx: Math.cos(a) * s, vy: Math.sin(a) * s, age: 0, life: rand(14, 18), tint: rand(0.85, 1.12) });
    }
    while (foods.length > 80) foods.shift();
    addRipple(x, y, { dur: 1.3, maxR: 7, chars: "~", color: [150, 185, 220] });
    return;
  }

  const reach = tapReach();
  for (const e of entities) {
    if (e.leaving) continue;
    const dx = e.x - x;
    const dy = e.y - y;
    const d = Math.hypot(dx, dy) || 1;
    const lim = reach + A.radius * scaleFor(e) * R.cell;
    if (d > lim) continue;
    const s = 0.45 + 0.55 * (1 - d / lim);
    e.scared = Math.max(e.scared, s);
    e.scareX = dx / d;
    e.scareY = dy / d;
    if (A.onScare) A.onScare(e);
  }
  addRipple(x, y, { dur: 0.75, maxR: Math.max(4, (reach / R.cell) * 0.45), chars: A.rippleChars || "·", color: pale });
}

/* ---------- over-tapping: animals burst ---------- */

const HEAT_LIMIT = 3.6; // taps on one animal before it bursts...
const HEAT_COOL = 1.2; // ...minus this many per second, so only fast taps add up
const BLOOD = [
  [150, 12, 24],
  [186, 22, 32],
  [118, 8, 18],
  [204, 40, 44],
];
const DROPS = "',.:;·";
const gore = []; // flying bits: { x, y, vx, vy, age, life, col, ch, chunk }
const stains = []; // indices of cells with blood on them; R.stain holds how much

function blendCell(buf, idx, c, a) {
  const p = buf[idx];
  const r = clamp(lerp(p & 255, c[0], a), 0, 255) | 0;
  const g = clamp(lerp((p >>> 8) & 255, c[1], a), 0, 255) | 0;
  const b = clamp(lerp((p >>> 16) & 255, c[2], a), 0, 255) | 0;
  buf[idx] = (255 << 24) | (b << 16) | (g << 8) | r;
}

function addStain(i, j, amount) {
  if (i < 0 || j < 0 || i >= R.cols || j >= R.rows) return;
  const idx = j * R.cols + i;
  if (R.stain[idx] <= 0) stains.push(idx);
  R.stain[idx] = Math.min(1, R.stain[idx] + amount);
}

function clearGore() {
  gore.length = 0;
  for (const idx of stains) R.stain[idx] = 0;
  stains.length = 0;
}

// Counts a tap on every animal under it; returns true if one burst.
function overTap(x, y) {
  let burst = false;
  for (const e of entities) {
    if (e.leaving) continue;
    if (Math.hypot(e.x - x, e.y - y) > e.A.radius * scaleFor(e) * R.cell * 0.7) continue;
    e.heat += 1;
    if (e.heat >= HEAT_LIMIT) {
      explode(e);
      burst = true;
    }
  }
  return burst;
}

function explode(e) {
  const A = e.A;
  const k = scaleFor(e);
  const size = A.radius * k * R.cell;
  e.leaving = true;
  e.fade = 0;
  e.heat = 0;

  // blood, plus chunks in the animal's own colours (and a rainbow, for unicorns);
  // with the blood effect off, only the colourful chunks
  const bloody = settings.blood;
  const parts = Object.values(e.pal).filter(Array.isArray);
  if (A.rainbow) parts.push(...RAINBOW);
  const n = Math.round(clamp(30 + A.radius * k * 4, 40, 110));
  for (let q = 0; q < n; q++) {
    const a = rand(0, TAU);
    const speed = Math.pow(Math.random(), 0.6) * size * rand(2.5, 5);
    const chunk = !bloody || Math.random() < 0.3;
    const r0 = size * 0.2 * Math.random();
    gore.push({
      x: e.x + Math.cos(a) * r0,
      y: e.y + Math.sin(a) * r0,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      age: 0,
      life: rand(0.35, 1.1),
      col: chunk ? pick(parts) : pick(BLOOD),
      ch: Math.random() < (chunk ? 0.2 : 0.45) ? pick(DROPS) : null,
      chunk,
      blood: bloody,
    });
  }
  while (gore.length > 600) gore.shift();

  // a pool where it was
  if (bloody) {
    const ci = e.x / R.cell;
    const cj = e.y / R.cell;
    const rr = Math.max(1.5, A.radius * k * 0.35);
    for (let j = Math.floor(cj - rr); j <= Math.ceil(cj + rr); j++) {
      for (let i = Math.floor(ci - rr); i <= Math.ceil(ci + rr); i++) {
        const d = Math.hypot(i + 0.5 - ci, j + 0.5 - cj) / rr;
        if (d < 1 && vnoise(i * 0.7, j * 0.7, e.seed) > d * 0.6) addStain(i, j, rand(0.7, 1));
      }
    }
  }

  // a shock wave, and the others flee
  const wave = bloody ? [220, 40, 50] : mix(A.swatch, WHITE, 0.4);
  addRipple(e.x, e.y, { dur: 0.8, maxR: Math.max(5, A.radius * k * 0.9), chars: "*#%", color: wave });
  for (const o of entities) {
    if (o === e || o.leaving) continue;
    const dx = o.x - e.x;
    const dy = o.y - e.y;
    const d = Math.hypot(dx, dy) || 1;
    const lim = size * 4;
    if (d > lim) continue;
    o.scared = Math.max(o.scared, 0.6 + 0.4 * (1 - d / lim));
    o.scareX = dx / d;
    o.scareY = dy / d;
  }
  syncPopulation(); // another one wanders in to take its place
}

// octopus ink: a dark puff blown out behind it, which drifts and clears
const INK = [
  [64, 58, 92],
  [48, 44, 70],
  [86, 78, 118],
];
function inkPuff(e) {
  for (let q = 0; q < 26; q++) {
    const a = e.heading + Math.PI + rand(-0.9, 0.9);
    const speed = rand(0.5, 2.2) * R.cell * 6;
    gore.push({
      x: e.x,
      y: e.y,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      age: 0,
      life: rand(0.8, 1.8),
      col: pick(INK),
      ch: Math.random() < 0.5 ? pick("@%&#") : null,
      chunk: true,
      blood: false,
    });
  }
  while (gore.length > 600) gore.shift();
}

function stepGore(dt) {
  const drag = Math.pow(0.04, dt);
  for (let n = gore.length - 1; n >= 0; n--) {
    const g = gore[n];
    g.age += dt;
    g.x += g.vx * dt;
    g.y += g.vy * dt;
    g.vx *= drag;
    g.vy *= drag;
    if (g.age < g.life) continue;
    // it lands: a drop leaves a stain, a chunk a smaller one
    if (g.blood) addStain(Math.floor(g.x / R.cell), Math.floor(g.y / R.cell), g.chunk ? 0.35 : rand(0.5, 0.9));
    gore.splice(n, 1);
  }
  // blood dries and fades over about 15 seconds
  for (let n = stains.length - 1; n >= 0; n--) {
    const idx = stains[n];
    const left = R.stain[idx] - dt / 15;
    if (left > 0) {
      R.stain[idx] = left;
      continue;
    }
    R.stain[idx] = 0;
    stains[n] = stains[stains.length - 1];
    stains.pop();
  }
}

// fresh blood is bright, drying blood darkens
function drawStains(buf) {
  for (const idx of stains) {
    const s = R.stain[idx];
    const jit = 0.85 + 0.3 * hash2(idx, 3, 9);
    blendCell(buf, idx, [lerp(64, 158, s) * jit, lerp(6, 14, s), lerp(10, 24, s)], Math.min(0.92, 0.35 + s));
  }
}

// the flying bits, above the animals
function drawGore(buf) {
  const occ = R.occ;
  for (const g of gore) {
    const i = Math.floor(g.x / R.cell);
    const j = Math.floor(g.y / R.cell);
    if (i < 0 || j < 0 || i >= R.cols || j >= R.rows) continue;
    if (g.ch) {
      glyphs.push(i, j, 32767, g.col[0], g.col[1], g.col[2], 0.95, g.ch);
      continue;
    }
    const idx = j * R.cols + i;
    blendCell(buf, idx, g.col, 1);
    occ[idx] = 32000;
  }
}

/* ---------- unicorn rainbows ---------- */

// Records where the rainbow leaves the unicorn, once it has moved far enough.
function trackRibbon(e) {
  const rb = e.A.rainbow;
  if (!rb || e.bokeh) return;
  const k = scaleFor(e);
  const { ang, flip } = spritePose(e);
  const c = Math.cos(ang);
  const s = Math.sin(ang);
  const tu = rb.at[0];
  const tv = rb.at[1] + (e.bob || 0);
  const x = e.x / R.cell + (tu * c - tv * s) * k * flip;
  const y = e.y / R.cell + (tu * s + tv * c) * k;
  if (!e.ribbon) {
    e.ribbon = [];
    e.ribbonLen = 0;
  }
  const pts = e.ribbon;
  const last = pts[pts.length - 1];
  if (last) {
    const d = Math.hypot(x - last.x, y - last.y);
    if (d < 0.35) return;
    if (d > 6) {
      // it wrapped round the edge of the screen: start a new rainbow
      pts.length = 0;
      e.ribbonLen = 0;
    } else {
      e.ribbonLen += d;
    }
  }
  pts.push({ x, y });
  const max = rb.length * k;
  while (pts.length > 2) {
    const first = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
    if (e.ribbonLen - first < max) break;
    e.ribbonLen -= first;
    pts.shift();
  }
}

// Six bands along the recorded path, red on top, fading towards the far end.
let stampId = 0;
function drawRibbons(buf) {
  stampId = (stampId + 1) >>> 0 || 1;
  const stamp = R.stamp;
  for (const e of entities) {
    const pts = e.ribbon;
    if (!e.A.rainbow || !pts || pts.length < 2) continue;
    const k = scaleFor(e);
    const half = 3 * Math.max(0.75, k * 0.85);
    const max = e.A.rainbow.length * k;
    const bright = lerp(0.45, 1, e.z) * e.fade;
    let along = 0;
    for (let n = pts.length - 1; n > 0 && along < max; n--) {
      const a = pts[n];
      const dx = pts[n - 1].x - a.x;
      const dy = pts[n - 1].y - a.y;
      const len = Math.hypot(dx, dy);
      if (len <= 0) continue;
      let nx = -dy / len;
      let ny = dx / len;
      if (ny > 0) {
        nx = -nx;
        ny = -ny;
      }
      for (let t = 0; t < len; t += 0.5) {
        const left = 1 - (along + t) / max;
        if (left <= 0) break;
        const px = a.x + (dx * t) / len;
        const py = a.y + (dy * t) / len;
        const alpha = Math.min(1, left * 1.6) * 0.9 * bright;
        for (let o = -half; o <= half; o += 0.5) {
          const i = Math.floor(px + nx * o);
          const j = Math.floor(py + ny * o);
          if (i < 0 || j < 0 || i >= R.cols || j >= R.rows) continue;
          const idx = j * R.cols + i;
          if (stamp[idx] === stampId) continue; // the newest, most solid bit of rainbow wins
          stamp[idx] = stampId;
          blendCell(buf, idx, RAINBOW[clamp((((half - o) / (2 * half)) * 6) | 0, 0, 5)], alpha);
        }
      }
      along += len;
    }
  }
}

/* ---------- simulation ---------- */

function step(dt) {
  const motion = reducedMotion.matches ? 0.3 : 1;
  const sp = settings.speed * motion;
  simTime += dt * motion;
  const t = simTime;
  const all = entities.concat(bokehs);
  const reachPx = tapReach();

  // pellets drift apart a little, then sit and slowly dissolve
  for (const f of foods) {
    f.age += dt;
    f.x += f.vx * dt;
    f.y += f.vy * dt;
    f.vx *= Math.pow(0.12, dt);
    f.vy *= Math.pow(0.12, dt);
  }
  for (let i = foods.length - 1; i >= 0; i--) if (foods[i].age > foods[i].life || foods[i].eaten) foods.splice(i, 1);

  for (const r of ripples) r.age += dt;
  while (ripples.length && ripples[0].age > ripples[0].dur) ripples.shift();
  stepGore(dt);

  for (const e of all) {
    const A = e.A;
    const tune = settings.tune[A.id];
    const dirRad = ((tune.direction - 90) * Math.PI) / 180;

    e.fade = e.leaving ? Math.max(0, e.fade - dt / 0.6) : Math.min(1, e.fade + dt / 0.9);
    if (e.scared > 0) e.scared = Math.max(0, e.scared - dt / 1.4);
    if (e.heat > 0) e.heat = Math.max(0, e.heat - dt * HEAT_COOL);
    const scare = e.scared * settings.scare;

    e.speedMod = 1;
    e.phaseMod = 1;
    A.prep(e, settings.sway, t);
    if (scare > 0) {
      e.speedMod = Math.max(e.speedMod, 0.9);
      e.phaseMod = Math.max(e.phaseMod, 1) * (1 + scare * 1.6);
    }
    e.phase += dt * A.phaseRate * e.rateMul * e.phaseMod * (0.55 + 0.45 * sp);

    // where does it want to go?
    if (A.mode === "flow") {
      e.target = dirRad + e.baseOff * Math.PI * tune.spread * 0.35 + (A.wobble ? A.wobble(e, t) * (0.4 + settings.sway * 1.2) : 0);
    } else if (t >= e.retargetAt) {
      e.target = dirRad + rand(-1, 1) * Math.PI * tune.spread;
      e.retargetAt = t + rand(A.retarget[0], A.retarget[1]);
    }

    let dx = Math.cos(e.target);
    let dy = Math.sin(e.target);
    const k = scaleFor(e);
    const reach = A.radius * k * R.cell;
    let boost = 1;
    let turnMul = 1;
    let crowd = 1.6;

    // koi: find the nearest pellet in range and go for it
    if (A.feeds && foods.length && !e.bokeh && !e.leaving) {
      const hx = e.x + Math.cos(e.heading) * 6.5 * k * R.cell;
      const hy = e.y + Math.sin(e.heading) * 6.5 * k * R.cell;
      // close koi rush in; koi further out notice more slowly and drift over
      const sense = reachPx * 2.6;
      let best = null;
      let bestD = sense;
      for (const f of foods) {
        if (f.eaten) continue;
        const d = Math.hypot(f.x - hx, f.y - hy);
        if (d < bestD) {
          bestD = d;
          best = f;
        }
      }
      if (best) {
        const close = clamp(1 - bestD / reachPx, 0, 1);
        const far = bestD > reachPx;
        const fx = (best.x - hx) / (bestD || 1);
        const fy = (best.y - hy) / (bestD || 1);
        const pull = far ? 2.2 : 3 + 5 * close;
        dx += fx * pull;
        dy += fy * pull;
        boost = far ? 3.2 : 3.6 + 3.0 * close;
        turnMul = far ? 2.2 : 2.6 + 3.5 * close;
        crowd = far ? 0.8 : 0.35;
        if (bestD < 3.5 * k * R.cell) boost *= 0.45;
        if (bestD < (1.3 * k + 0.8) * R.cell && best.age > 0.4 && t >= (e.nextBite || 0)) {
          best.eaten = true;
          e.nextBite = t + rand(0.5, 0.9);
          addRipple(best.x, best.y, { dur: 0.7, maxR: 2.5, chars: "°", color: [170, 200, 230] });
          e.retargetAt = t + rand(0.4, 1.4);
        }
      }
    }

    if (!e.bokeh) {
      for (const o of entities) {
        if (o === e || o.leaving || Math.abs(o.z - e.z) > 0.35) continue;
        const ox = e.x - o.x;
        const oy = e.y - o.y;
        const d = Math.hypot(ox, oy);
        const lim = (reach + o.A.radius * scaleFor(o) * R.cell) * 0.75;
        if (d > 0 && d < lim) {
          const w = (1 - d / lim) * crowd;
          dx += (ox / d) * w;
          dy += (oy / d) * w;
        }
      }
    }

    if (scare > 0 && !e.bokeh) {
      dx += e.scareX * 7 * scare;
      dy += e.scareY * 7 * scare;
      boost *= 1 + 2.2 * scare;
      turnMul *= 1 + 4 * scare;
    }

    if (A.hoverShy && pointer.active && !e.bokeh) {
      const px = e.x - pointer.x;
      const py = e.y - pointer.y;
      const d = Math.hypot(px, py);
      const lim = reach + 70 * R.dpr;
      if (d > 0 && d < lim) {
        const w = (1 - d / lim) * 2.5;
        dx += (px / d) * w;
        dy += (py / d) * w;
        boost *= 1 + (1 - d / lim) * 0.9;
        turnMul *= 1.8;
      }
    }

    // fireflies and sharks: drift toward the cursor, then circle it rather than
    // pile onto it. `hoverDrawn` can set the reach, the distance kept and the swirl.
    if (A.hoverDrawn && pointer.active && !e.bokeh) {
      const hd = A.hoverDrawn;
      const px = pointer.x - e.x;
      const py = pointer.y - e.y;
      const d = Math.hypot(px, py);
      const lim = (hd.reach || 340) * R.dpr;
      const near = (hd.near || 70) * R.dpr;
      if (d > 0 && d < lim) {
        const w = d > near ? 1.7 * (1 - d / lim) : -1.4 * (1 - d / near);
        const swirl = (hd.swirl || 0.8) * (1 - d / lim);
        dx += (px / d) * w - (py / d) * swirl;
        dy += (py / d) * w + (px / d) * swirl;
        turnMul *= 1.6;
      }
    }

    // elves: creep up on a cursor that keeps still, scatter as soon as it moves
    if (A.sneaky && pointer.active && !e.bokeh) {
      const px = pointer.x - e.x;
      const py = pointer.y - e.y;
      const d = Math.hypot(px, py);
      const still = performance.now() - pointer.movedAt > 700;
      const lim = (still ? 520 : 260) * R.dpr;
      const near = 46 * R.dpr;
      if (d > 0 && d < lim) {
        const w = still ? (d > near ? 2.4 * (1 - d / lim) + 0.6 : -0.8) : -3.5 * (1 - d / lim);
        dx += (px / d) * w;
        dy += (py / d) * w;
        if (still && d < near * 2) boost *= 0.35; // tiptoe the last bit
        if (!still) {
          boost *= 1 + 1.5 * (1 - d / lim);
          turnMul *= 2.5;
        }
      }
    }

    const desired = Math.atan2(dy, dx);
    const turn = A.turn * turnMul * dt;
    e.heading += clamp(angleDiff(desired, e.heading), -turn, turn);

    const parallax = e.bokeh ? 0.55 : 0.55 + 0.45 * e.z;
    const v = A.speed * e.speedMul * e.speedMod * sp * parallax * boost * R.cell * k * 0.6;
    e.x += Math.cos(e.heading) * v * dt;
    e.y += Math.sin(e.heading) * v * dt;

    // wrap around, re-entering at a fresh spot along the far edge
    const m = reach + 4 * R.cell;
    if (e.x < -m) {
      e.x = R.W + m;
      e.y = rand(0, R.H);
    } else if (e.x > R.W + m) {
      e.x = -m;
      e.y = rand(0, R.H);
    }
    if (e.y < -m) {
      e.y = R.H + m;
      e.x = rand(0, R.W);
    } else if (e.y > R.H + m) {
      e.y = -m;
      e.x = rand(0, R.W);
    }
  }

  entities = entities.filter((e) => !(e.leaving && e.fade <= 0));
  bokehs = bokehs.filter((e) => !(e.leaving && e.fade <= 0));
}

/* ---------- drawing ---------- */

const glyphs = [];

// How a sprite sits on screen: top-down animals turn with their heading;
// side-view ones mirror to face left or right and only tilt with the slope.
const pose = { ang: 0, flip: 1 };
function spritePose(e) {
  const A = e.A;
  if (!A.side) {
    pose.ang = e.heading + (A.facing || 0);
    pose.flip = 1;
  } else {
    pose.flip = Math.cos(e.heading) < 0 ? -1 : 1;
    pose.ang = clamp(angleDiff(pose.flip > 0 ? e.heading : Math.PI - e.heading, 0), -0.3, 0.3);
  }
  return pose;
}

function rasterize(e, order, buf, transparentBg) {
  const A = e.A;
  const k = scaleFor(e);
  const cx = e.x / R.cell;
  const cy = e.y / R.cell;
  const rad = A.radius * k;
  const i0 = Math.max(0, Math.floor(cx - rad));
  const i1 = Math.min(R.cols - 1, Math.ceil(cx + rad));
  const j0 = Math.max(0, Math.floor(cy - rad));
  const j1 = Math.min(R.rows - 1, Math.ceil(cy + rad));
  if (i0 > i1 || j0 > j1) return;

  const { ang, flip } = spritePose(e);
  const cs = Math.cos(ang) / k;
  const sn = Math.sin(ang) / k;
  const bright = e.bokeh ? 1 : lerp(0.38, 1, e.z);
  const flush = clamp((e.heat - 0.8) / HEAT_LIMIT, 0, 0.65);
  const fade = e.fade;
  const tick = (simTime * 5) | 0;
  const cols = R.cols;
  const occ = R.occ;

  for (let j = j0; j <= j1; j++) {
    const dy = j + 0.5 - cy;
    for (let i = i0; i <= i1; i++) {
      const dx = (i + 0.5 - cx) * flip;
      const u = dx * cs + dy * sn;
      const v = -dx * sn + dy * cs;
      if (!A.sample(u, v, e)) continue;
      const idx = j * cols + i;
      const a = out.a * fade;
      if (a <= 0.01) continue;

      if (out.ch) {
        if (transparentBg) continue;
        const set = out.ch;
        const ch = set.length > 1 ? set[(hash2(i, j, e.seed + tick) * set.length) | 0] : set;
        glyphs.push(i, j, order, out.r * bright, out.g * bright, out.b * bright, a * (0.45 + 0.55 * bright), ch);
        continue;
      }

      const jit = 0.86 + 0.28 * hash2(i, j, e.seed);
      let r = out.r * jit;
      let g = out.g * jit;
      let b = out.b * jit;
      if (out.shine && hash2(i, j, e.seed ^ 77) < out.shine * 0.18) {
        r = lerp(r, 245, 0.65);
        g = lerp(g, 248, 0.65);
        b = lerp(b, 255, 0.65);
      }
      if (flush > 0) {
        r = lerp(r, 236, flush);
        g = lerp(g, settings.blood ? 36 : 236, flush);
        b = lerp(b, settings.blood ? 44 : 236, flush);
      }

      if (transparentBg) {
        const al = clamp(a * 255, 0, 255) | 0;
        buf[idx] = (al << 24) | (clamp(b, 0, 255) << 16) | (clamp(g, 0, 255) << 8) | clamp(r, 0, 255);
        continue;
      }

      const p = buf[idx];
      const t = a * bright;
      const pr = p & 255;
      const pg = (p >>> 8) & 255;
      const pb = (p >>> 16) & 255;
      r = clamp(lerp(pr, r, t), 0, 255) | 0;
      g = clamp(lerp(pg, g, t), 0, 255) | 0;
      b = clamp(lerp(pb, b, t), 0, 255) | 0;
      buf[idx] = (255 << 24) | (b << 16) | (g << 8) | r;
      if (a > 0.5) occ[idx] = order;
    }
  }
}

function emitTrails(e, dt) {
  if (!settings.trails || e.bokeh || e.fade < 0.5) return;
  const A = e.A;
  const tr = A.trail;
  const k = scaleFor(e);
  const { ang, flip } = spritePose(e);
  const c = Math.cos(ang);
  const s = Math.sin(ang);
  e.trailFlip = (e.trailFlip + 1) % tr.at.length;
  const [tu, tv] = tr.at[e.trailFlip];
  const wx = e.x / R.cell + (tu * c - tv * s) * k * flip;
  const wy = e.y / R.cell + (tu * s + tv * c) * k;
  const i = Math.floor(wx);
  const j = Math.floor(wy);
  if (i < 0 || j < 0 || i >= R.cols || j >= R.rows) return;
  const idx = j * R.cols + i;
  if (idx === e.lastTrail) return;
  e.lastTrail = idx;
  if (Math.random() > 0.75) return;
  const bright = lerp(0.35, 0.9, e.z);
  R.tLife[idx] = bright;
  R.tChar[idx] = (Math.random() * tr.chars.length) | 0;
  R.tCol[idx * 3] = tr.color[0];
  R.tCol[idx * 3 + 1] = tr.color[1];
  R.tCol[idx * 3 + 2] = tr.color[2];
}

let trailChars = ".";

function render(dt) {
  const buf = R.buf;
  buf.fill(BG_PACKED);
  R.occ.fill(-1);
  glyphs.length = 0;

  drawStains(buf);
  for (const e of entities) trackRibbon(e);
  drawRibbons(buf);

  const sorted = entities.slice().sort((a, b) => a.z - b.z);
  for (let n = 0; n < sorted.length; n++) {
    rasterize(sorted[n], n, buf, false);
    emitTrails(sorted[n], dt);
  }
  drawFood(buf);
  drawGore(buf);

  R.loCtx.putImageData(R.img, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(R.lo, 0, 0, R.cols * R.cell, R.rows * R.cell);
  ctx.drawImage(R.overlay, 0, 0);

  ctx.font = R.font;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const half = R.cell / 2 + R.line / 2;

  // trails fade out underneath the animals
  const A = ANIMAL_BY_ID[current];
  trailChars = A.trail.chars;
  const life = R.tLife;
  const decay = dt / A.trail.life;
  const occ = R.occ;
  for (let idx = 0; idx < life.length; idx++) {
    const l = life[idx];
    if (l <= 0) continue;
    const nl = l - decay;
    life[idx] = nl;
    if (nl <= 0.02 || occ[idx] >= 0) continue;
    const i = idx % R.cols;
    const j = (idx / R.cols) | 0;
    ctx.fillStyle = `rgba(${R.tCol[idx * 3]},${R.tCol[idx * 3 + 1]},${R.tCol[idx * 3 + 2]},${(nl * 0.55).toFixed(3)})`;
    ctx.fillText(trailChars[R.tChar[idx] % trailChars.length], i * R.cell + half, j * R.cell + half);
  }

  for (let g = 0; g < glyphs.length; g += 8) {
    const i = glyphs[g];
    const j = glyphs[g + 1];
    const order = glyphs[g + 2];
    if (occ[j * R.cols + i] > order) continue;
    ctx.fillStyle = `rgba(${glyphs[g + 3] | 0},${glyphs[g + 4] | 0},${glyphs[g + 5] | 0},${glyphs[g + 6].toFixed(3)})`;
    ctx.fillText(glyphs[g + 7], i * R.cell + half, j * R.cell + half);
  }

  drawRipples(half);

  // out-of-focus foreground animals
  bctx.clearRect(0, 0, R.W, R.H);
  if (bokehs.length) {
    R.bbuf.fill(0);
    for (const b of bokehs) rasterize(b, 0, R.bbuf, true);
    R.bloCtx.putImageData(R.bimg, 0, 0);
    bctx.imageSmoothingEnabled = false;
    bctx.drawImage(R.blo, 0, 0, R.cols * R.cell, R.rows * R.cell);
  }
}

// pellets float on the surface, so they sit above the koi
const FOOD = [204, 126, 58];
function drawFood(buf) {
  const occ = R.occ;
  for (const f of foods) {
    const i = Math.floor(f.x / R.cell);
    const j = Math.floor(f.y / R.cell);
    if (i < 0 || j < 0 || i >= R.cols || j >= R.rows) continue;
    const pop = clamp(f.age / 0.18, 0, 1);
    const a = pop * clamp((f.life - f.age) / 2.5, 0, 1);
    if (a <= 0.02) continue;
    const idx = j * R.cols + i;
    const p = buf[idx];
    const r = clamp(lerp(p & 255, FOOD[0] * f.tint, a), 0, 255) | 0;
    const g = clamp(lerp((p >>> 8) & 255, FOOD[1] * f.tint, a), 0, 255) | 0;
    const b = clamp(lerp((p >>> 16) & 255, FOOD[2] * f.tint, a), 0, 255) | 0;
    buf[idx] = (255 << 24) | (b << 16) | (g << 8) | r;
    occ[idx] = 32000;
  }
}

function drawRipples(half) {
  for (const rp of ripples) {
    const p = clamp(rp.age / rp.dur, 0, 1);
    const radius = 0.6 + rp.maxR * (1 - Math.pow(1 - p, 2.2));
    const alpha = Math.pow(1 - p, 1.3) * 0.8;
    if (alpha <= 0.02) continue;
    const ci = rp.x / R.cell;
    const cj = rp.y / R.cell;
    const n = Math.max(8, Math.ceil(TAU * radius * 1.15));
    const seen = new Set();
    ctx.fillStyle = `rgba(${rp.color[0] | 0},${rp.color[1] | 0},${rp.color[2] | 0},${alpha.toFixed(3)})`;
    for (let q = 0; q < n; q++) {
      const a = (q / n) * TAU;
      const i = Math.floor(ci + Math.cos(a) * radius);
      const j = Math.floor(cj + Math.sin(a) * radius);
      const key = i * 65536 + j;
      if (seen.has(key) || i < 0 || j < 0 || i >= R.cols || j >= R.rows) continue;
      seen.add(key);
      ctx.fillText(rp.chars[q % rp.chars.length], i * R.cell + half, j * R.cell + half);
    }
  }
}

// Large or high-DPI screens can make a full frame expensive. When the average
// frame cost gets close to the 60 fps budget, drop to ~30 fps; go back up
// once it is comfortably cheap again.
let last = 0;
let frameCost = 0;
let throttled = false;
function frame(now) {
  requestAnimationFrame(frame);
  // a zero-sized window (still loading, minimised) has nothing to draw into
  if (!R.W || !R.H) return;
  if (throttled && last && now - last < 31) return;
  const dt = last ? clamp((now - last) / 1000, 0, 0.05) : 0.016;
  last = now;
  const t0 = performance.now();
  step(dt);
  render(dt);
  frameCost = lerp(frameCost, performance.now() - t0, 0.05);
  if (!throttled && frameCost > 11) throttled = true;
  else if (throttled && frameCost < 6) throttled = false;
}

/* =========================================================================
   UI: greeting, clock, search, shortcuts
   ========================================================================= */

const $ = (id) => document.getElementById(id);

function updateClock() {
  const now = new Date();
  const h = now.getHours();
  const name = settings.name.trim();
  let greet;
  if (h < 5 || h >= 22) greet = name ? `Still up, ${name}?` : "Still up?";
  else {
    const part = h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
    greet = name ? `${part}, ${name}` : part;
  }
  $("greeting").textContent = greet;

  const date = now.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
  const time = now.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit", hour12: !settings.clock24 });
  $("clock").textContent = `${date} · ${time}`.toUpperCase();
}

function looksLikeUrl(text) {
  if (/\s/.test(text)) return false;
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(text)) return true;
  if (/^(localhost|\d{1,3}(\.\d{1,3}){3})(:\d+)?(\/.*)?$/i.test(text)) return true;
  const m = /^[^\s/:]+\.([a-z]{2,})(:\d+)?(\/.*)?$/i.exec(text);
  if (!m) return false;
  // "node.js" or "config.json" alone is more likely a search than a site;
  // with a port, a path or "www." it is treated as an address again.
  if (m[2] || m[3] || /^www\./i.test(text)) return true;
  return !FILE_LIKE_TLDS.has(m[1].toLowerCase());
}

const FILE_LIKE_TLDS = new Set([
  "js", "mjs", "cjs", "ts", "tsx", "jsx", "json", "md", "txt", "py", "rb", "php", "java", "kt", "swift",
  "c", "h", "cpp", "hpp", "cs", "rs", "html", "htm", "css", "scss", "xml", "yml", "yaml", "toml", "ini",
  "cfg", "lock", "log", "csv", "sql", "sh", "bat", "exe", "dmg", "pdf", "doc", "docx", "xls", "xlsx",
  "ppt", "pptx", "png", "jpg", "jpeg", "gif", "svg", "webp", "mp3", "mp4", "mov", "wav", "zip", "tar", "gz",
]);

function setupComposer() {
  const form = $("composer");
  const input = $("query");
  const send = $("send");
  input.addEventListener("input", () => {
    send.disabled = input.value.trim() === "";
  });
  form.addEventListener("submit", (ev) => {
    ev.preventDefault();
    const text = input.value.trim();
    if (!text) return;
    const webSearch = () => (window.location.href = `https://www.google.com/search?q=${encodeURIComponent(text)}`);
    if (looksLikeUrl(text)) {
      const local = /^(localhost|127\.|\d{1,3}(\.\d{1,3}){3})/i.test(text);
      window.location.href = /^[a-z][a-z0-9+.-]*:\/\//i.test(text) ? text : `${local ? "http" : "https"}://${text}`;
    } else if (ext && ext.search && ext.search.query) {
      // the browser's default engine; Safari has no search API and lands below
      try {
        Promise.resolve(ext.search.query({ text, disposition: "CURRENT_TAB" })).catch(webSearch);
      } catch {
        webSearch();
      }
    } else {
      webSearch();
    }
  });
}

// Chromium serves favicons from /_favicon/ when the manifest asks for the
// "favicon" permission. Firefox has no such endpoint, but its topSites API can
// inline them as data URLs instead.
const hasFaviconEndpoint = ((ext && ext.runtime.getManifest().permissions) || []).includes("favicon");
// Safari has no topSites API: no tiles there, so Tweaks leaves out their settings
const hasTopSites = !ext || !!ext.topSites;
// As on Firefox's new tab: up to 8 tiles a row, 1 to 4 rows.
const SHORTCUT_COLUMNS = 8;
const SHORTCUT_ROWS_MAX = 4;
// Keep in step with the .shortcut width and .shortcuts gap in newtab.css.
const SHORTCUT_WIDTH = 84;
const SHORTCUT_GAP = 4;

const isWebUrl = (site) => site && typeof site.url === "string" && /^https?:/i.test(site.url);

async function getTopSites(limit) {
  if (!ext || !ext.topSites) return [];
  if (hasFaviconEndpoint) {
    const sites = await new Promise((resolve) => ext.topSites.get((list) => resolve(list || [])));
    return sites.filter(isWebUrl);
  }
  // Firefox: the shortcuts of its own new tab page, pinned ones included,
  // topped up with the most visited sites when more rows are asked for.
  const get = (options) =>
    ext.topSites.get({ includeFavicon: true, limit, ...options }).then(
      (list) => (list || []).filter(isWebUrl),
      () => [],
    );
  const sites = await get({ newtab: true });
  if (sites.length >= limit) return sites;
  const seen = new Set(sites.map((site) => siteName(site.url)));
  for (const site of await get({})) {
    if (sites.length >= limit) break;
    if (seen.has(siteName(site.url))) continue;
    seen.add(siteName(site.url));
    sites.push(site);
  }
  return sites;
}

function faviconUrl(site) {
  if (site.favicon) return site.favicon;
  if (hasFaviconEndpoint) {
    const u = new URL(ext.runtime.getURL("/_favicon/"));
    u.searchParams.set("pageUrl", site.url);
    u.searchParams.set("size", "32");
    return u.toString();
  }
  return "";
}

// "github.com" -> "github", "mail.google.com" -> "mail.google", "bbc.co.uk" -> "bbc"
function siteName(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "").replace(/\.[a-z]{2,}(\.[a-z]{2})?$/i, "");
  } catch {
    return url;
  }
}

function shortTitle(site) {
  const title = (site.title || "").trim();
  return title && title.length <= 16 ? title : siteName(site.url);
}

function shortcutLink(site) {
  const label = shortTitle(site);
  const a = document.createElement("a");
  a.className = "shortcut";
  a.href = site.url;
  a.title = site.title || site.url;

  const tile = document.createElement("span");
  tile.className = "shortcut-tile";
  const letter = document.createElement("span");
  letter.className = "shortcut-letter";
  letter.setAttribute("aria-hidden", "true");
  letter.textContent = (label[0] || "?").toUpperCase();
  const icon = faviconUrl(site);
  if (icon) {
    const img = document.createElement("img");
    img.src = icon;
    img.alt = "";
    img.addEventListener("error", () => img.replaceWith(letter), { once: true });
    tile.append(img);
  } else {
    tile.append(letter);
  }

  const name = document.createElement("span");
  name.className = "shortcut-label";
  name.textContent = label;
  a.append(tile, name);
  return a;
}

let shortcutSites = [];
let shortcutRequest = 0;
let shortcutLayout = "";

// Fetches the sites, then lays them out.
function renderShortcuts() {
  const nav = $("shortcuts");
  nav.hidden = !settings.shortcuts;
  if (!settings.shortcuts) return;
  const request = ++shortcutRequest;
  // an API that fails or differs from what getTopSites expects means no tiles
  getTopSites(SHORTCUT_COLUMNS * SHORTCUT_ROWS_MAX).catch(() => []).then((sites) => {
    if (request !== shortcutRequest) return; // a newer fetch is on its way
    shortcutSites = sites;
    layoutShortcuts(true);
  });
}

// As many tiles a row as the search bar's width holds, and the chosen number
// of rows, minus any row that would run into the top bar or the bottom edge.
function layoutShortcuts(force = false) {
  const nav = $("shortcuts");
  if (!settings.shortcuts) return;
  const width = $("composer").offsetWidth;
  const cols = clamp(Math.floor((width + SHORTCUT_GAP) / (SHORTCUT_WIDTH + SHORTCUT_GAP)), 1, SHORTCUT_COLUMNS);
  const wanted = clamp(Math.round(settings.shortcutRows), 1, SHORTCUT_ROWS_MAX);
  const key = `${cols}:${wanted}:${window.innerHeight}`;
  if (!force && key === shortcutLayout) return;
  shortcutLayout = key;

  const tiles = shortcutSites.slice(0, cols * wanted).map(shortcutLink);
  const top = $("picker").getBoundingClientRect().bottom + 12;
  const bottom = window.innerHeight - 56;
  for (let rows = wanted; rows >= 1; rows--) {
    const shown = tiles.slice(0, cols * rows);
    nav.style.setProperty("--cols", Math.max(1, Math.min(cols, shown.length)));
    nav.replaceChildren(...shown);
    if (rows === 1) break;
    if ($("clock").getBoundingClientRect().top >= top && nav.getBoundingClientRect().bottom <= bottom) break;
  }
}

/* =========================================================================
   UI: animal picker
   ========================================================================= */

const drawAnimalIcon = (canvas, A, cell) => drawPixelIcon(canvas, A.icon, cell);

// Draws a pixel-art icon ({ ink, rows }), `cell` CSS pixels per pixel, snapped
// to whole device pixels so the art stays crisp.
function drawPixelIcon(canvas, icon, cell) {
  const { ink, rows } = icon;
  const dpr = window.devicePixelRatio || 1;
  const px = Math.max(1, Math.round(cell * dpr));
  const gap = px >= 4 ? 1 : 0; // a hairline grid, like the background, once pixels are big enough
  const n = rows.length;
  canvas.width = canvas.height = n * px;
  canvas.style.width = canvas.style.height = `${(n * px) / dpr}px`;
  const g = canvas.getContext("2d");
  g.clearRect(0, 0, canvas.width, canvas.height);
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      const c = ink[row[i]];
      if (!c) continue;
      const k = 0.88 + 0.24 * hash2(i, j, 7); // same per-cell texture as the animals
      g.fillStyle = `rgba(${(c[0] * k) | 0}, ${(c[1] * k) | 0}, ${(c[2] * k) | 0}, ${c[3] ?? 1})`;
      g.fillRect(i * px, j * px, px - gap, px - gap);
    }
  });
}

const MENU_COLUMNS = 2;
const glowOf = (A, alpha) => `rgba(${A.swatch.join(", ")}, ${alpha})`;

function setupPicker() {
  const picker = $("picker");
  const toggle = $("pickerToggle");
  const menu = $("pickerMenu");

  const items = ANIMALS.map((A, n) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "picker-item";
    b.setAttribute("role", "menuitemradio");
    b.tabIndex = -1;
    b.dataset.value = A.id;
    b.style.setProperty("--glow", glowOf(A, 0.55));
    const icon = document.createElement("canvas");
    icon.className = "animal-icon";
    icon.setAttribute("aria-hidden", "true");
    drawAnimalIcon(icon, A, 2);
    const label = document.createElement("span");
    label.textContent = A.label;
    b.append(icon, label);
    if (n < 10) {
      const key = document.createElement("kbd");
      key.textContent = String((n + 1) % 10);
      key.setAttribute("aria-hidden", "true");
      b.append(key);
    }
    b.addEventListener("click", (ev) => {
      switchAnimal(A.id);
      sync();
      // hand focus back only to keyboard users, so mouse users get no stray focus ring
      setOpen(false, ev.detail === 0);
    });
    menu.append(b);
    return b;
  });

  const isOpen = () => picker.hasAttribute("data-open");
  function setOpen(open, focusToggle = false) {
    picker.toggleAttribute("data-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    if (open) (items.find((b) => b.dataset.value === current) || items[0]).focus({ preventScroll: true });
    else if (focusToggle) toggle.focus();
  }

  toggle.addEventListener("click", () => setOpen(!isOpen()));
  toggle.addEventListener("keydown", (ev) => {
    if (ev.key !== "ArrowDown" && ev.key !== "ArrowUp") return;
    ev.preventDefault();
    setOpen(true);
  });
  menu.addEventListener("keydown", (ev) => {
    const idx = items.indexOf(document.activeElement);
    let next = -1;
    // the menu is a grid of MENU_COLUMNS columns (see .picker-menu in newtab.css)
    if (ev.key === "ArrowDown") next = (idx + MENU_COLUMNS) % items.length;
    if (ev.key === "ArrowUp") next = (idx - MENU_COLUMNS + items.length) % items.length;
    if (ev.key === "ArrowRight") next = (idx + 1) % items.length;
    if (ev.key === "ArrowLeft") next = (idx - 1 + items.length) % items.length;
    if (ev.key === "Home") next = 0;
    if (ev.key === "End") next = items.length - 1;
    if (ev.key === "Escape") {
      ev.preventDefault();
      ev.stopPropagation();
      setOpen(false, true);
      return;
    }
    if (ev.key === "Tab") setOpen(false);
    if (next < 0) return;
    ev.preventDefault();
    items[next].focus();
  });
  document.addEventListener("pointerdown", (ev) => {
    if (isOpen() && !picker.contains(ev.target)) setOpen(false);
  });

  // zooming or moving to another screen changes the device pixel ratio: redraw crisp
  let drawnAt = window.devicePixelRatio;
  window.addEventListener("resize", () => {
    if (window.devicePixelRatio === drawnAt) return;
    drawnAt = window.devicePixelRatio;
    items.forEach((b, n) => drawAnimalIcon(b.querySelector("canvas"), ANIMALS[n], 2));
    sync();
  });

  function sync() {
    const A = ANIMAL_BY_ID[current];
    for (const b of items) b.setAttribute("aria-checked", String(b.dataset.value === current));
    drawAnimalIcon($("pickerIcon"), A, 1.5);
    toggle.style.setProperty("--glow", glowOf(A, 0.6));
    $("pickerName").textContent = A.label;
    toggle.setAttribute("aria-label", `Animal: ${A.label}`);
    syncTweaks();
  }

  return sync;
}

/* =========================================================================
   UI: weather
   The only feature that goes online, and only once it is switched on: the
   city typed in Tweaks goes to Open-Meteo (free, no key), which finds it and
   returns the current weather. Results are cached for half an hour, so
   opening tabs does not call the service each time.
   ========================================================================= */

const WEATHER_KEY = "asciiNewtab.weather";
const WEATHER_TTL = 30 * 60 * 1000;
// Firefox asks the user before an add-on may send location data anywhere.
// The scheme check keeps Safari out should it add getBrowserInfo (webkit.org/b/294455).
const isGecko = !!(ext && ext.runtime.getBrowserInfo) && location.protocol === "moz-extension:";
const LOCATION_CONSENT = { data_collection: ["locationInfo"] };
let weatherTyping = 0;
let weatherRequest = 0;

const WEATHER_ICONS = {
  sun: {
    ink: { S: [255, 214, 90], r: [255, 176, 70, 0.85] },
    rows: [
      ".............",
      "......r......",
      "..r...r...r..",
      "...r..S..r...",
      "....SSSSS....",
      "....SSSSS....",
      ".rrSSSSSSS.rr",
      "....SSSSS....",
      "....SSSSS....",
      "...r..S..r...",
      "..r.......r..",
      "......r......",
      "......r......",
    ],
  },
  moon: {
    ink: { M: [232, 226, 200], s: [255, 244, 200, 0.8] },
    rows: [
      ".............",
      ".............",
      "....MM....s..",
      "...MM........",
      "..MMM........",
      "..MMM......s.",
      ".MMMM........",
      ".MMMMM.......",
      "..MMMMM......",
      "..MMMMMMMMs..",
      "....MMMM.....",
      ".............",
      ".............",
    ],
  },
  cloud: {
    ink: { W: [222, 228, 240], G: [160, 170, 190] },
    rows: [
      ".............",
      ".............",
      ".............",
      "......WW.....",
      ".....WWWW....",
      "...WWWWWWW...",
      "..WWWWWWWWW..",
      "..WWWWWWWWWW.",
      "..WWWWWWWWWW.",
      "..GGGGGGGGGG.",
      ".............",
      ".............",
      ".............",
    ],
  },
  sunCloud: {
    ink: { S: [255, 214, 90], r: [255, 176, 70, 0.85], W: [222, 228, 240], G: [160, 170, 190] },
    rows: [
      "r...r..r.....",
      ".r....r......",
      "...SSS.......",
      "..SSSS.......",
      "r.SSSSWWrr...",
      "..SSSWWWW....",
      ".r..WWWWWW...",
      "r.WWWWWWWWW..",
      "..WWWWWWWWWW.",
      "..WWWWWWWWWW.",
      "..GGGGGGGGGG.",
      ".............",
      ".............",
    ],
  },
  moonCloud: {
    ink: { M: [232, 226, 200], W: [196, 204, 222], G: [140, 150, 172] },
    rows: [
      ".............",
      "...M.........",
      "..MM.........",
      ".MMM.........",
      ".MMM.........",
      ".MMMMWWWW....",
      "..MMWWWWWW...",
      "..WWWWWWWWW..",
      "..WWWWWWWWWW.",
      "..WWWWWWWWWW.",
      "..GGGGGGGGGG.",
      ".............",
      ".............",
    ],
  },
  fog: {
    ink: { f: [190, 198, 214, 0.9] },
    rows: [
      ".............",
      ".............",
      ".............",
      "..ffffffff...",
      ".............",
      ".fffffff.....",
      ".............",
      "....ffffffff.",
      ".............",
      "..fffffff....",
      ".............",
      ".............",
      ".............",
    ],
  },
  rain: {
    ink: { W: [200, 208, 226], G: [140, 150, 172], B: [110, 172, 255] },
    rows: [
      ".............",
      ".....WWWW....",
      "....WWWWWW...",
      "...WWWWWWW...",
      "..WWWWWWWWWW.",
      "..WWWWWWWWWW.",
      "..WWWWWWWWWW.",
      "..GGGGGGGGGG.",
      ".............",
      "...B..B..B...",
      ".............",
      "..B..B..B....",
      ".............",
    ],
  },
  snow: {
    ink: { W: [210, 216, 232], G: [150, 160, 182], F: [240, 246, 255] },
    rows: [
      ".............",
      ".....WWWW....",
      "....WWWWWW...",
      "...WWWWWWW...",
      "..WWWWWWWWWW.",
      "..WWWWWWWWWW.",
      "..WWWWWWWWWW.",
      "..GGGGGGGGGG.",
      ".............",
      "...F......F..",
      ".......F.....",
      ".............",
      ".....F...F...",
    ],
  },
  storm: {
    ink: { D: [120, 128, 150], d: [84, 90, 110], Y: [255, 220, 80] },
    rows: [
      ".............",
      ".....DDDD....",
      "....DDDDDD...",
      "..DDDDDDDDD..",
      "..DDDDDDDDDD.",
      "..DDDDDDDDDD.",
      "..DDDDDDDDDD.",
      "..dddddddddd.",
      ".......Y.....",
      "......Y......",
      ".....YYY.....",
      "......Y......",
      ".....Y.......",
    ],
  },
};

// WMO weather code -> icon and words
function describeWeather(code, day) {
  if (code <= 1) return [day ? "sun" : "moon", code === 0 ? "Clear" : "Mainly clear"];
  if (code === 2) return [day ? "sunCloud" : "moonCloud", "Partly cloudy"];
  if (code === 3) return ["cloud", "Overcast"];
  if (code === 45 || code === 48) return ["fog", "Fog"];
  if (code >= 51 && code <= 57) return ["rain", code >= 56 ? "Freezing drizzle" : "Drizzle"];
  if (code >= 61 && code <= 67) return ["rain", code >= 66 ? "Freezing rain" : "Rain"];
  if (code >= 71 && code <= 77) return ["snow", "Snow"];
  if (code >= 80 && code <= 82) return ["rain", "Showers"];
  if (code === 85 || code === 86) return ["snow", "Snow showers"];
  if (code >= 95) return ["storm", "Thunderstorm"];
  return ["cloud", "Cloudy"];
}

function weatherNote(text) {
  const note = $("tw-weatherCity-note");
  if (!note) return;
  note.replaceChildren(text ? `${text} ` : "");
  const a = document.createElement("a");
  a.href = "https://open-meteo.com/";
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  a.textContent = "Weather data by Open-Meteo.com";
  note.append(a);
}

function readWeatherCache() {
  try {
    return JSON.parse(localStorage.getItem(WEATHER_KEY) || "null");
  } catch {
    return null;
  }
}

function writeWeatherCache(entry) {
  try {
    localStorage.setItem(WEATHER_KEY, JSON.stringify(entry));
  } catch {
    /* best effort */
  }
}

async function getJson(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(8000), credentials: "omit" });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

async function findPlace(query) {
  const u = new URL("https://geocoding-api.open-meteo.com/v1/search");
  u.searchParams.set("name", query.split(",")[0].trim()); // "Paris, France" -> "Paris"
  u.searchParams.set("count", "1");
  u.searchParams.set("language", (navigator.language || "en").slice(0, 2));
  u.searchParams.set("format", "json");
  const r = ((await getJson(u)).results || [])[0];
  return r && Number.isFinite(r.latitude) && Number.isFinite(r.longitude)
    ? { name: String(r.name || query), country: String(r.country_code || ""), lat: r.latitude, lon: r.longitude }
    : null;
}

async function fetchForecast(place, unit) {
  const u = new URL("https://api.open-meteo.com/v1/forecast");
  u.searchParams.set("latitude", place.lat.toFixed(3));
  u.searchParams.set("longitude", place.lon.toFixed(3));
  u.searchParams.set("current", "temperature_2m,apparent_temperature,weather_code,is_day");
  u.searchParams.set("daily", "temperature_2m_max,temperature_2m_min");
  u.searchParams.set("timezone", "auto");
  u.searchParams.set("forecast_days", "1");
  if (unit === "f") u.searchParams.set("temperature_unit", "fahrenheit");
  const data = await getJson(u);
  const c = data.current || {};
  const d = data.daily || {};
  if (!Number.isFinite(c.temperature_2m)) throw new Error("no current weather");
  return {
    temp: c.temperature_2m,
    feels: c.apparent_temperature,
    code: c.weather_code,
    day: c.is_day === 1,
    hi: (d.temperature_2m_max || [])[0],
    lo: (d.temperature_2m_min || [])[0],
  };
}

function renderWeather(entry) {
  const { now, place } = entry;
  const [icon, words] = describeWeather(now.code, now.day);
  const deg = (t) => (Number.isFinite(t) ? `${Math.round(t)}°` : "–");
  drawPixelIcon($("weatherIcon"), WEATHER_ICONS[icon], 1.5);
  $("weatherTemp").textContent = deg(now.temp);
  $("weatherPlace").textContent = place.name;
  $("weatherCond").textContent = `${words} in ${place.name}${place.country ? `, ${place.country}` : ""}`;
  $("weatherMeta").textContent = `Feels like ${deg(now.feels)} · H ${deg(now.hi)} L ${deg(now.lo)}`;
  $("weather").hidden = false;
  weatherNote(`${place.name}${place.country ? `, ${place.country}` : ""}.`);
}

async function hasLocationConsent() {
  if (!isGecko) return true; // in Chromium, switching the weather on is the consent
  try {
    return await ext.permissions.contains(LOCATION_CONSENT);
  } catch {
    return false;
  }
}

// Runs inside the click on the switch, as Firefox only asks from a user action.
function onWeatherSwitched() {
  if (!settings.weather) {
    updateWeather();
    return;
  }
  if (!isGecko) {
    updateWeather(true);
    return;
  }
  let asking;
  try {
    asking = ext.permissions.request(LOCATION_CONSENT);
  } catch {
    asking = Promise.resolve(false);
  }
  asking.then(
    (granted) => {
      if (granted) {
        updateWeather(true);
        return;
      }
      settings.weather = false;
      saveSettings();
      syncTweaks();
      updateWeather();
      weatherNote("Firefox did not allow sending your city.");
    },
    () => weatherNote("Firefox did not allow sending your city."),
  );
}

async function updateWeather(force = false) {
  const box = $("weather");
  const query = settings.weatherCity.trim();
  if (!settings.weather) {
    box.hidden = true;
    weatherNote("Off. Once on, your city is sent to Open-Meteo to get its weather.");
    return;
  }
  if (!query) {
    box.hidden = true;
    weatherNote("Type a city above.");
    return;
  }
  const unit = settings.fahrenheit ? "f" : "c";
  const key = query.toLowerCase();
  const cache = readWeatherCache();
  const sameCity = cache && cache.key === key && cache.place;
  const fresh = sameCity && cache.unit === unit && cache.now;
  if (fresh) renderWeather(cache); // show what we have straight away
  if (fresh && !force && Date.now() - cache.at < WEATHER_TTL) return;
  if (!(await hasLocationConsent())) {
    box.hidden = true;
    weatherNote("Firefox has not allowed sending your city: switch the weather off and on again.");
    return;
  }

  const request = ++weatherRequest;
  if (!fresh) weatherNote("Looking it up...");
  try {
    const place = sameCity ? cache.place : await findPlace(query);
    if (request !== weatherRequest) return; // a newer lookup has started
    if (!place) {
      box.hidden = true;
      weatherNote(`No place called "${query}".`);
      return;
    }
    const now = await fetchForecast(place, unit);
    if (request !== weatherRequest) return;
    const entry = { key, place, unit, at: Date.now(), now };
    writeWeatherCache(entry);
    renderWeather(entry);
  } catch {
    if (request !== weatherRequest) return;
    if (!fresh) box.hidden = true;
    weatherNote("Could not reach Open-Meteo.");
  }
}

/* =========================================================================
   UI: tweaks panel
   ========================================================================= */

const CONTROLS = [
  { section: "You" },
  { key: "name", label: "Your name", type: "text", placeholder: "Shown in the greeting" },
  { key: "clock24", label: "24-hour clock", type: "switch" },
  { key: "shortcuts", label: "Show shortcuts", type: "switch" },
  { key: "shortcutRows", label: "Shortcut rows", type: "range", min: 1, max: SHORTCUT_ROWS_MAX, step: 1, fmt: (v) => String(Math.round(v)) },
  { section: "New tab" },
  { key: "random", label: "Random animal each new tab", type: "switch" },
  { section: "Interaction" },
  { key: "reach", label: "Tap reach", type: "range", min: 80, max: 480, step: 10, fmt: (v) => `${v | 0}px` },
  { key: "scare", label: "Startle strength", type: "range", min: 0, max: 2, step: 0.05, fmt: (v) => v.toFixed(2) },
  { key: "splatter", label: "Burst when tapped too fast", type: "switch" },
  { key: "blood", label: "Blood effect", type: "switch" },
  { section: "Movement" },
  { key: "density", label: "Density", type: "range", min: 0.2, max: 2.5, step: 0.05, fmt: (v) => v.toFixed(2) },
  { key: "speed", label: "Speed", type: "range", min: 0.1, max: 3, step: 0.05, fmt: (v) => v.toFixed(2) },
  { key: "direction", label: "Direction", type: "range", min: 0, max: 359, step: 1, tune: true, fmt: (v) => `${v | 0}°` },
  { key: "spread", label: "Spread", type: "range", min: 0, max: 1, step: 0.01, tune: true, fmt: (v) => v.toFixed(2) },
  { key: "sway", label: "Sway", type: "range", min: 0, max: 1, step: 0.01, fmt: (v) => v.toFixed(2) },
  { section: "Look" },
  { key: "size", label: "Size", type: "range", min: 0.5, max: 2.2, step: 0.05, fmt: (v) => v.toFixed(2) },
  { key: "depth", label: "Depth", type: "range", min: 0, max: 1, step: 0.01, fmt: (v) => v.toFixed(2) },
  { key: "cell", label: "Cell size", type: "range", min: 6, max: 16, step: 1, fmt: (v) => `${v | 0}px` },
  { key: "trails", label: "ASCII trails", type: "switch" },
  { key: "bokeh", label: "Foreground blur", type: "switch" },
  { section: "Weather" },
  { key: "weather", label: "Show weather", type: "switch" },
  { key: "weatherCity", label: "City", type: "text", placeholder: "Paris, Tokyo, Montréal...", maxLength: 60, note: true },
  { key: "fahrenheit", label: "Fahrenheit", type: "switch" },
];

const controlEls = {};

function getValue(c) {
  return c.tune ? settings.tune[current][c.key] : settings[c.key];
}

function setValue(c, v) {
  if (c.tune) settings.tune[current][c.key] = v;
  else settings[c.key] = v;
  saveSettings();
  onSettingChanged(c.key);
}

function onSettingChanged(key) {
  if (key === "density" || key === "bokeh") syncPopulation();
  if (key === "cell") {
    resize();
  }
  if (key === "name" || key === "clock24") updateClock();
  if ((key === "splatter" && !settings.splatter) || (key === "blood" && !settings.blood)) clearGore();
  if (key === "weather") onWeatherSwitched();
  if (key === "weatherCity") {
    // look the place up once typing pauses
    clearTimeout(weatherTyping);
    weatherTyping = setTimeout(() => updateWeather(true), 800);
  }
  if (key === "fahrenheit") updateWeather(true);
  if (key === "shortcuts") renderShortcuts();
  if (key === "shortcutRows") layoutShortcuts(true);
}

function buildTweaks() {
  const body = $("tweaksBody");
  for (const c of CONTROLS) {
    if (c.section) {
      const h = document.createElement("div");
      h.className = "tweaks-section";
      h.textContent = c.section;
      body.append(h);
      continue;
    }
    if (!hasTopSites && (c.key === "shortcuts" || c.key === "shortcutRows")) continue;
    const row = document.createElement("div");
    row.className = "control" + (c.type === "switch" ? " switch" : "");
    const id = `tw-${c.key}`;
    const label = document.createElement("label");
    label.htmlFor = id;
    label.textContent = c.label;
    row.append(label);

    if (c.type === "range") {
      const o = document.createElement("output");
      o.htmlFor = id;
      const input = document.createElement("input");
      input.type = "range";
      input.id = id;
      input.min = c.min;
      input.max = c.max;
      input.step = c.step;
      input.addEventListener("input", () => {
        const v = parseFloat(input.value);
        setValue(c, v);
        paintRange(c);
      });
      row.append(o, input);
      controlEls[c.key] = { c, input, o };
    } else if (c.type === "switch") {
      const b = document.createElement("button");
      b.type = "button";
      b.id = id;
      b.className = "toggle";
      b.setAttribute("role", "switch");
      b.addEventListener("click", () => {
        setValue(c, !getValue(c));
        paintSwitch(c);
      });
      row.append(b);
      controlEls[c.key] = { c, input: b };
    } else {
      const input = document.createElement("input");
      input.type = "text";
      input.id = id;
      input.maxLength = c.maxLength || 40;
      input.placeholder = c.placeholder || "";
      input.spellcheck = false;
      input.addEventListener("input", () => setValue(c, input.value));
      row.append(input);
      if (c.note) {
        const note = document.createElement("p");
        note.className = "control-note";
        note.id = `${id}-note`;
        row.append(note);
      }
      controlEls[c.key] = { c, input };
    }
    body.append(row);
  }

  const panel = $("tweaks");
  const toggle = $("tweaksToggle");
  const setOpen = (open) => {
    panel.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
    if (open) syncTweaks();
  };
  toggle.addEventListener("click", () => setOpen(panel.hidden));
  $("tweaksClose").addEventListener("click", (ev) => {
    setOpen(false);
    // return focus only for keyboard users, so mouse users don't get a stray focus ring
    if (ev.detail === 0) toggle.focus();
  });
  $("tweaksReset").addEventListener("click", () => {
    const keep = {
      name: settings.name,
      animal: settings.animal,
      random: settings.random,
      weather: settings.weather,
      weatherCity: settings.weatherCity,
      fahrenheit: settings.fahrenheit,
    };
    settings = { ...structuredClone(DEFAULTS), ...keep };
    saveSettings();
    resize();
    syncPopulation();
    updateClock();
    renderShortcuts();
    syncTweaks();
  });
  document.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape" && !panel.hidden) setOpen(false);
  });
}

function paintRange(c) {
  const { input, o } = controlEls[c.key];
  const v = getValue(c);
  input.value = v;
  o.textContent = c.fmt(v);
  input.style.setProperty("--p", `${((v - c.min) / (c.max - c.min)) * 100}%`);
}

function paintSwitch(c) {
  controlEls[c.key].input.setAttribute("aria-checked", String(!!getValue(c)));
}

function syncTweaks() {
  for (const key in controlEls) {
    const { c, input } = controlEls[key];
    if (c.type === "range") paintRange(c);
    else if (c.type === "switch") paintSwitch(c);
    else if (document.activeElement !== input) input.value = getValue(c);
  }
}

/* =========================================================================
   Boot
   ========================================================================= */

const LAST_SHOWN_KEY = "asciiNewtab.lastShown";

function rememberShown(id) {
  try {
    localStorage.setItem(LAST_SHOWN_KEY, id);
  } catch {
    /* best effort */
  }
}

function chooseAnimalForThisTab() {
  if (!settings.random) return settings.animal;
  let lastShown = null;
  try {
    lastShown = localStorage.getItem(LAST_SHOWN_KEY);
  } catch {
    lastShown = null;
  }
  // never show the same animal twice in a row
  return pick(ANIMALS.filter((a) => a.id !== lastShown)).id;
}

let hintTimer = 0;
function showHint() {
  const el = $("hint");
  if (!el) return;
  el.textContent = ANIMAL_BY_ID[current].hint || "";
  el.classList.add("show");
  clearTimeout(hintTimer);
  hintTimer = setTimeout(hideHint, 3800);
}

function hideHint() {
  const el = $("hint");
  if (el) el.classList.remove("show");
}

function isTyping(el) {
  return el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable);
}

async function boot() {
  await loadSettings();
  try {
    await Promise.all([document.fonts.load('600 12px "Geist Mono"'), document.fonts.load('450 16px "Geist"')]);
  } catch {
    /* fall back to system fonts */
  }

  current = chooseAnimalForThisTab();
  rememberShown(current);
  resize();
  syncPopulation(true);

  buildTweaks();
  const syncPicker = setupPicker();
  syncPicker();
  setupComposer();
  renderShortcuts();
  updateWeather();
  setInterval(() => {
    if (!document.hidden) updateWeather();
  }, 5 * 60 * 1000);
  updateClock();
  let clockTimer = setInterval(updateClock, 1000);
  showHint();

  // pause the clock while the tab is hidden; refresh it and the top sites on return
  document.addEventListener("visibilitychange", () => {
    clearInterval(clockTimer);
    clockTimer = 0;
    if (document.hidden) return;
    updateClock();
    clockTimer = setInterval(updateClock, 1000);
    renderShortcuts();
    updateWeather();
    last = 0;
  });

  window.addEventListener("resize", () => {
    resize();
    syncPopulation();
    layoutShortcuts();
  });

  // taps on empty space feed or startle the animals
  window.addEventListener("pointerdown", (ev) => {
    if (ev.button !== 0 || !ev.isPrimary) return;
    if (ev.target.closest(".glass, .tweaks, a, button, input, label")) return;
    if (document.activeElement && isTyping(document.activeElement)) document.activeElement.blur();
    tap(ev.clientX * R.dpr, ev.clientY * R.dpr);
  });

  window.addEventListener("pointermove", (ev) => {
    pointer.x = ev.clientX * R.dpr;
    pointer.y = ev.clientY * R.dpr;
    pointer.active = true;
    pointer.movedAt = performance.now();
  });
  document.addEventListener("pointerleave", () => (pointer.active = false));
  window.addEventListener("blur", () => (pointer.active = false));

  document.addEventListener("keydown", (ev) => {
    if (isTyping(document.activeElement) || ev.metaKey || ev.ctrlKey || ev.altKey) return;
    if (ev.key === "/") {
      ev.preventDefault();
      $("query").focus();
      return;
    }
    // 1 to 9 pick the first nine animals, 0 the tenth
    const n = /^[0-9]$/.test(ev.key) ? (Number(ev.key) + 9) % 10 : -1;
    if (n >= 0 && n < ANIMALS.length) {
      switchAnimal(ANIMALS[n].id);
      syncPicker();
    }
  });

  if (hasExtStorage) {
    // keep multiple open new tabs in step
    ext.storage.onChanged.addListener((changes, area) => {
      // Safari before 18.4 passes no area name
      if ((area && area !== "sync") || !changes[STORAGE_KEY]) return;
      const next = changes[STORAGE_KEY].newValue;
      if (!next || JSON.stringify(next) === JSON.stringify(settings)) return;
      const prevAnimal = settings.animal;
      const prevCell = settings.cell;
      settings = sanitizeSettings(next);
      if (settings.cell !== prevCell) resize();
      if (!settings.random && settings.animal !== prevAnimal) showAnimal(settings.animal);
      syncPopulation();
      syncPicker();
      updateClock();
      renderShortcuts();
      updateWeather();
    });
  }

  requestAnimationFrame(frame);
}

boot();
