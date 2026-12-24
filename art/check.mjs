// What every banner has to get right, whoever draws it. Used by the tests here and by the profile's.
import assert from "node:assert/strict";
import { MIN_TEXT } from "./frame.mjs";

/** GitHub shows an SVG's alt text instead of the picture when its XML is broken, so tags are checked one by one. */
export function assertWellFormed(name, svg) {
  assert.ok(!/undefined|NaN|\[object/.test(svg.replace(/base64,[^"')]*/g, "")), `${name} has a hole in its data`);
  const broken = [...svg.matchAll(/<([a-zA-Z][\w:-]*)([^>]*)>/g)].filter(([, , attributes]) => attributes.replace(/\s+[\w:-]+="[^"]*"/g, "").replace(/\s*\/$/, "").trim() !== "");
  assert.deepEqual(broken.map(([tag]) => tag.slice(0, 100)), [], name);
  assert.match(svg, /<title id="t">[^<]+<\/title><desc id="d">[^<]{40,}<\/desc>/, `${name} describes itself`);
}

/** Every word is on the canvas with a margin, touches no other, and is big and bright enough to read. */
export function assertReadable(name, { boxes, w, h }) {
  boxes.forEach((a, i) => {
    assert.ok(a.x >= 12 && a.y >= 4 && a.x + a.w <= w - 12 && a.y + a.h <= h - 4, `${name}: "${a.text}" at ${a.x.toFixed(0)},${a.y.toFixed(0)}, ${a.w.toFixed(0)} wide, runs off ${w}×${h}`);
    assert.ok(a.size >= MIN_TEXT, `${name}: "${a.text}" is ${a.size}px`);
    assert.ok(a.contrast >= 4.5, `${name}: "${a.text}" has contrast ${a.contrast.toFixed(2)}`);
    for (const b of boxes.slice(i + 1)) {
      const apart = a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y;
      assert.ok(apart, `${name}: "${a.text}" runs into "${b.text}"`);
    }
  });
}
