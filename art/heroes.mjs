// One banner per repository. Every picture is made of the project's own numbers; where they come from is noted beside
// each. `node art/render.mjs` writes them into the repositories; the profile draws its own (scripts/build.mjs).
import { readFileSync } from "node:fs";
import { inflateSync } from "node:zlib";
import { hex, threshold } from "./dither.mjs";
import { Frame } from "./frame.mjs";

const data = (name) => JSON.parse(readFileSync(new URL(`data/${name}.json`, import.meta.url), "utf8"));

/** A picture from art/pictures/prepare.py: brightness and place on the sweep, both 0 to 1, per cell. */
export function picture(name) {
  const raw = inflateSync(readFileSync(new URL(`pictures/${name}.bin`, import.meta.url)));
  const [w, h] = [raw.readUInt16LE(0), raw.readUInt16LE(2)];
  return { w, h, light: (x, y) => raw[4 + y * w + x] / 255, place: (x, y) => raw[4 + w * h + y * w + x] / 255 };
}

function banner({ phone, h = phone ? 236 : 364, title, desc, palette, ...lockup }) {
  return new Frame({ w: phone ? 324 : 838, h, palette, title, desc }).lockup({ phone, ...lockup });
}

/** The plot under the words: left, right, ceiling and floor. `lower` makes room for a caption over it on a phone. */
const plot = (phone, lower = 0) => (phone ? { x0: 20, x1: 304, y0: 146 + lower, y1: 204 + lower } : { x0: 48, x1: 790, y0: 248, y1: 330 });

// ── rika! ──
// The Brain view (docs/screenshots/readme/brain.jpg), its own light dithered.
const brain = (sub) => ({ phone }) => {
  const f = banner({ phone, h: phone ? 372 : 364, palette: "dusk", mark: "rika", name: "rika!", top: phone ? 20 : 92, tag: ["A home for your", "beautifully tangled mind."], sub, title: "rika!", desc: "rika!, a home for your beautifully tangled mind. Beside the name, the Brain view: a brain made of thousands of glowing threads, one point for everything you have written, studied and planned." });
  const p = picture("brain");
  const [x0, y0, step] = phone ? [26, 130, p.w / 272] : [420, 10, 1];
  for (let y = 0; y < Math.floor(p.h / step); y++)
    for (let x = 0; x < Math.floor(p.w / step); x++) {
      const [sx, sy] = [Math.floor(x * step), Math.floor(y * step)];
      if (p.light(sx, sy) * 1.15 > threshold(x0 + x, y0 + y)) f.dots.cell(x0 + x, y0 + y, f.sweep(p.place(sx, sy)));
    }
  return f;
};

// ── MisaOS ──
// The bars are the 64 digits of the sha256 that pins Debian bookworm in examples/debian-bookworm.lock.json.
const DEBIAN = "a4672c0cb26fbdde88e38fa2dfb6c681942306680e41e4378b28770b6e79ee91";
function misaos({ phone }) {
  const f = banner({ phone, palette: "cherry", mark: "misaos", name: "MisaOS", tag: "Debian's apps, sealed inside NixOS.", sub: "sealed roots · signed locks · verified boot", title: "MisaOS", desc: `MisaOS: Debian's apps, sealed inside NixOS. A map shows a NixOS host with a sealed Debian root and a sealed Void root; the Debian app sees one folder it was granted, not ~/.ssh and not the network. Along the bottom, 64 bars draw the sha256 fingerprint that pins Debian bookworm, ${DEBIAN}.` });
  const { x0, y1 } = plot(phone);
  const digits = phone ? DEBIAN.slice(0, 24) : DEBIAN;
  const [pitch, gap, tall] = phone ? [11, 5, 50] : [11, 5, 66];
  [...digits].forEach((digit, i) => {
    const x = x0 + i * pitch + Math.floor(i / 8) * gap;
    const height = 3 + Math.round((parseInt(digit, 16) / 15) * tall);
    f.dots.dither(x, y1 - 8 - height, 9, height, (u, v) => 1 - v * 0.62, () => f.sweep(i / (digits.length - 1)));
    if (!phone) f.text(x + 4.5, y1 + 8, digit, { anchor: "middle" });
  });
  f.text(x0, phone ? y1 + 12 : 240, phone ? "sha256:a4672c0cb26f… pins Debian" : "the fingerprint that pins Debian bookworm: change one byte of the image and nothing from it runs");
  if (phone) return f;
  const host = f.node({ x: 578, y: 26, state: "Host", name: "NixOS", level: 0.9 });
  const debian = f.node({ x: 506, y: 92, state: "Sealed", name: "Debian", level: 0.6, ready: true });
  const voidLinux = f.node({ x: 650, y: 92, state: "Sealed", name: "Void", level: 0.6, from: 0.5 });
  const notes = f.node({ x: 434, y: 158, state: "Granted", name: "~/notes" });
  const ssh = f.node({ x: 556, y: 158, state: "Not visible", name: "~/.ssh", locked: true });
  const net = f.node({ x: 678, y: 158, state: "Not visible", name: "network", locked: true });
  return f.edge(host, debian).edge(host, voidLinux).edge(debian, notes).edge(debian, ssh).edge(debian, net);
}

// ── nixos-config ──
// Everything home/skwd-theme recolours when the wallpaper changes.
const THEMED = ["bar", "windows", "terminals", "launcher", "alerts", "monitor", "files", "agent"];
function nixosConfig({ phone }) {
  const f = banner({ phone, h: phone ? 254 : 364, palette: "tide", mark: "nixos-config", name: "nixos-config", nameSize: phone ? 30 : 44, tag: "My whole laptop, in one flake.", sub: "NixOS · Niri · Quickshell · home-manager", title: "nixos-config", desc: `nixos-config: my whole laptop, in one flake. A map shows flake.nix leading to two hosts, each switching only on the drive whose UUID matches it. Along the bottom, one band of colour runs through everything the wallpaper recolours: ${THEMED.join(", ")}.` });
  const { x0, x1, y0, y1 } = plot(phone, 18);
  const apps = phone ? THEMED.slice(0, 4) : THEMED;
  const w = (x1 - x0 + 6) / apps.length;
  apps.forEach((app, i) => {
    const [a, b] = [Math.round(x0 + i * w), Math.round(x0 + (i + 1) * w) - 6];
    const wave = (x) => 0.5 + 0.3 * Math.sin(x / 46) + 0.2 * Math.sin(x / 19 + 1.7);
    f.dots.dither(a, y0, b - a, y1 - y0 - 12, (u, v, x) => 1.05 - Math.abs(v - 0.75 + 0.5 * wave(x)) * 1.7, (u) => f.sweep((a + u * (b - a) - x0) / (x1 - x0)));
    f.text((a + b) / 2, y1 + 6, app, { anchor: "middle" });
  });
  f.text(x0, y0 - 10, phone ? "one wallpaper colours them all" : "change the wallpaper and its colours run through all of it");
  if (phone) return f;
  const flake = f.node({ x: 578, y: 26, state: "Flake", name: "flake.nix", level: 0.9 });
  const main = f.node({ x: 494, y: 92, w: 124, state: "Host", name: "xelo-nixos-main", level: 0.6, ready: true });
  const spare = f.node({ x: 650, y: 92, w: 124, state: "Host", name: "xelo-nixos", level: 0.6, from: 0.5 });
  const inner = f.node({ x: 494, y: 158, w: 124, state: "UUID matches", name: "internal drive" });
  const outer = f.node({ x: 650, y: 158, w: 124, state: "UUID matches", name: "external drive" });
  return f.edge(flake, main).edge(flake, spare).edge(main, inner).edge(spare, outer);
}

// ── tamu-etam ──
// The forecast's own first-choice rates for spring 2027, College Station majors with enough history (art/data/etam.json).
function etam({ phone }) {
  const rows = data("etam");
  const f = banner({ phone, h: phone ? 254 : 364, palette: "plum", mark: "tamu-etam", name: "etam%", tag: "Rank your majors. See your odds.", sub: "Texas A&M Entry to a Major · unofficial", title: "ETAM Placement Predictor", desc: `ETAM Placement Predictor: rank your majors, see your odds. Bars show the forecast share of first choices placed for spring 2027 without automatic entry, from ${rows[0][0]} at ${Math.round(rows[0][1] * 100)}% down to ${rows.at(-1)[0]} at ${Math.round(rows.at(-1)[1] * 100)}%.` });
  const { x0, x1, y1 } = plot(phone, 18);
  const shown = phone ? [0, 2, 6, 12, 14, 15, 16, 17].map((i) => rows[i]) : rows;
  const w = (x1 - x0 + 8) / shown.length;
  const tall = phone ? 40 : 64;
  shown.forEach(([code, rate], i) => {
    const a = Math.round(x0 + i * w);
    const width = Math.round(w) - 8;
    const height = Math.round(rate * tall);
    f.dots.dither(a, y1 - 10 - height, width, height, (u, v) => 1 - v * 0.75, () => f.sweep(i / (shown.length - 1)));
    f.text(a + width / 2, y1 + 6, code, { anchor: "middle" });
  });
  for (const i of [0, shown.length - 1]) f.text(x0 + Math.round(i * w) + (Math.round(w) - 8) / 2, y1 - 16 - Math.round(shown[i][1] * tall), `${Math.round(shown[i][1] * 100)}%`, { anchor: "middle", fill: f.ink });
  if (phone) return f.text(x0, 148, "first choices that get in, forecast");
  f.text(x0, 234, "how many first choices get in without automatic entry, forecast for spring 2027");
  // The app's own example: a 3.40 GPA ranking these three (docs/screenshots/results.webp there).
  const first = f.node({ x: 506, y: 26, w: 132, state: "1st choice 38%", name: "Mechanical", level: 0.38, to: 0.4 });
  const second = f.node({ x: 582, y: 92, w: 132, state: "2nd choice <1%", name: "Aerospace", locked: true });
  const third = f.node({ x: 658, y: 158, w: 132, state: "3rd choice 62%", name: "Industrial", level: 0.7, from: 0.4, ready: true });
  return f.edge(first, second, { faint: false }).edge(second, third);
}

// ── research-evaluator ──
// How a round works in SKILL.md: a wide pool of ideas, a prior-art check on each, one candidate, a reviewer who didn't write it.
function researchEvaluator({ phone }) {
  const f = banner({ phone, palette: "moss", mark: "research-evaluator", name: phone ? ["research-", "evaluator"] : ["research-", "evaluator"], nameSize: phone ? 25 : 42, tag: phone ? ["Whoever had the idea", "doesn't get to grade it."] : "Whoever had the idea doesn't get to grade it.", sub: "your rubric · a fresh reviewer · saved memory", title: "research-evaluator", desc: "research-evaluator: whoever had the idea doesn't get to grade it. A map runs from an idea pool through a prior-art check to one candidate, then to a fresh reviewer, an auditor who checks the review, and a retrospective that improves the next round. Along the bottom, a dense field of dots, the ideas, thins out until a single one is left to be reviewed." });
  const { x0, x1, y0, y1 } = plot(phone);
  const end = phone ? x1 - 60 : x1 - 170;
  const floor = y1 - 12;
  for (let y = y0; y < floor; y += 5)
    for (let x = x0; x < end; x += 5) {
      const u = (x - x0) / (end - x0);
      if (0.98 * (1 - u) ** 1.5 + 0.012 > threshold(x / 5 | 0, y / 5 | 0)) for (let dy = 0; dy < 4; dy++) for (let dx = 0; dx < 4; dx++) f.dots.cell(x + dx, y + dy, f.sweep(u * 0.8));
    }
  const my = (y0 + floor) / 2;
  f.dot(end + 8, my, phone ? 6 : 8, f.stops[2]);
  f.line(`M${end + (phone ? 20 : 26)} ${my}H${x1 - (phone ? 16 : 26)}`, { opacity: 0.5, dash: "3 4" });
  const [cx, k] = [x1 - (phone ? 6 : 9), phone ? 0.8 : 1.2];
  f.line(`M${cx - 7 * k} ${my}l${5 * k} ${5 * k}l${9 * k} ${-11 * k}`, { width: phone ? 2 : 2.5 });
  if (phone) return f.text(x0, y1 + 8, "hundreds of ideas").text(x1, y1 + 8, "one reviewed", { anchor: "end" });
  f.text(x0, y1 + 6, "hundreds of ideas").text(330, y1 + 6, "drop what already exists", { anchor: "middle" }).text(end + 8, y1 + 6, "one candidate", { anchor: "middle" }).text(x1, y1 + 6, "review", { anchor: "end" });
  const w = 128;
  const [pool, prior, candidate] = [["Builder", "idea pool", 0.9], ["Triage", "prior-art check", 0.5], ["Builder", "one candidate", 0.2]].map(([state, name, level], i) => f.node({ x: 486, y: 26 + i * 66, w, state, name, level, to: 0.6 }));
  const [review, audit, retro] = [["Evaluator", "fresh review"], ["Auditor", "checks the review"], ["Retrospective", "the next round"]].map(([state, name], i) => f.node({ x: 662, y: 26 + i * 66, w, state, name, ready: i === 0 }));
  f.edge(pool, prior).edge(prior, candidate).edge(review, audit).edge(audit, retro);
  f.line(`M${486 + w} 179C${638} 179 ${638} 47 ${658} 47`, { opacity: 0.42, behind: true });
  f.back.push(`<path d="M662 47l-5 -2.6v5.2z" fill="${hex(f.ink)}" fill-opacity="0.42"/>`);
  return f;
}

// ── rika-learn ──
// Topics per roadmap at each depth, from src/core/learn/depth.ts.
const DEPTHS = [["Normal", "a couple of hours", 15], ["High", "a few hours", 30], ["Super", "a couple of weeks", 80], ["Ultra", "a semester", 200], ["Ultraviolet", "years", 1000]];
function rikaLearn({ phone }) {
  const f = banner({ phone, palette: "dusk", mark: "rika-learn", name: "rika-learn", nameSize: phone ? 32 : 52, tag: phone ? ["Name anything.", "Get a map of where to start."] : "Name anything. Get a map of where to start.", sub: "roadmaps · five depths · only real links", title: "rika-learn", desc: `rika-learn: name anything, get a map of where to start. A small constellation shows a roadmap's stages as stars along a route. Along the bottom, five steps show how deep a roadmap can go: ${DEPTHS.map(([n, t, k]) => `${n}, ${t}, up to ${k.toLocaleString("en-US")} topics`).join("; ")}.` });
  const { x0, x1, y1 } = plot(phone);
  const w = (x1 - x0 + 6) / DEPTHS.length;
  DEPTHS.forEach(([name, span, topics], i) => {
    const [a, b] = [Math.round(x0 + i * w), Math.round(x0 + (i + 1) * w) - 6];
    const height = Math.round((Math.log10(topics) / 3) * (phone ? 50 : 66));
    f.dots.dither(a, y1 - 10 - height, b - a, height, (u, v) => 1 - v * 0.75, (u) => f.sweep((a + u * (b - a) - x0) / (x1 - x0)));
    if (!phone) f.text(a, y1 + 6, name, { fill: f.grey(0.86, 0.8) }).text(a, y1 - 17 - height, `${span}`);
  });
  if (phone) return f.text(x0, y1 + 8, "a couple of hours").text(x1, y1 + 8, "years", { anchor: "end" });
  const route = [[500, 150, 20], [566, 78, 26], [668, 58, 22], [752, 128, 16]];
  const at = (t) => { const [a, b, c, d] = route; const m = 1 - t; return [0, 1].map((k) => m ** 3 * a[k] + 3 * m * m * t * (b[k] - 20) + 3 * m * t * t * (c[k] + 30 * (1 - k) - 34 * k) + t ** 3 * d[k]); };
  const stars = [0, 0.34, 0.68, 1].map((t) => at(t));
  f.line(`M${Array.from({ length: 60 }, (_, i) => at(i / 59).map((v) => v.toFixed(1)).join(" ")).join("L")}`, { opacity: 0.45 });
  stars.forEach(([x, y], i) => {
    const r = [34, 30, 26, 20][i];
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      const d = Math.hypot(dx, dy) / r;
      if (d < 1 && (1 - d) ** 1.6 * 0.95 > threshold(Math.round(x + dx), Math.round(y + dy))) f.dots.cell(Math.round(x + dx), Math.round(y + dy), f.sweep(i / 3));
    }
    f.dot(x, y, i === 0 ? 5 : 3.5);
    f.text(x + [-8, 10, 14, 12][i], y + [-44, 36, -26, 36][i], ["start here", "stage 2", "stage 3", "stage 4"][i], { anchor: ["middle", "start", "start", "middle"][i], fill: i ? f.quiet : f.ink });
  });
  return f;
}

// ── contemporary ──
// Break-even equity is call / (pot + call) (src/engine/coach.ts). A flush draw's 35% is 1 - (38/47)(37/46).
const FLUSH = 1 - (38 / 47) * (37 / 46);
const SUITS = { spade: "M0 -7C-1 -4 -6 -1 -6 2.6C-6 5 -4 6 -2.6 6C-1.4 6 -.8 5.4 -.4 4.7C-.6 6.2 -1.4 7.2 -2.4 7.8H2.4C1.4 7.2 .6 6.2 .4 4.7C.8 5.4 1.4 6 2.6 6C4 6 6 5 6 2.6C6 -1 1 -4 0 -7Z", diamond: "M0 -7L5.4 .4L0 7.8L-5.4 .4Z" };
function poker({ phone }) {
  const f = banner({ phone, h: phone ? 254 : 364, palette: "tide", mark: "contemprorary", name: "contemporary", nameSize: phone ? 30 : 44, tag: phone ? ["Play the hand.", "Then see the math behind it."] : "Play the hand. Then see the math.", title: "contemporary", desc: "contemporary, a poker room for learning probability: play the hand, then see the math. On the right, an ace and king of spades with two more spades on the flop, a flush draw. Along the bottom, a curve gives the price of a call: how often you have to win, rising with the size of the bet, from 25% for half the pot to 33% for the pot and 40% for twice the pot. A dashed line marks the draw, which gets there by the river 35% of the time, so it can pay up to about 1.16 times the pot." });
  const { x0, x1, y1 } = plot(phone, 18);
  const floor = y1 - 10;
  const tall = phone ? 52 : 72;
  const price = (b) => b / (1 + 2 * b);
  const bet = (x) => ((x - x0) / (x1 - x0)) * 2.1;
  const xOf = (b) => x0 + (b / 2.1) * (x1 - x0);
  const yOf = (p) => floor - (p / 0.42) * tall;
  f.area(x0, x1, floor, (x) => yOf(price(bet(x))));
  f.line(`M${Array.from({ length: 160 }, (_, i) => { const x = x0 + (i / 159) * (x1 - x0); return `${x.toFixed(1)} ${yOf(price(bet(x))).toFixed(1)}`; }).join("L")}`, { width: 1.25, opacity: 0.9 });
  f.line(`M${x0} ${yOf(FLUSH).toFixed(1)}H${x1}`, { stroke: f.ground, width: 3 }).line(`M${x0} ${yOf(FLUSH).toFixed(1)}H${x1}`, { dash: "4 4", opacity: 0.8 });
  const even = FLUSH / (1 - 2 * FLUSH);
  f.dot(xOf(even), yOf(FLUSH), phone ? 3.5 : 4.5);
  f.text(x0, yOf(FLUSH) - 6, phone ? "your draw: 35%" : "your draw gets there by the river 35% of the time", { fill: f.ink });
  if (phone) return f.text(x0, y1 + 8, "small bet").text(x1, y1 + 8, "twice the pot", { anchor: "end" });
  f.text(x0, 226, "the price of a call: how often you have to win, by the size of the bet");
  for (const [b, label] of [[0.5, "half the pot, 25%"], [1, "the pot, 33%"], [2, "twice the pot, 40%"]]) f.text(b === 2 ? x1 : xOf(b), y1 + 6, label, { anchor: b === 2 ? "end" : "middle" });
  const card = (x, y, rank, suit, w = 46, h = 62) => {
    const inkOn = suit === "diamond" ? f.stops[1] : f.ink;
    f.back.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${hex(f.card)}"/>`);
    f.front.push(`<rect x="${x + 0.5}" y="${y + 0.5}" width="${w - 1}" height="${h - 1}" rx="3.5" fill="none" stroke="${hex(f.ink)}" stroke-opacity="${rank ? 0.34 : 0.16}"${rank ? "" : ' stroke-dasharray="3 3"'}/>`);
    if (!rank) return;
    f.dots.dither(x + 1, y + h - 13, w - 2, 12, (u, v) => -0.1 + v * 0.85, () => (suit === "diamond" ? f.stops[1] : f.stops[0]));
    f.text(x + 8, y + 21, rank, { face: "strong", size: 18, fill: inkOn, on: f.card });
    f.front.push(`<path transform="translate(${x + w - 14} ${y + h - 24}) scale(1.15)" d="${SUITS[suit]}" fill="${hex(inkOn)}"/>`);
  };
  card(516, 36, "A", "spade");
  card(568, 36, "K", "spade");
  [["Q", "spade"], ["7", "spade"], ["2", "diamond"], [], []].forEach(([rank, suit], i) => card(516 + i * 52, 134, rank, suit));
  f.text(516, 28, "your hand").text(516, 126, "the flop");
  return f;
}

// ── ginseng-tui ──
// The app's own default run of its drought example: 2,048 paths, seed 42, $600 to start, a $500 bill on day 17. The
// picture is art/pictures/paths.py's, and these are the dollars at its top and bottom edges.
const MONEY = [9900, -2600];
function ginseng({ phone }) {
  const f = banner({ phone, palette: "moss", mark: "ginseng-tui", name: "ginseng", tag: phone ? ["Thousands of futures", "for one bank balance."] : "Thousands of futures for one bank balance.", sub: "a terminal · no account · no server", title: "Ginseng TUI", desc: "Ginseng TUI: thousands of futures for one bank balance. A fan of 2,048 simulated months starts at $600 today, takes a $500 bill on day 17 and spreads out by day 30; a dashed line marks zero. 59% of them go below zero at some point, and it takes $3,900 to start with to keep a $1,000 cushion in 95% of them." });
  const p = picture(phone ? "ginseng-paths-phone" : "ginseng-paths");
  const { x0, y1 } = plot(phone);
  const top = y1 - 4 - p.h;
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) if (p.light(x, y) > threshold(x0 + x, top + y)) f.dots.cell(x0 + x, top + y, f.sweep(p.place(x, y)));
  const zero = top + (MONEY[0] / (MONEY[0] - MONEY[1])) * (p.h - 1);
  f.line(`M${x0} ${zero.toFixed(1)}H${x0 + p.w}`, { stroke: f.ground, width: 3 }).line(`M${x0} ${zero.toFixed(1)}H${x0 + p.w}`, { dash: "4 4", opacity: 0.85 });
  f.text(x0, zero + 14, "$0", { fill: f.ink });
  if (phone) return f.text(x0, y1 + 12, "today").text(x0 + p.w, y1 + 12, "day 30", { anchor: "end" });
  f.text(x0, 234, "cash over the next 30 days: $600 today, a $500 bill on day 17");
  f.text(x0, y1 + 10, "today").text(x0 + p.w, y1 + 10, "day 30", { anchor: "end" });
  const paths = f.node({ x: 578, y: 44, state: "Simulated", name: "2,048 months", level: 0.9 });
  const below = f.node({ x: 494, y: 116, w: 128, state: "Go below zero", name: "59%", level: 0.6, ready: true });
  const start = f.node({ x: 646, y: 116, w: 128, state: "95% keep $1,000", name: "start with $3,900", level: 0.4, from: 0.5 });
  return f.edge(paths, below).edge(paths, start);
}

// ── ichor ──
// The four oscillator engines, each wave worked out from the maths behind it.
const pluck = (() => {
  // Karplus-Strong: a burst of noise in a delay line that loses a little on every pass.
  const line = Array.from({ length: 23 }, (_, i) => Math.sin(i * 12.9898 + 4) * 43758.5453 % 1);
  const out = Array.from({ length: 330 }, () => { const v = line.shift(); line.push(0.985 * 0.5 * (v + line[0])); return v; });
  const loudest = Math.max(...out.map(Math.abs));
  return out.map((v) => v / loudest);
})();
const ENGINES = [
  ["basic", (u) => 2 * ((u * 7) % 1) - 1],
  ["FM", (u) => Math.sin(2 * Math.PI * 7 * u + 3.2 * Math.sin(2 * Math.PI * 3.5 * u))],
  ["AM", (u) => Math.sin(2 * Math.PI * 14 * u) * (0.55 + 0.45 * Math.sin(2 * Math.PI * 2 * u - 1.2))],
  ["pluck", (u) => pluck[Math.floor(u * 329)]],
];
function ichor({ phone }) {
  const f = banner({ phone, palette: "ember", mark: "ichor", name: "ichor", tag: phone ? "A synth in a browser tab." : "A synthesizer that lives in a browser tab.", sub: "two oscillators · MIDI · Strudel · shared sessions", title: "ichor", desc: "ichor: a synthesizer that lives in a browser tab. A map shows an LFO moving another LFO, which moves the filter cutoff and the pulse width, beside an envelope that moves the reverb. Along the bottom, the waves of its four oscillator engines, each worked out from its own maths: basic, FM, AM and pluck." });
  const { x0, x1, y0, y1 } = plot(phone);
  const w = (x1 - x0 + 10) / ENGINES.length;
  const [mid, amp] = [(y0 + y1 - 10) / 2, (y1 - 10 - y0) / 2 - 1];
  const part = phone ? 0.45 : 1; // a phone shows the start of each wave, so there is room for the dither inside it
  ENGINES.forEach(([name, wave], i) => {
    const [a, b] = [Math.round(x0 + i * w), Math.round(x0 + (i + 1) * w) - 10];
    const y = (x) => mid - Math.max(-1, Math.min(1, wave(((x - a) / (b - a)) * part))) * amp;
    for (let x = a; x < b; x++) {
      const [lo, hi] = [mid, y(x + 0.5)].sort((p, q) => p - q);
      const colour = f.sweep((x - x0) / (x1 - x0));
      for (let c = Math.round(lo); c < hi; c++) if (0.25 + 0.75 * (Math.abs(c - mid) / amp) > threshold(x, c)) f.dots.cell(x, c, colour);
    }
    f.line(`M${Array.from({ length: (b - a) * 2 + 1 }, (_, k) => `${a + k / 2} ${y(a + k / 2 === b ? b - 0.01 : a + k / 2).toFixed(1)}`).join("L")}`, { opacity: 0.85 });
    f.text(a, y1 + 8, name);
  });
  if (phone) return f;
  const slow = f.node({ x: 506, y: 26, state: "Source", name: "LFO 2", level: 0.9, to: 0.5 });
  const lfo = f.node({ x: 506, y: 92, state: "Source", name: "LFO 1", level: 0.9, to: 0.5 });
  const env = f.node({ x: 684, y: 92, w: 106, state: "Source", name: "envelope 1", level: 0.9, from: 0.5 });
  const cutoff = f.node({ x: 446, y: 158, w: 106, state: "Knob", name: "filter cutoff", ready: true });
  const width = f.node({ x: 565, y: 158, w: 106, state: "Knob", name: "pulse width" });
  const reverb = f.node({ x: 684, y: 158, w: 106, state: "Knob", name: "reverb mix" });
  return f.edge(slow, lfo).edge(lfo, cutoff).edge(lfo, width).edge(env, reverb);
}

// ── Orion Mesh ──
// The schedule orion_bench/scripts/run_batch.sh runs: nine bitrates, five repeats, 120 s each with 30 s between.
const BITRATES = [0, 1, 2, 4, 6, 8, 10, 12, 15];

/** One bar per run, `repeats` side by side for each bitrate, which is written under them. */
export function orionRuns(f, { x0, floor, tall, repeats = 5, run, gap, between, every = 1 }) {
  const step = repeats * (run + gap) + between;
  BITRATES.forEach((mbps, i) => {
    for (let r = 0; r < repeats; r++) {
      const height = 2 + Math.round((mbps / 15) * tall);
      f.dots.dither(x0 + i * step + r * (run + gap), floor - height, run, height, (u, v) => 1 - v * 0.7, () => f.sweep(i / (BITRATES.length - 1)));
    }
    if (i % every === 0) f.text(x0 + i * step + (repeats * (run + gap) - gap) / 2, floor + 16, `${mbps}`, { anchor: "middle" });
  });
}

/** The drone and the ground station, `width` apart, with the control messages and the video that share the air between them. */
export function orionLink(f, x0, y0, width) {
  const drone = f.node({ x: x0, y: y0, w: 92, state: "Pi 4", name: "drone", level: 0.9, to: 0.4 });
  const ground = f.node({ x: x0 + width - 92, y: y0, w: 92, state: "Pi 3", name: "ground", level: 0.9, from: 0.6 });
  const [a, b] = [drone.x + drone.w + 10, ground.x - 10];
  for (let x = a + 5; x < b; x += 10) f.dot(x, y0 + 8, 2);
  for (let x = a; x < b; x++) for (let y = y0 + 19; y < y0 + 39; y++) if (0.92 - 0.45 * ((x - a) / (b - a)) - Math.abs(y - y0 - 28.5) / 24 > threshold(x, y)) f.dots.cell(x, y, f.sweep((x - a) / (b - a)));
  f.text((a + b) / 2, y0 - 4, "control messages", { anchor: "middle" }).text((a + b) / 2, y0 + 58, "video", { anchor: "middle" });
}

function orion({ phone }) {
  const f = banner({ phone, h: phone ? 272 : 364, palette: "dusk", mark: "orion-mesh", name: "Orion Mesh", nameSize: phone ? 32 : 50, tag: phone ? ["When video fills the air,", "how late are the commands?"] : "How late is a command when video fills the air?", sub: "two Raspberry Pis · ROS 2 · BATMAN-adv · NixOS", title: "Orion Mesh", desc: "Orion Mesh: how late is a command when video fills the air? Two Raspberry Pis, a drone and a ground station, share one Wi-Fi channel: small control messages, 50 a second, travel beside a thick band of video. Along the bottom, the plan of the experiment, not its result: 45 runs, five each at 0, 1, 2, 4, 6, 8, 10, 12 and 15 Mbps of video, two minutes long." });
  const { x0, y1 } = plot(phone, 36);
  orionRuns(f, { x0, floor: y1 - 10, ...(phone ? { tall: 48, repeats: 2, run: 10, gap: 3, between: 6, every: 4 } : { tall: 66, run: 13, gap: 3, between: 3 }) });
  if (phone) return f.text(x0, 168, "the plan: 45 runs, by Mbps of video");
  f.text(x0, 238, "the plan, not the result: 45 two-minute runs, by Mbps of video");
  orionLink(f, 486, 84, 304);
  return f;
}

export const HEROES = {
  kitty: brain("notes · documents · planner · flashcards"),
  rika: brain("Linux installers · signed updates · module packs"),
  misaos,
  "nixos-config": nixosConfig,
  "tamu-etam": etam,
  "research-evaluator": researchEvaluator,
  "rika-learn": rikaLearn,
  contemprorary: poker,
  "ginseng-tui": ginseng,
  ichor,
  "Orion-Mesh": orion,
};
