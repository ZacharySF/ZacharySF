import { test } from "node:test";
import assert from "node:assert/strict";
import { assertReadable, assertWellFormed } from "./check.mjs";
import { CARDS } from "./cards.mjs";

for (const [name, draw] of Object.entries(CARDS))
  test(`${name}: well-formed, readable, and the shape of the photos beside it`, () => {
    const card = draw();
    assertWellFormed(name, card.svg());
    assertReadable(name, card);
    assert.ok(Math.abs(card.h / card.w - 664 / 1064) < 0.005, `${card.w}×${card.h}`);
  });
