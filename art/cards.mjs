// Pictures for the two projects on the profile with nothing to photograph, the size GitHub shows a photo in its table.
import { threshold } from "./dither.mjs";
import { Frame } from "./frame.mjs";
import { orionLink, orionRuns } from "./heroes.mjs";

const card = (options) => new Frame({ w: 400, h: 250, ...options });

/** Each host switches on its own drive and is refused on the other's (modules/system/boot.nix in nixos-config). */
function nixosConfig() {
  const f = card({ palette: "tide", title: "nixos-config", desc: "One flake builds two hosts, xelo-nixos-main and xelo-nixos. A solid band joins each to the drive whose UUID it expects, the internal and the external one. The two lines that cross over to the wrong drive are broken by the word refused." });
  const flake = f.node({ x: 144, y: 18, state: "Flake", name: "flake.nix", level: 0.9 });
  const [main, spare] = [["xelo-nixos-main", 0], ["xelo-nixos", 1]].map(([name, i]) => f.node({ x: 28 + i * 204, y: 86, w: 140, state: "Host", name, level: 0.6, from: i / 2 }));
  const [inner, outer] = ["internal drive", "external drive"].map((name, i) => f.node({ x: 28 + i * 204, y: 190, w: 140, state: "UUID matches", name, level: 0.6, from: i / 2 }));
  for (const [i, { x, y, w, h }] of [main, spare].entries())
    for (let cy = y + h + 6; cy < inner.y - 6; cy++)
      for (let cx = x + 48; cx < x + w - 48; cx++) if (0.95 - 0.5 * ((cy - y - h) / (inner.y - y - h)) > threshold(cx, cy)) f.dots.cell(cx, cy, f.sweep((cx - 58) / 284));
  for (const [from, to] of [[main, outer], [spare, inner]]) {
    const right = to.x > from.x;
    const [x1, y1, x2, y2] = [right ? from.x + from.w : from.x, from.y + from.h, right ? to.x : to.x + to.w, to.y];
    const at = (t) => `${(x1 + (x2 - x1) * t).toFixed(1)} ${(y1 + (y2 - y1) * t).toFixed(1)}`;
    f.line(`M${at(0.04)}L${at(0.32)}M${at(0.68)}L${at(0.96)}`, { opacity: 0.5, dash: "3 3" });
  }
  f.text(200, 163, "refused", { anchor: "middle", fill: f.ink });
  return f.edge(flake, main).edge(flake, spare);
}

function orion() {
  const f = card({ palette: "dusk", title: "Orion Mesh", desc: "A drone and a ground station, two Raspberry Pis, share the air: small control messages above a thick band of video. Below, the plan of the experiment: 45 bars in nine groups of five, one for each run, rising from 0 to 15 Mbps of video." });
  orionLink(f, 24, 34, 352);
  f.text(24, 124, "the plan: 45 runs, by Mbps of video");
  orionRuns(f, { x0: 24, floor: 220, tall: 78, run: 5, gap: 2, between: 4 });
  return f;
}

export const CARDS = { "nixos-config": nixosConfig, "orion-mesh": orion };
