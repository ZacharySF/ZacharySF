// The dither behind every picture here: an ordered 8×8 Bayer matrix on a grid of 1 px cells, the same family as
// cram's (nunera/cram, web/src/lib/dx/dither.ts). Pure Node, so the profile's daily job can redraw without a browser.
import { crc32, deflateSync } from "node:zlib";

const BAYER = (() => {
  let m = [[0]];
  for (let n = 1; n < 8; n *= 2) {
    const next = Array.from({ length: n * 2 }, () => new Array(n * 2).fill(0));
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const v = m[y][x] * 4;
        next[y][x] = v;
        next[y][x + n] = v + 2;
        next[y + n][x] = v + 3;
        next[y + n][x + n] = v + 1;
      }
    m = next;
  }
  return m.flat();
})();

/** The threshold at a cell, 0 < t < 1: a cell is lit where the density beats it. */
export const threshold = (x, y) => (BAYER[(y & 7) * 8 + (x & 7)] + 0.5) / 64;

const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));

/** An OKLCH colour as sRGB [r, g, b], 0 to 255. */
export function oklch(L, C, h) {
  const a = C * Math.cos((h * Math.PI) / 180);
  const b = C * Math.sin((h * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const linear = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
  return linear.map((v) => {
    const c = clamp(v);
    return Math.round(255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055));
  });
}

export const hex = (rgb) => `#${rgb.map((v) => v.toString(16).padStart(2, "0")).join("")}`;

/** A colour along evenly spaced `stops`, u from 0 to 1, in few enough steps to fit an indexed PNG. */
export function ramp(stops, steps = 48) {
  return (u) => {
    const at = (Math.round(clamp(u) * steps) / steps) * (stops.length - 1);
    const i = Math.min(stops.length - 2, Math.floor(at));
    return stops[i].map((v, c) => Math.round(v + (stops[i + 1][c] - v) * (at - i)));
  };
}

function chunk(type, body) {
  const out = Buffer.alloc(12 + body.length);
  out.writeUInt32BE(body.length, 0);
  out.write(type, 4, "latin1");
  body.copy(out, 8);
  out.writeUInt32BE(crc32(out.subarray(4, 8 + body.length)), 8 + body.length);
  return out;
}

/**
 * A see-through picture made of square cells. One cell is one CSS px and `scale` device px, so at 1×, 2× and 3× the
 * dots stay whole. Indexed colour: up to 255 of them, index 0 is clear.
 */
export class Raster {
  constructor(w, h, scale = 3) {
    Object.assign(this, { w, h, scale, pixels: new Uint8Array(w * scale * h * scale), palette: new Map() });
  }

  #index(rgb) {
    const key = (rgb[0] << 16) | (rgb[1] << 8) | rgb[2];
    let i = this.palette.get(key);
    if (i === undefined) {
      i = this.palette.size + 1;
      if (i > 255) throw new Error("a raster holds at most 255 colours");
      this.palette.set(key, i);
    }
    return i;
  }

  /** Light one device pixel. */
  pixel(px, py, rgb) {
    const W = this.w * this.scale;
    if (px >= 0 && py >= 0 && px < W && py < this.h * this.scale) this.pixels[py * W + px] = this.#index(rgb);
  }

  /** Light one cell. */
  cell(x, y, rgb) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const { scale, pixels } = this;
    const W = this.w * scale;
    const i = this.#index(rgb);
    for (let r = 0; r < scale; r++) pixels.fill(i, (y * scale + r) * W + x * scale, (y * scale + r) * W + (x + 1) * scale);
  }

  /** Fill a box: a cell is lit where `density(u, v, x, y)` beats its threshold, in `colour(u, v)`. */
  dither(x0, y0, w, h, density, colour) {
    for (let y = y0; y < y0 + h; y++)
      for (let x = x0; x < x0 + w; x++) {
        const u = (x - x0 + 0.5) / w;
        const v = (y - y0 + 0.5) / h;
        if (density(u, v, x, y) > threshold(x, y)) this.cell(x, y, colour(u, v));
      }
  }

  png() {
    const W = this.w * this.scale;
    const H = this.h * this.scale;
    const header = Buffer.alloc(13);
    header.writeUInt32BE(W, 0);
    header.writeUInt32BE(H, 4);
    header.set([8, 3, 0, 0, 0], 8); // 8-bit indexed, no interlace
    const rows = Buffer.alloc(H * (W + 1)); // every row starts with filter type 0
    for (let y = 0; y < H; y++) rows.set(this.pixels.subarray(y * W, (y + 1) * W), y * (W + 1) + 1);
    const plte = Buffer.from([0, 0, 0, ...[...this.palette.keys()].flatMap((k) => [k >> 16, (k >> 8) & 255, k & 255])]);
    return Buffer.concat([
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
      chunk("IHDR", header),
      chunk("PLTE", plte),
      chunk("tRNS", Buffer.from([0])),
      chunk("IDAT", deflateSync(rows, { level: 9 })),
      chunk("IEND", Buffer.alloc(0)),
    ]);
  }

  href() {
    return `data:image/png;base64,${this.png().toString("base64")}`;
  }
}
