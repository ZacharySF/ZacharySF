import { test } from "node:test";
import assert from "node:assert/strict";
import { drawMark, MARKS } from "./marks.mjs";
import { Raster } from "./dither.mjs";

const STOPS = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];

/** The colours a mark used, by palette index, and where. */
function drawn(id, size = 80) {
  const raster = new Raster(size, size);
  drawMark(raster, id, 0, 0, size, STOPS, "#fff");
  const colours = [...raster.palette.keys()];
  const at = (ux, uy) => {
    const [px, py] = [ux, uy].map((v) => Math.floor((v / 64) * size * raster.scale));
    const i = raster.pixels[py * size * raster.scale + px];
    return i ? { 0x010000: 0, 0x000100: 1, 0x000001: 2 }[colours[i - 1]] : -1;
  };
  return at;
}

test("the outline of a mark's far end dissolves with it: none of the solid end's colour is left on its edge", () => {
  const at = drawn("ZacharySF");
  for (let ux = 34; ux < 48; ux += 0.2) for (let uy = 45; uy < 57; uy += 0.2) assert.notEqual(at(ux, uy), 0, `${ux.toFixed(1)},${uy.toFixed(1)}`);
});

test("every mark is solid at one end and breaks up at the other", () => {
  for (const id of Object.keys(MARKS)) {
    const at = drawn(id);
    let solid = 0;
    let last = 0;
    for (let ux = 0; ux < 64; ux += 0.5) for (let uy = 0; uy < 64; uy += 0.5) {
      if (at(ux, uy) === 0) solid++;
      if (at(ux, uy) === 2) last++;
    }
    assert.ok(solid > 200, `${id}: ${solid} solid samples`);
    assert.ok(last > 20 && last < solid, `${id}: ${last} samples of the last colour`);
  }
});
