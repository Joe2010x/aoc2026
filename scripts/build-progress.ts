/**
 * Build `web/public/progress.json` from the `solutions/` folders.
 *
 * Every day folder owns its own `meta.json` (title + solved parts + answers),
 * so the dashboard never has to guess: run `npm run progress` and the static
 * site picks the data up.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { SOLUTIONS_DIR, dayDir, daySlug } from "../lib/aoc.ts";

const ROOT = join(import.meta.dirname, "..");
// Advent of Code 2026 is a twelve-day event: the calendar at
// https://adventofcode.com/2026 lists days 1-12 with two stars each, so the
// whole event is worth 24 stars.
const LAST_DAY = 12;
const MAX_STARS = LAST_DAY * 2;

interface PartProgress {
  solved: boolean;
  answer: string | null;
  at: string | null;
}

interface DayMeta {
  day: number;
  title: string;
  url: string;
  /** Extra stars awarded beyond the solved parts, e.g. day 12's completion star. */
  bonusStars?: number;
  parts: Record<string, PartProgress>;
}

interface DayProgress {
  day: number;
  slug: string;
  title: string;
  puzzleUrl: string;
  codeUrl: string | null;
  hasFolder: boolean;
  hasSolution: boolean;
  hasInput: boolean;
  stars: number;
  bonusStars: number;
  parts: Record<string, PartProgress>;
}

/** `https://github.com/owner/name.git` -> `owner/name` */
function repoSlug(): string {
  if (process.env.GITHUB_REPOSITORY) return process.env.GITHUB_REPOSITORY;
  try {
    const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));
    const url: string = pkg.repository?.url ?? "";
    const match = /github\.com[/:]([^/]+\/[^/.]+)(?:\.git)?/.exec(url);
    if (match) return match[1];
  } catch {
    // fall through to the placeholder below
  }
  return "OWNER/REPO";
}

const slug = repoSlug();
const branch = process.env.GITHUB_REF_NAME ?? "main";

// Which `dayNN` folders exist on disk?
const existing = new Set(
  existsSync(SOLUTIONS_DIR)
    ? readdirSync(SOLUTIONS_DIR, { withFileTypes: true })
        .filter((entry) => entry.isDirectory() && /^day\d{2}$/.test(entry.name))
        .map((entry) => Number(entry.name.slice(3)))
    : [],
);

const emptyPart = (): PartProgress => ({ solved: false, answer: null, at: null });

const days: DayProgress[] = [];
for (let day = 1; day <= LAST_DAY; day += 1) {
  const dir = dayDir(day);
  const metaPath = join(dir, "meta.json");
  const hasFolder = existing.has(day);
  const hasSolution = existsSync(join(dir, "solution.ts"));
  const hasInput = existsSync(join(dir, "input.txt"));

  let meta: Partial<DayMeta> = {};
  if (hasFolder && existsSync(metaPath)) {
    meta = JSON.parse(readFileSync(metaPath, "utf8"));
  }

  const parts = {
    "1": { ...emptyPart(), ...(meta.parts?.["1"] ?? {}) },
    "2": { ...emptyPart(), ...(meta.parts?.["2"] ?? {}) },
  };
  const solvedParts = Object.values(parts).filter((part) => part.solved).length;
  const bonusStars = meta.bonusStars ?? 0;
  // A day is worth at most two stars on adventofcode.com; day 12 has a single
  // part, but the site adds its second star via `bonusStars` once all days are
  // finished.
  const stars = Math.min(2, solvedParts + bonusStars);

  days.push({
    day,
    slug: daySlug(day),
    title: meta.title ?? `Day ${day}`,
    puzzleUrl: meta.url ?? `https://adventofcode.com/2026/day/${day}`,
    codeUrl: hasSolution
      ? `https://github.com/${slug}/blob/${branch}/solutions/${daySlug(day)}/solution.ts`
      : null,
    hasFolder,
    hasSolution,
    hasInput,
    stars,
    bonusStars,
    parts,
  });
}

const output = {
  event: "Advent of Code 2026",
  eventUrl: "https://adventofcode.com/2026",
  repoUrl: `https://github.com/${slug}`,
  generatedAt: new Date().toISOString(),
  stars: days.reduce((total, entry) => total + entry.stars, 0),
  maxStars: MAX_STARS,
  solvedDays: days.filter((entry) => entry.stars === 2).length,
  days,
};

const target = join(ROOT, "web", "public", "progress.json");
mkdirSync(join(ROOT, "web", "public"), { recursive: true });
writeFileSync(target, `${JSON.stringify(output, null, 2)}\n`);

console.log(`wrote ${target}`);
console.log(`stars: ${output.stars}/${output.maxStars}  fully solved days: ${output.solvedDays}/${LAST_DAY}`);
