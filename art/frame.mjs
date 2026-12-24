// The banner every README opens with, laid out like cram's: a dot field, the mark beside the name, one line of what it
// is, and a picture made of the project's own numbers. A Frame collects dither, lines and words and returns one SVG
// with its fonts inside, drawn at the size GitHub shows it.
import { readFileSync } from "node:fs";
import { hex, oklch, ramp, Raster, threshold } from "./dither.mjs";
import { drawMark } from "./marks.mjs";

const file = (path) => readFileSync(new URL(path, import.meta.url));

/** cram's palettes (web/src/lib/dx/palettes.ts): the hue and chroma the greys lean, and the sweep the dither runs through. */
export const PALETTES = {
  dusk: { h: 255, c: 0.014, sweep: [[0.72, 0.15, 32], [0.83, 0.11, 68], [0.78, 0.09, 228]] },
  ember: { h: 55, c: 0.012, sweep: [[0.6, 0.17, 30], [0.77, 0.15, 62], [0.92, 0.09, 98]] },
  tide: { h: 225, c: 0.014, sweep: [[0.64, 0.11, 215], [0.8, 0.1, 178], [0.93, 0.05, 120]] },
  moss: { h: 150, c: 0.012, sweep: [[0.6, 0.11, 155], [0.78, 0.12, 130], [0.92, 0.08, 105]] },
  plum: { h: 310, c: 0.016, sweep: [[0.58, 0.15, 345], [0.72, 0.13, 315], [0.86, 0.07, 285]] },
  cherry: { h: 20, c: 0.016, sweep: [[0.52, 0.19, 18], [0.65, 0.21, 20], [0.9, 0.05, 10]] },
};

// OFL faces, subset to what the banners use (art/fonts).
const FACES = {
  name: { file: "geist-700", family: "Geist", weight: 700 },
  tag: { file: "hanken-500", family: "Hanken Grotesk", weight: 500 },
  strong: { file: "hanken-600", family: "Hanken Grotesk", weight: 600 },
  mono: { file: "geist-mono-400", family: "Geist Mono", weight: 400 },
};
const ADVANCES = JSON.parse(file("fonts/advances.json"));

export const MIN_TEXT = 12;

export const measure = (text, face, size) => {
  const widths = ADVANCES[FACES[face].file];
  return [...text].reduce((sum, ch) => {
    if (widths[ch] === undefined) throw new Error(`"${ch}" is not in ${FACES[face].file}`);
    return sum + widths[ch] * size;
  }, 0);
};

const escape = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const n = (v) => +v.toFixed(2);

const luminance = (rgb) => rgb.map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
const contrast = (a, b) => {
  const [lo, hi] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (hi + 0.05) / (lo + 0.05);
};

export class Frame {
  /** `bare` leaves out the ground and its dots, for a small rounded piece such as a button. */
  constructor({ w, h, palette, title, desc, bare = false }) {
    const p = PALETTES[palette];
    this.w = w;
    this.h = h;
    this.bare = bare;
    this.title = title;
    this.desc = desc;
    this.grey = (L, k = 1) => oklch(L, p.c * k, p.h);
    this.ground = this.grey(0.13, 0.9);
    this.card = this.grey(0.17, 1.1);
    this.ink = this.grey(0.95, 0.6);
    this.quiet = this.grey(0.72, 1);
    this.stops = p.sweep.map((s) => oklch(...s));
    this.sweep = ramp(this.stops);
    this.accent = this.stops[palette === "dusk" ? 0 : 1];
    this.dots = new Raster(w, h);
    this.back = [];
    this.front = [];
    this.boxes = [];
    this.faces = new Set();
  }

  /** The faint dot field behind everything, denser toward the bottom right, and clear of the words. */
  #dotField() {
    const field = new Raster(this.w, this.h);
    const colour = this.grey(0.32, 1.6);
    const covered = (x, y) => this.boxes.some((b) => x > b.x - 5 && x < b.x + b.w + 3 && y > b.y - 4 && y < b.y + b.h + 3);
    for (let y = 0; y < this.h; y += 3)
      for (let x = 0; x < this.w; x += 3)
        if (0.05 + 0.1 * (x / this.w) * (y / this.h) > threshold(x / 3, y / 3) && !covered(x, y))
          for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) field.cell(x + dx, y + dy, colour);
    return field;
  }

  text(x, y, text, { face = "mono", size = 12, fill = this.quiet, anchor = "start", on = this.ground } = {}) {
    const w = measure(text, face, size);
    const left = x - w * { start: 0, middle: 0.5, end: 1 }[anchor];
    this.faces.add(face);
    this.boxes.push({ text, size, x: left, y: y - size * 0.74, w, h: size * 0.96, contrast: contrast(fill, on) });
    const { family, weight } = FACES[face];
    this.front.push(`<text x="${n(x)}" y="${n(y)}" font-family="${family}" font-weight="${weight}" font-size="${size}" fill="${hex(fill)}"${anchor === "start" ? "" : ` text-anchor="${anchor}"`}>${escape(text)}</text>`);
    return this;
  }

  /** A vector line in front of the dither (or behind the cards). */
  line(d, { stroke = this.ink, width = 1, opacity = 1, dash, behind = false } = {}) {
    (behind ? this.back : this.front).push(`<path d="${d}" fill="none" stroke="${hex(stroke)}" stroke-width="${width}" stroke-opacity="${opacity}" stroke-linejoin="round"${dash ? ` stroke-dasharray="${dash}"` : ""}/>`);
    return this;
  }

  dot(x, y, r, fill = this.ink) {
    this.front.push(`<circle cx="${n(x)}" cy="${n(y)}" r="${r}" fill="${hex(fill)}"/>`);
    return this;
  }

  /** The mark, the name (one or two lines), what it is, and a quiet line of what's in it. */
  lockup({ mark, name, tag, sub, phone, top = phone ? 20 : 44, nameSize = phone ? 34 : 60 }) {
    const [x, size, gap] = phone ? [20, 44, 14] : [48, 80, 24];
    const lines = [name].flat();
    const cap = 0.71 * nameSize;
    const pitch = nameSize * 1.06;
    const first = top + size / 2 - (cap + pitch * (lines.length - 1)) / 2 + cap;
    this.front.push(drawMark(this.dots, mark, x, top, size, this.stops, hex(this.ink)));
    lines.forEach((line, i) => this.text(x + size + gap, first + i * pitch, line, { face: "name", size: nameSize, fill: this.ink }));
    const tagSize = phone ? 16 : 20;
    const tags = [tag].flat();
    const tagY = top + size + (phone ? 32 : 46);
    tags.forEach((line, i) => this.text(x + (phone ? 0 : 1), tagY + i * tagSize * 1.35, line, { face: "tag", size: tagSize, fill: this.grey(0.92, 0.6) }));
    if (sub && !phone) this.text(x + 1, tagY + (tags.length - 1) * tagSize * 1.35 + 27, sub);
    return this;
  }

  /** A card on the map: a quiet state, a name, and dither rising from its floor (`level` 0 to 1). */
  node({ x, y, w = 112, h = 42, state, name, level = 0, from = 0, to = 1, ready = false, locked = false }) {
    this.back.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${hex(this.card)}"/>`);
    if (level) {
      const colour = (u) => this.sweep(from + (to - from) * u);
      this.dots.dither(x + 1, y + h - 9, w - 2, 8, (u, v) => (v < 0.05 ? 0 : -0.05 + v * (0.5 + level)), colour);
    }
    const [stroke, width, opacity] = ready ? [this.accent, 1.25, 1] : [this.ink, 1, locked ? 0.14 : 0.26];
    const o = width / 2;
    this.front.push(`<rect x="${x + o}" y="${y + o}" width="${w - width}" height="${h - width}" rx="${3 - o / 2}" fill="none" stroke="${hex(stroke)}" stroke-width="${width}" stroke-opacity="${opacity}"/>`);
    const dim = this.grey(0.62, 1);
    this.text(x + 9, y + 15, state, { fill: locked ? dim : this.grey(0.84, 1.2), on: this.card });
    this.text(x + 9, y + 31, name, { face: "strong", size: 13, fill: locked ? dim : this.ink, on: this.card });
    return { x, y, w, h, locked };
  }

  /** What leads to what: a curve from the foot of one card to the head of another. */
  edge(a, b, { faint = b.locked, dash } = {}) {
    const [x1, y1, x2, y2] = [a.x + a.w / 2, a.y + a.h, b.x + b.w / 2, b.y - 2];
    const my = (y1 + y2) / 2;
    const opacity = faint ? 0.2 : 0.42;
    this.line(`M${x1} ${y1}C${x1} ${my} ${x2} ${my} ${x2} ${y2}`, { opacity, dash, behind: true });
    this.back.push(`<path d="M${x2} ${y2 + 2}l-2.6 -5h5.2z" fill="${hex(this.ink)}" fill-opacity="${opacity}"/>`);
    return this;
  }

  /** Dither hanging from a line: solid at `top(x)`, thinning to the floor, coloured across the width. */
  area(x0, x1, floor, top, { from = 0, to = 1, thin = 0.9 } = {}) {
    for (let x = x0; x < x1; x++) {
      const start = top(x + 0.5);
      const colour = this.sweep(from + ((to - from) * (x - x0)) / (x1 - x0));
      for (let y = Math.max(0, Math.round(start)); y < floor; y++) if (0.96 - ((y - start) / (floor - start)) * thin > threshold(x, y)) this.dots.cell(x, y, colour);
    }
    return this;
  }

  #rounded(picture) {
    const box = (inset, attributes) => `<rect x="${inset}" y="${inset}" width="${this.w - 2 * inset}" height="${this.h - 2 * inset}" rx="${6 - inset}" ${attributes}/>`;
    return `<clipPath id="r">${box(0, 'fill="#fff"')}</clipPath><g clip-path="url(#r)">${box(0, `fill="${hex(this.card)}"`)}${picture(this.dots)}</g>${box(0.5, `fill="none" stroke="${hex(this.ink)}" stroke-opacity="0.3"`)}`;
  }

  svg() {
    const fonts = [...this.faces].map((face) => {
      const { file: name, family, weight } = FACES[face];
      return `@font-face{font-family:'${family}';font-weight:${weight};src:url(data:font/woff;base64,${file(`fonts/${name}.woff`).toString("base64")}) format('woff')}`;
    });
    const picture = (raster) => `<image width="${this.w}" height="${this.h}" href="${raster.href()}"/>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${this.w}" height="${this.h}" viewBox="0 0 ${this.w} ${this.h}" role="img" aria-labelledby="t d"><title id="t">${escape(this.title)}</title><desc id="d">${escape(this.desc)}</desc><style>${fonts.join("")}</style>${this.bare ? this.#rounded(picture) : `<rect width="${this.w}" height="${this.h}" fill="${hex(this.ground)}"/>${picture(this.#dotField())}${this.back.join("")}${picture(this.dots)}`}${this.front.join("")}</svg>\n`;
  }
}
