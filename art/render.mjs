// Writes a repository's banner and buttons into it: node art/render.mjs <repository> <folder>
// For example, from a folder that holds both: node ZacharySF/art/render.mjs misaos misaos/docs/assets
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { BUTTONS } from "./buttons.mjs";
import { HEROES } from "./heroes.mjs";

const [repo, folder] = process.argv.slice(2);
if (!HEROES[repo] || !folder) {
  console.error(`usage: node art/render.mjs <repository> <folder>\nrepositories: ${Object.keys(HEROES).join(", ")}`);
  process.exit(2);
}
mkdirSync(folder, { recursive: true });
const pictures = { banner: () => HEROES[repo]({ phone: false }), "banner-phone": () => HEROES[repo]({ phone: true }), ...BUTTONS[repo] };
for (const [name, draw] of Object.entries(pictures)) {
  const svg = draw().svg();
  writeFileSync(join(folder, `${name}.svg`), svg);
  console.log(`${join(folder, name)}.svg  ${Math.round(svg.length / 1024)} kB`);
}
