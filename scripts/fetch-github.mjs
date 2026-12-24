// Saves the GitHub data the banner is drawn from, my contributions to each project and per day, in
// assets/contributions.json. Usage: GITHUB_TOKEN=<personal token> node scripts/fetch-github.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { projects } from "./projects.mjs";

const USER = "ZacharySF";
const DAY = 86400_000;

const KINDS = ["commitContributionsByRepository", "pullRequestContributionsByRepository", "issueContributionsByRepository", "pullRequestReviewContributionsByRepository"];

/** Contributions of every kind per repository, summed over several contributionsCollection windows. */
export function countByRepo(collections) {
  const counts = new Map();
  for (const collection of collections)
    for (const kind of KINDS)
      for (const { repository, contributions } of collection[kind] ?? []) counts.set(repository.nameWithOwner, (counts.get(repository.nameWithOwner) ?? 0) + contributions.totalCount);
  return counts;
}

/** A contribution calendar as one list of days, oldest first. */
export const daysOf = (calendar) => calendar.weeks.flatMap((week) => week.contributionDays).map(({ date, contributionCount }) => ({ date, count: contributionCount }));

async function graphql(query, variables) {
  if (!process.env.GITHUB_TOKEN) throw new Error("GITHUB_TOKEN is required");
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { authorization: `Bearer ${process.env.GITHUB_TOKEN}` },
    body: JSON.stringify({ query, variables }),
  });
  const body = await res.json();
  if (!res.ok || body.errors) throw new Error(`graphql: ${JSON.stringify(body.errors ?? res.status)}`);
  return body.data;
}

const YEAR = `query($login: String!, $from: DateTime!, $to: DateTime!) {
  user(login: $login) { contributionsCollection(from: $from, to: $to) {
    ${KINDS.map((kind) => `${kind}(maxRepositories: 100) { repository { nameWithOwner } contributions { totalCount } }`).join(" ")}
  } }
}`;
const ACCOUNT = `query($login: String!) {
  user(login: $login) { createdAt contributionsCollection { contributionCalendar { weeks { contributionDays { date contributionCount } } } } }
}`;

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { user } = await graphql(ACCOUNT, { login: USER });
  // A contributionsCollection spans at most a year, so the account's lifetime is walked a year at a time.
  const years = [];
  const now = Date.now();
  for (let from = Date.parse(user.createdAt); from < now; from += 365 * DAY) {
    const to = Math.min(from + 365 * DAY - 1000, now);
    const data = await graphql(YEAR, { login: USER, from: new Date(from).toISOString(), to: new Date(to).toISOString() });
    years.push(data.user.contributionsCollection);
  }
  const counts = countByRepo(years);
  const data = {
    user: USER,
    generatedAt: new Date(now).toISOString().slice(0, 10),
    projects: projects.map(({ title, repo, also = [] }) => ({ title, contributions: [repo, ...also].reduce((sum, name) => sum + (counts.get(name) ?? 0), 0) })),
    days: daysOf(user.contributionsCollection.contributionCalendar),
  };
  const day = ({ date, count }) => `    { "date": "${date}", "count": ${count} }`;
  const json = JSON.stringify({ ...data, days: "DAYS" }, null, 2).replace('"DAYS"', `[\n${data.days.map(day).join(",\n")}\n  ]`);
  writeFileSync(new URL("../assets/contributions.json", import.meta.url), `${json}\n`);
  for (const { title, contributions } of data.projects) console.log(`${title}: ${contributions}`);
}
