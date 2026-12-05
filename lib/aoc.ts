/**
 * Small helpers shared by every day's solution.
 *
 * Everything here is plain ES module code: the repo runs `.ts` files directly
 * through Node's built-in type stripping (`node scripts/day.ts 1`), so avoid
 * TS-only runtime features (enum, namespace, parameter properties, decorators).
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

export const SOLUTIONS_DIR = join(import.meta.dirname, "..", "solutions");

/** `1` -> `day01` */
export function daySlug(day: number): string {
  return `day${String(day).padStart(2, "0")}`;
}

/** Absolute path to a day folder, e.g. `/repo/solutions/day01`. */
export function dayDir(day: number): string {
  return join(SOLUTIONS_DIR, daySlug(day));
}

/** Read `input.txt` (personal input) or `input.example.txt` out of a day folder. */
export function readInput(day: number, fileName = "input.txt"): string {
  const path = join(dayDir(day), fileName);
  if (!existsSync(path)) {
    throw new Error(`missing ${path}\n  paste your input from https://adventofcode.com/2026/day/${day}`);
  }
  return normalize(readFileSync(path, "utf8"));
}

/** Normalize line endings and drop the trailing newline so splitting is predictable. */
export function normalize(raw: string): string {
  return raw.replace(/\r\n?/g, "\n").replace(/\n+$/, "");
}

/**
 * Parse every whitespace/newline separated integer in the text.
 * AoC inputs are almost always "one token per line", but some days mix
 * space separated numbers, so splitting on any whitespace is the safe default.
 */
export function parseInts(input: string): number[] {
  const tokens = input.split(/\s+/).filter((t) => t.length > 0);
  return tokens.map((token) => {
    const value = Number(token);
    if (!Number.isFinite(value)) throw new Error(`not a number: ${JSON.stringify(token)}`);
    return value;
  });
}

/** Parse `key: value` style lines (e.g. `x: 12, y: -3`). */
export function parseXY(line: string): { x: number; y: number } {
  const match = /x=\s*(-?\d+),\s*y=\s*(-?\d+)/.exec(line) ?? /x:\s*(-?\d+),\s*y:\s*(-?\d+)/.exec(line);
  if (!match) throw new Error(`cannot parse coordinates from: ${JSON.stringify(line)}`);
  return { x: Number(match[1]), y: Number(match[2]) };
}

/** Sum helper (keeps solutions a bit more readable than reduce chains). */
export function sum(values: number[]): number {
  let total = 0;
  for (const value of values) total += value;
  return total;
}
