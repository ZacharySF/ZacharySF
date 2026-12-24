// One mark per project, drawn like cram's (nunera/cram, brand/cram-mark.js): a heavy shape that is solid at one end and
// dissolves into dither at the other, with one solid dot. Units are 64 × 64. rika! and rika-learn keep the logo they
// already have.
import { threshold } from "./dither.mjs";

const rad = (deg) => (deg * Math.PI) / 180;

const arc = (cx, cy, r, from, to, n = 72) => Array.from({ length: n + 1 }, (_, i) => {
  const a = rad(from + ((to - from) * i) / n);
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
});

/** Flattens an SVG path of M, L, H, V, C, Q and Z into one closed polygon. */
function polygon(d, scale = 1, dx = 0, dy = 0) {
  const out = [];
  let [x, y] = [0, 0];
  const bezier = (pts, n = 14) => {
    for (let i = 1; i <= n; i++) {
      let level = pts;
      while (level.length > 1) level = level.slice(1).map((p, k) => p.map((v, c) => level[k][c] + (v - level[k][c]) * (i / n)));
      out.push(level[0]);
    }
    [x, y] = pts.at(-1);
  };
  for (const [, op, args] of d.matchAll(/([MLHVCQZ])([^MLHVCQZ]*)/g)) {
    const n = (args.match(/-?[\d.]+/g) ?? []).map(Number);
    if (op === "M" || op === "L") for (let i = 0; i < n.length; i += 2) out.push(([x, y] = [n[i], n[i + 1]]));
    if (op === "H") out.push([(x = n[0]), y]);
    if (op === "V") out.push([x, (y = n[0])]);
    if (op === "C") for (let i = 0; i < n.length; i += 6) bezier([[x, y], [n[i], n[i + 1]], [n[i + 2], n[i + 3]], [n[i + 4], n[i + 5]]]);
    if (op === "Q") for (let i = 0; i < n.length; i += 4) bezier([[x, y], [n[i], n[i + 1]], [n[i + 2], n[i + 3]]]);
  }
  return out.map(([px, py]) => [px * scale + dx, py * scale + dy]);
}

const inPolygon = (pts, x, y) => {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i];
    const [xj, yj] = pts[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
};

/** A stroked line with round ends: how far a point is from it, and where along it (0 to 1) the nearest place is. */
function stroke(points, width) {
  const lengths = [0];
  for (let i = 1; i < points.length; i++) lengths.push(lengths[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  const total = lengths.at(-1);
  return (x, y) => {
    let best = Infinity;
    let t = 0;
    for (let i = 1; i < points.length; i++) {
      const [ax, ay] = points[i - 1];
      const [vx, vy] = [points[i][0] - ax, points[i][1] - ay];
      const k = Math.min(1, Math.max(0, ((x - ax) * vx + (y - ay) * vy) / (vx * vx + vy * vy || 1)));
      const d = Math.hypot(x - ax - k * vx, y - ay - k * vy);
      if (d < best) [best, t] = [d, (lengths[i - 1] + k * (lengths[i] - lengths[i - 1])) / total];
    }
    return best <= width / 2 ? t : -1;
  };
}

/** A filled polygon, solid from the top and dissolving toward `to`. */
const filled = (points, from, to) => (x, y) => (inPolygon(points, x, y) ? Math.min(1, Math.max(0, (y - from) / (to - from))) : -1);
const disc = (cx, cy, r, t = 0) => (x, y) => (Math.hypot(x - cx, y - cy) <= r ? t : -1);

// rika!'s cat in its box, from web/public/favicon.svg in ZacharySF/kitty (1024 units, the drawing spans 100 to 924)
const RIKA = 64 / 860;
const rikaAt = [-82 * RIKA, -218 * RIKA];
const CAT = "M100 600 H180 Q256 600 256 570 L256 552 Q256 528 262.9 505 L295.4 396.7 Q304 368 317.4 394.8 L361.3 482.5 Q372 504 396 504 H460 Q484 504 494.7 482.5 L538.6 394.8 Q552 368 560.6 396.7 L593.1 505 Q600 528 600 552 L600 570 Q600 600 676 600 H924 L924 640.59 C924 722.19 924 763 910.11 806.92 C892.66 854.88 854.88 892.66 806.92 910.11 C763 924 722.19 924 640.59 924 L383.41 924 C301.81 924 261 924 217.08 910.11 C169.12 892.66 131.34 854.88 113.89 806.92 C100 763 100 722.19 100 640.59 Z";
const rikaPoint = ([x, y]) => [x * RIKA + rikaAt[0], y * RIKA + rikaAt[1]];

/**
 * `parts` are tried in order; each says where along the dissolve a point is, or -1. `from` is where the dissolve
 * starts, `solid` names a part that has none, and nothing is drawn inside `hole`.
 */
export const MARKS = {
  rika: {
    from: 0.42,
    parts: [filled(polygon(CAT, RIKA, ...rikaAt), 12, 52), stroke([[792, 640], [792, 464], [797, 432], [812, 408], [836, 395], [864, 392]].map(rikaPoint), 4.6)],
    solid: 1,
  },
  misaos: { from: 0.45, parts: [stroke([[38, 11], [20, 11], ...arc(20, 20, 9, 270, 180, 10), [11, 44], ...arc(20, 44, 9, 180, 90, 10), [44, 53], ...arc(44, 44, 9, 90, 0, 10), [53, 22]], 9.5)], dot: [32, 32, 7.5] },
  "nixos-config": { from: 0.3, parts: [30, 90, 150, 210, 270, 330].map((a) => stroke([[32 + 9 * Math.cos(rad(a)), 32 + 9 * Math.sin(rad(a))], [32 + 27 * Math.cos(rad(a)), 32 + 27 * Math.sin(rad(a))]], 8.5)), dot: [32, 32, 5] },
  "tamu-etam": { from: 0.35, parts: [stroke(arc(18, 19, 8.5, 0, 360), 7.5), stroke([[49, 9], [15, 55]], 8.5)], solid: 0, dot: [46, 45, 9.5] },
  "research-evaluator": { from: 0.42, parts: [stroke([[9, 33], [24, 49], [49, 19]], 10.5)], dot: [56, 10, 5.25] },
  "rika-learn": { from: 0.35, parts: [stroke(arc(46, 18, 9, 0, 360), 4.6), stroke(arc(32, 32, 20, 150, 300), 4.6), stroke(arc(32, 32, 20, 120, -30), 4.6)], solid: 0, hole: [46, 18, 6.7], dot: [18, 46, 11.5] },
  contemprorary: { from: 0.4, parts: [filled(polygon("M32 4 C30 14 7 25 7 40 C7 49 14 54 20 54 C25 54 28 52 30 49 C29 55 26 59 22 61 L42 61 C38 59 35 55 34 49 C36 52 39 54 44 54 C50 54 57 49 57 40 C57 25 34 14 32 4 Z"), 6, 62)], dot: [32, 34, 5.25] },
  "ginseng-tui": { from: 0.5, parts: [stroke([[12, 12], [34, 32], [12, 52]], 10.5)], dot: [51, 50, 5.75] },
  ichor: { from: 0.45, parts: [stroke(Array.from({ length: 61 }, (_, i) => [8 + (i / 60) * 40, 32 - 17 * Math.sin((i / 60) * 2 * Math.PI)]), 9.5)], dot: [57, 32, 5.25] },
  "orion-mesh": { from: 0.25, parts: [disc(14, 50, 9), stroke([[14, 50], [46, 18]], 9.5)], dot: [53, 11, 6.5] },
  ZacharySF: { from: 0.6, parts: [stroke([[12, 13], [48, 13], [14, 51], [42, 51]], 10.5)], dot: [55.5, 51, 5.25] },
};

/** Draws a mark `size` px wide at (x, y) into the raster: whole cells of dither, cut to the smooth outline. */
export function drawMark(raster, id, x, y, size, stops, ink) {
  const { parts, from, dot, dots = dot ? [dot] : [], solid = -1, hole = [0, 0, 0] } = MARKS[id];
  const { scale } = raster;
  const unit = 64 / size;
  // Which part a point is on, and how far into the dissolve.
  const at = (ux, uy) => {
    if (Math.hypot(ux - hole[0], uy - hole[1]) < hole[2]) return -1;
    for (let i = 0; i < parts.length; i++) {
      const t = parts[i](ux, uy);
      if (t >= 0) return i === solid ? 0 : t;
    }
    return -1;
  };
  for (let py = 0; py < size * scale; py++)
    for (let px = 0; px < size * scale; px++) {
      const own = at((px + 0.5) * (unit / scale), (py + 0.5) * (unit / scale));
      if (own < 0) continue;
      const cx = x + Math.floor(px / scale);
      const cy = y + Math.floor(py / scale);
      // Every pixel of a cell shares its middle's place in the dissolve, so dots stay whole. On the outline the middle
      // can fall outside the shape; there a pixel keeps its own.
      const middle = at((cx - x + 0.5) * unit, (cy - y + 0.5) * unit);
      const t = middle < 0 ? own : middle;
      const u = Math.max(0, (t - from) / (1 - from));
      if (1 - u * 0.94 <= threshold(cx, cy)) continue;
      const step = u * (stops.length - 1);
      const low = Math.min(stops.length - 2, Math.floor(step));
      raster.pixel(x * scale + px, y * scale + py, stops[threshold(cy + 3, cx + 5) < step - low ? low + 1 : low]);
    }
  return dots.map(([dx, dy, r]) => `<circle cx="${+(x + dx / unit).toFixed(2)}" cy="${+(y + dy / unit).toFixed(2)}" r="${+(r / unit).toFixed(2)}" fill="${ink}"/>`).join("");
}
