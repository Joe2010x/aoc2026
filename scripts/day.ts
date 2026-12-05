/**
 * Run one day's solution.
 *
 *   npm run day 1               # uses solutions/day01/input.txt (your personal input)
 *   npm run day 1 -- --example  # uses input.example.txt from the puzzle text
 *   npm run day 1 -- --record   # writes the answers into meta.json (marks parts solved)
 *
 * `--record` is meant to be run *after* the answer is accepted on adventofcode.com:
 * it only records what the code produced, it does not submit anything.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

import { dayDir, daySlug, normalize } from "../lib/aoc.ts";

const args = process.argv.slice(2);
const dayArg = args.find((arg) => /^\d+$/.test(arg));
if (!dayArg) {
  console.error("usage: npm run day -- <day> [--example] [--record]");
  process.exit(1);
}

const day = Number(dayArg);
const useExample = args.includes("--example");
const shouldRecord = args.includes("--record");
const dir = dayDir(day);
const slug = daySlug(day);

const solutionPath = join(dir, "solution.ts");
if (!existsSync(solutionPath)) {
  console.error(`no solution at ${solutionPath}\n  create it with: npm run new -- ${day}`);
  process.exit(1);
}

const inputName = useExample ? "input.example.txt" : "input.txt";
const inputPath = join(dir, inputName);
if (!existsSync(inputPath)) {
  console.error(
    `missing ${inputPath}\n` +
      `  copy your personal input from https://adventofcode.com/2026/day/${day} into that file,\n` +
      `  or run with --example to use the puzzle sample.`,
  );
  process.exit(1);
}

const input = normalize(readFileSync(inputPath, "utf8"));
if (input.length === 0) {
  console.error(`${inputPath} is empty`);
  process.exit(1);
}

const solution = await import(pathToFileURL(solutionPath).href);
const metaPath = join(dir, "meta.json");
const meta = existsSync(metaPath)
  ? JSON.parse(readFileSync(metaPath, "utf8"))
  : { day, title: `Day ${day}`, parts: {} };
meta.parts ??= {};

console.log(`${slug} - ${meta.title ?? "untitled"}  (input: ${inputName})`);

const results = new Map<number, string>();

for (const part of [1, 2] as const) {
  const solve = solution[`part${part}`];
  if (typeof solve !== "function") continue;

  const startedAt = performance.now();
  try {
    const answer = await solve(input);
    const elapsed = (performance.now() - startedAt).toFixed(1);
    const answerText = String(answer);
    results.set(part, answerText);

    const recorded = meta.parts[String(part)]?.answer ?? null;
    let suffix = "";
    if (shouldRecord) {
      suffix = "  (recorded)";
    } else if (recorded !== null) {
      suffix = String(recorded) === answerText ? "  matches meta.json" : `  meta.json has ${recorded}`;
    }
    console.log(`  part ${part}: ${answerText}   [${elapsed} ms]${suffix}`);
  } catch (error) {
    console.log(`  part ${part}: unavailable - ${(error as Error).message}`);
  }
}

if (shouldRecord && results.size > 0) {
  const at = new Date().toISOString();
  for (const [part, answer] of results) {
    meta.parts[String(part)] = { solved: true, answer, at };
  }
  writeFileSync(metaPath, `${JSON.stringify(meta, null, 2)}\n`);
  console.log(`recorded ${results.size} part(s) into ${metaPath}`);
  console.log("next: npm run progress && git commit -am \"day " + day + "\" && git push");
}
