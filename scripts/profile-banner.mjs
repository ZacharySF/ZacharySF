// The profile's banner: my projects as the blocks of a graphics chip, each glowing by how much I've contributed to it,
// over my contributions per day. The chip is a photo of NVIDIA's GF110 (GeForce GTX 580) by Fritzchens Fritz, released
// CC0 on Wikimedia Commons, dithered (assets/shots/gf110-die.jpg, art/pictures/gf110-die.bin):
// https://commons.wikimedia.org/wiki/File:NVIDIA@40nm@Fermi@GF110@GeForce_GTX_580@UA10B338_1041A1_N2Y540.000_GF110-375-A1_Stack-DSC06286-DSC06300_-_ZS-PMax_(27494257234).jpg
import { ramp, threshold } from "../art/dither.mjs";
import { Frame } from "../art/frame.mjs";
import { picture } from "../art/heroes.mjs";

// The chip's four clusters of four shader units make eight blocks: [left, top, right, bottom] as shares of the photo.
const BLOCKS = [
  [0.0484, 0.0525, 0.3215, 0.2136],
  [0.0484, 0.3662, 0.3215, 0.4908],
  [0.0484, 0.5185, 0.3215, 0.6591],
  [0.0484, 0.7954, 0.3215, 0.9441],
  [0.678, 0.0525, 0.9518, 0.2136],
  [0.678, 0.3662, 0.9518, 0.4908],
  [0.678, 0.5185, 0.9518, 0.6591],
  [0.678, 0.7954, 0.9518, 0.9441],
];

/** How brightly a block glows, 0.25 to 1: on a log scale, so a dozen contributions show beside a thousand. */
export const glow = (contributions) => Math.min(1, 0.25 + (0.75 * Math.log2(1 + contributions)) / 9.5);

function chip(f, projects, x, y) {
  const photo = picture("gf110-die");
  const at = (v, size) => Math.round(v * size);
  const boxes = BLOCKS.map(([l, t, r, b]) => {
    const box = { x: at(l, photo.w), y: at(t, photo.h), x2: at(r, photo.w), y2: at(b, photo.h) };
    const inside = [];
    for (let cy = box.y; cy < box.y2; cy++) for (let cx = box.x; cx < box.x2; cx++) inside.push(photo.light(cx, cy));
    return { ...box, brightest: inside.sort((p, q) => p - q)[Math.floor(inside.length * 0.93)] };
  });
  // The chip itself stays dim, so that the light in it is my work.
  const dim = f.stops.map((stop) => stop.map((v, c) => Math.round(f.ground[c] + (v - f.ground[c]) * 0.42)));
  const quiet = ramp(dim, 24);
  for (let cy = 0; cy < photo.h; cy++)
    for (let cx = 0; cx < photo.w; cx++) {
      const g = boxes.findIndex((b) => cx >= b.x && cx < b.x2 && cy >= b.y && cy < b.y2);
      const light = photo.light(cx, cy);
      const lit = threshold(x + cx, y + cy);
      if (g < 0) {
        if (light * 1.15 > lit) f.dots.cell(x + cx, y + cy, quiet(photo.place(cx, cy)));
        continue;
      }
      const share = glow(projects[g]?.contributions ?? 0);
      if (share ** 1.5 * (0.34 + 0.9 * Math.min(1, light / boxes[g].brightest)) > lit) f.dots.cell(x + cx, y + cy, f.sweep(g / 7));
    }
  projects.forEach(({ title, contributions }, g) => {
    const b = boxes[g];
    f.line(`M${x + b.x + 0.5} ${y + b.y + 0.5}H${x + b.x2 - 0.5}V${y + b.y2 - 0.5}H${x + b.x + 0.5}Z`, { opacity: 0.75 });
    const left = g < 4;
    const baseline = y + (b.y + b.y2) / 2 + 4;
    const edge = left ? x - 12 : x + photo.w + 12;
    const width = f.text(edge, baseline, title, { face: "strong", size: 13, fill: f.ink, anchor: left ? "end" : "start" }).boxes.at(-1).w;
    f.text(left ? edge - width - 8 : edge + width + 8, baseline, `${contributions}`, { anchor: left ? "end" : "start" });
  });
  f.text(x + photo.w / 2, y + photo.h + 16, "my contributions to each, all time", { anchor: "middle" });
}

/** One bar a day, ending today, with the busiest day's count above it. */
function daily(f, days, { x0, width, floor, tall, phone }) {
  const step = 6;
  const shown = days.slice(-Math.floor(width / step));
  const most = Math.max(...shown.map((d) => d.count));
  const peak = shown.findIndex((d) => d.count === most);
  shown.forEach(({ count }, i) => {
    const height = 1 + Math.round((count / (most || 1)) * tall);
    f.dots.dither(x0 + i * step, floor - height, step - 1, height, (u, v) => 1 - v * 0.6, () => f.sweep(i / (shown.length - 1)));
  });
  const end = x0 + shown.length * step - 1;
  if (most) f.text(Math.min(Math.max(x0 + peak * step + 2.5, x0 + 12), end - 12), floor - tall - 7, `${most}`, { anchor: "middle", fill: f.ink });
  f.text(x0, floor + 16, phone ? "contributions a day" : `contributions a day, last ${Math.round(shown.length / 7)} weeks`).text(end, floor + 16, "today", { anchor: "end" });
}

export function profileBanner({ projects, days }, { phone = false } = {}) {
  const f = new Frame({
    w: phone ? 308 : 846,
    h: phone ? 252 : 364,
    palette: "dusk",
    title: "Zachary Stubbs",
    desc: `Zachary Stubbs. I build close to the hardware. A photo of a graphics chip has eight blocks marked, one per project, glowing by how much I've contributed: ${projects.map((p) => `${p.title} ${p.contributions}`).join(", ")}. Below it, my contributions per day.`,
  });
  f.lockup({ mark: "ZacharySF", name: ["Zachary", "Stubbs"], nameSize: phone ? 25 : 46, tag: "I build close to the hardware.", sub: "Electrical & Computer Engineering, Texas A&M", phone });
  if (!phone) chip(f, projects, 494, 22);
  daily(f, days, phone ? { x0: 20, width: 268, floor: 216, tall: 54, phone } : { x0: 48, width: 750, floor: 326, tall: 60 });
  return f;
}
