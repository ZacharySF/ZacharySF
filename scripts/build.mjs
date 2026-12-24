// Draws the profile's banner from assets/contributions.json, for a desktop and for a phone, and the cards of the
// projects with nothing to photograph, and points the README at the new banner. Usage: node scripts/build.mjs
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { CARDS } from "../art/cards.mjs";
import { profileBanner } from "./profile-banner.mjs";

/**
 * Marks every banner link in the README with `?v=<version>`. GitHub lets browsers keep a picture for five minutes
 * under its address, so one redrawn in place would show stale until then.
 */
export const stampImages = (readme, versionOf) => readme.replace(/(assets\/banner[\w-]*\.svg)(\?v=\w+)?/g, (_, path) => `${path}?v=${versionOf(path)}`);

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = new URL("../", import.meta.url);
  const data = JSON.parse(readFileSync(new URL("assets/contributions.json", root), "utf8"));
  for (const [file, options] of [["banner.svg", {}], ["banner-phone.svg", { phone: true }]]) writeFileSync(new URL(`assets/${file}`, root), profileBanner(data, options).svg());
  mkdirSync(new URL("assets/cards/", root), { recursive: true });
  for (const [name, draw] of Object.entries(CARDS)) writeFileSync(new URL(`assets/cards/${name}.svg`, root), draw().svg());
  const readme = new URL("README.md", root);
  writeFileSync(readme, stampImages(readFileSync(readme, "utf8"), (path) => createHash("sha256").update(readFileSync(new URL(path, root))).digest("hex").slice(0, 8)));
}
