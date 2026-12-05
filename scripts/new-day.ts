/**
 * Scaffold a new day: `npm run new -- 2`
 *
 * Creates solutions/dayNN/{solution.ts,solution.test.ts,input.example.txt,meta.json}
 * and a .gitkeep so the folder exists before your personal input is added.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { dayDir, daySlug } from "../lib/aoc.ts";

const arg = process.argv.slice(2).find((value) => /^\d+$/.test(value));
if (!arg) {
  console.error("usage: npm run new -- <day>");
  process.exit(1);
}

const day = Number(arg);
const dir = dayDir(day);
if (existsSync(dir)) {
  console.error(`${dir} already exists - refusing to overwrite`);
  process.exit(1);
}
mkdirSync(dir, { recursive: true });

const write = (name: string, content: string) => writeFileSync(join(dir, name), content);

write(
  "solution.ts",
  `import { parseInts } from "../../lib/aoc.ts";

export const meta = {
  day: ${day},
  title: "TODO: puzzle title",
  url: "https://adventofcode.com/2026/day/${day}",
};

export function part1(input: string): number {
  const values = parseInts(input);
  throw new Error("not implemented yet: " + values.length + " values parsed");
}

export function part2(_input: string): number {
  throw new Error("part 2 is still locked");
}
`,
);

write(
  "solution.test.ts",
  `import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

import { part1 } from "./solution.ts";

const example = readFileSync(join(import.meta.dirname, "input.example.txt"), "utf8");

test("day ${day} part 1 on the example", () => {
  assert.equal(part1(example), 0); // TODO: the answer from the puzzle text
});
`,
);

write("input.example.txt", "");
write(
  "meta.json",
  `${JSON.stringify(
    {
      day,
      title: "TODO: puzzle title",
      url: `https://adventofcode.com/2026/day/${day}`,
      parts: {
        "1": { solved: false, answer: null, at: null },
        "2": { solved: false, answer: null, at: null },
      },
    },
    null,
    2,
  )}\n`,
);

console.log(`created ${daySlug(day)}:`);
for (const name of ["solution.ts", "solution.test.ts", "input.example.txt", "meta.json"]) {
  console.log(`  ${join(dir, name)}`);
}
console.log(`next: put the sample from the puzzle into input.example.txt, then npm run test`);

// Fail loudly if the solution template does not compile-ish (type stripping is lazy).
const _check = readFileSync(join(dir, "solution.ts"), "utf8");
if (!_check.includes("export function part1")) {
  console.error("template looks broken");
  process.exit(1);
}
