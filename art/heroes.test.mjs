import { test } from "node:test";
import assert from "node:assert/strict";
import { assertReadable, assertWellFormed } from "./check.mjs";
import { HEROES } from "./heroes.mjs";

for (const [repo, draw] of Object.entries(HEROES))
  for (const phone of [false, true])
    test(`${repo}${phone ? ", on a phone" : ""}: well-formed, and every word can be read`, () => {
      const banner = draw({ phone });
      assertWellFormed(repo, banner.svg());
      assertReadable(repo, banner);
    });

// A bar or a line nobody has named gets read as whatever the reader expects, so these have to name theirs at both sizes.
const NAMED = {
  "tamu-etam": [/first choices/, /^95%$/, /^37%$/, /^IDIS$/, /^MEEN$/],
  "nixos-config": [/wallpaper/],
  contemprorary: [/draw.*35%/],
  "ginseng-tui": [/^\$0$/, /day 30/],
  "Orion-Mesh": [/plan.*Mbps/],
};
for (const [repo, words] of Object.entries(NAMED))
  for (const phone of [false, true])
    test(`${repo}${phone ? ", on a phone" : ""}: its numbers say what they are`, () => {
      const said = HEROES[repo]({ phone }).boxes.map((b) => b.text);
      for (const word of words) assert.ok(said.some((text) => word.test(text)), `${word} is missing from: ${said.join(" | ")}`);
    });
