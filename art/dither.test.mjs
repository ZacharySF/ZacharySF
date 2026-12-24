import { test } from "node:test";
import assert from "node:assert/strict";
import { inflateSync } from "node:zlib";
import { hex, oklch, Raster, ramp, threshold } from "./dither.mjs";

/** The pixels of an indexed PNG written by Raster.png(), as [r, g, b, a] per pixel. */
function decode(png) {
  let at = 8, w = 0, h = 0, plte, trns, data = [];
  while (at < png.length) {
    const len = png.readUInt32BE(at), type = png.toString("latin1", at + 4, at + 8), body = png.subarray(at + 8, at + 8 + len);
    if (type === "IHDR") [w, h] = [body.readUInt32BE(0), body.readUInt32BE(4)];
    if (type === "PLTE") plte = body;
    if (type === "tRNS") trns = body;
    if (type === "IDAT") data.push(body);
    at += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(data));
  assert.equal(raw.length, h * (w + 1), "one filter byte per row");
  return { w, h, at: (x, y) => { const i = raw[y * (w + 1) + 1 + x]; return [...plte.subarray(i * 3, i * 3 + 3), i < trns.length ? trns[i] : 255]; } };
}

test("an ordered dither lights the share of cells its density asks for", () => {
  for (const d of [0, 0.25, 0.5, 0.75, 1]) {
    let lit = 0;
    for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) if (d > threshold(x, y)) lit++;
    assert.equal(lit / 4096, d);
  }
});

test("oklch matches the hex values cram's mark is drawn with", () => {
  assert.equal(hex(oklch(0.72, 0.15, 32)), "#f47d67"); // coral
  assert.equal(hex(oklch(0.83, 0.11, 68)), "#f7ba77"); // apricot
  assert.equal(hex(oklch(0.78, 0.09, 228)), "#76c3e5"); // sky
  assert.equal(hex(oklch(0, 0, 0)), "#000000");
  assert.equal(hex(oklch(1, 0, 0)), "#ffffff");
});

test("a ramp starts and ends on its stops and passes through the middle one", () => {
  const at = ramp([[0, 0, 0], [100, 100, 100], [200, 0, 0]]);
  assert.deepEqual(at(0), [0, 0, 0]);
  assert.deepEqual(at(0.5), [100, 100, 100]);
  assert.deepEqual(at(1), [200, 0, 0]);
  assert.deepEqual(at(-1), at(0));
  assert.deepEqual(at(2), at(1));
});

test("a raster cell becomes a scale × scale block, everything else stays clear", () => {
  const r = new Raster(4, 3, 3);
  r.cell(1, 2, [250, 126, 101]);
  const png = decode(r.png());
  assert.deepEqual([png.w, png.h], [12, 9]);
  for (let y = 0; y < 9; y++) for (let x = 0; x < 12; x++) {
    const lit = x >= 3 && x < 6 && y >= 6;
    assert.deepEqual(png.at(x, y), lit ? [250, 126, 101, 255] : [0, 0, 0, 0], `${x},${y}`);
  }
});

test("cells outside the raster are ignored, and more than 255 colours is an error, not a wrong picture", () => {
  const r = new Raster(300, 1, 1);
  r.cell(-1, 0, [1, 1, 1]);
  r.cell(300, 0, [1, 1, 1]);
  assert.throws(() => { for (let i = 0; i < 300; i++) r.cell(i, 0, [i % 256, i >> 8, 7]); }, /colours/);
});

test("dither() fills its box by density and leaves the rest alone", () => {
  const r = new Raster(24, 16, 1);
  r.dither(8, 0, 8, 16, (u, v) => (v < 0.5 ? 1 : 0), () => [9, 9, 9]);
  const png = decode(r.png());
  for (let y = 0; y < 16; y++) for (let x = 0; x < 24; x++) assert.equal(png.at(x, y)[3], x >= 8 && x < 16 && y < 8 ? 255 : 0, `${x},${y}`);
});
