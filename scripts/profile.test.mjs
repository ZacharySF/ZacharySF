import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { assertReadable, assertWellFormed } from "../art/check.mjs";
import { stampImages } from "./build.mjs";
import { countByRepo, daysOf } from "./fetch-github.mjs";
import { glow, profileBanner } from "./profile-banner.mjs";
import { projects } from "./projects.mjs";

const days = Array.from({ length: 200 }, (_, i) => ({ date: new Date(Date.UTC(2026, 5, 1) + i * 86400_000).toISOString().slice(0, 10), count: i % 7 === 0 ? 0 : (i * 37) % 90 }));
days[190].count = 412;
const sample = { user: "ZacharySF", generatedAt: "2026-12-23", projects: projects.map(({ title }, i) => ({ title, contributions: [75, 4, 53, 12, 6, 45, 8, 931][i] })), days };

for (const phone of [false, true])
  test(`the banner is well-formed and every word can be read${phone ? " on a phone" : ""}`, () => {
    const banner = profileBanner(sample, { phone });
    assertWellFormed("profile", banner.svg());
    assertReadable("profile", banner);
  });

for (const phone of [false, true])
  test(`under my name it says Computer Engineering and nothing else${phone ? ", on a phone" : ""}`, () => {
    const corner = profileBanner(sample, { phone }).boxes.filter((b) => (phone ? b.y < 140 : b.x < 360 && b.y < 240));
    assert.deepEqual(corner.map((b) => b.text), ["Zachary", "Stubbs", "Computer Engineering"]);
  });

test("every project is named beside its block with its own count", () => {
  const { boxes } = profileBanner(sample, {});
  for (const { title, contributions } of sample.projects) {
    const name = boxes.find((b) => b.text === title);
    const count = boxes.find((b) => b.text === `${contributions}` && Math.abs(b.y + b.h / 2 - name.y - name.h / 2) < 3);
    assert.ok(name && count, title);
  }
  assert.ok(boxes.some((b) => /contributions to each/.test(b.text)), "and the counts say what they count");
});

test("a block glows more the more I contributed, and is never dark", () => {
  assert.ok(glow(0) > 0.2);
  assert.ok(glow(0) < glow(1) && glow(1) < glow(6) && glow(6) < glow(100));
  assert.equal(glow(100_000), 1);
});

test("the chart ends today and names its busiest day", () => {
  const { boxes } = profileBanner(sample, {});
  assert.ok(boxes.some((b) => b.text === "412"), "the peak is labelled with its value");
  assert.ok(boxes.some((b) => b.text === "today"));
  const quiet = { ...sample, days: days.map((d) => ({ ...d, count: 0 })) };
  assertWellFormed("a quiet stretch", profileBanner(quiet, {}).svg());
});

test("daysOf lists the calendar's days in order", () => {
  const calendar = { weeks: [{ contributionDays: [{ date: "2026-12-05", contributionCount: 3 }] }, { contributionDays: [{ date: "2026-12-06", contributionCount: 0 }, { date: "2026-12-07", contributionCount: 9 }] }] };
  assert.deepEqual(daysOf(calendar), [{ date: "2026-12-05", count: 3 }, { date: "2026-12-06", count: 0 }, { date: "2026-12-07", count: 9 }]);
});

test("countByRepo sums every kind of contribution per repository", () => {
  const node = (name, n) => ({ repository: { nameWithOwner: name }, contributions: { totalCount: n } });
  const counts = countByRepo([
    { commitContributionsByRepository: [node("a/x", 3), node("a/y", 1)], pullRequestContributionsByRepository: [node("a/x", 2)], issueContributionsByRepository: [], pullRequestReviewContributionsByRepository: [node("a/y", 4)] },
    { commitContributionsByRepository: [node("a/x", 10)], pullRequestContributionsByRepository: [], issueContributionsByRepository: [node("a/x", 1)], pullRequestReviewContributionsByRepository: [] },
  ]);
  assert.equal(counts.get("a/x"), 16);
  assert.equal(counts.get("a/y"), 5);
});

test("a redrawn banner gets a new address, so nobody is served the old one from a cache", () => {
  const readme = '<source srcset="assets/banner-phone.svg"><img src="assets/banner.svg?v=0ld0ld00" width="100%"> <img src="assets/shots/x.jpg">';
  const out = stampImages(readme, (path) => (path.includes("phone") ? "aaaa1111" : "bbbb2222"));
  assert.equal(out, '<source srcset="assets/banner-phone.svg?v=aaaa1111"><img src="assets/banner.svg?v=bbbb2222" width="100%"> <img src="assets/shots/x.jpg">');
  assert.equal(stampImages(out, () => "cccc3333").match(/\?v=/g).length, 2, "a new stamp replaces the old one");
});

test("the README shows every project, and every picture in it exists and says what it shows", () => {
  const readme = readFileSync(new URL("../README.md", import.meta.url), "utf8");
  for (const { title, repo } of projects) assert.ok(readme.includes(`https://github.com/${repo}`), title);
  const images = [...readme.matchAll(/<img ([^>]*)>/g)].map(([, a]) => a);
  assert.ok(images.length > projects.length);
  for (const image of images) {
    const src = image.match(/src="([^"?]+)/)[1];
    assert.ok(existsSync(new URL(`../${src}`, import.meta.url)), src);
    assert.ok((image.match(/alt="([^"]*)"/)?.[1] ?? "").length > 30, `${src} needs alt text`);
  }
});
