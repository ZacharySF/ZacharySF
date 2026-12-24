import { test } from "node:test";
import assert from "node:assert/strict";
import { assertReadable, assertWellFormed } from "./check.mjs";
import { BUTTONS } from "./buttons.mjs";

for (const [repo, buttons] of Object.entries(BUTTONS))
  for (const [name, draw] of Object.entries(buttons))
    test(`${repo} ${name}: well-formed, readable, and 96 px tall like the others in its row`, () => {
      const button = draw();
      assertWellFormed(name, button.svg());
      assertReadable(name, button);
      assert.equal(button.h, 96);
    });
