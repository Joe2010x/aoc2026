import { normalize } from "../../lib/aoc.ts";

export const meta = {
  day: 8,
  title: "Word Pass",
  url: "https://adventofcode.com/2026/day/8",
};

/** The seed plus the two parameters that pick the password out of the extended word. */
export interface WordPass {
  seed: string;
  /** 1-based index of the password's first letter. */
  start: number;
  /** How many letters the password has. */
  length: number;
}

/** Parse one parameter number exactly (rejects values too big to address a letter at a time). */
function parseParameter(text: string, name: string): number {
  const value = Number(text);
  if (!Number.isSafeInteger(value)) throw new Error(`${name} is too large to address: ${text}`);
  return value;
}

/**
 * Parse the three `Key: value` lines of the puzzle input:
 *
 *   Seed: abcde
 *   Password start: 60
 *   Password length: 8
 *
 * Blank lines are ignored; anything else is rejected loudly.
 */
export function parseWordPass(input: string): WordPass {
  let seed: string | undefined;
  let start: number | undefined;
  let length: number | undefined;

  for (const rawLine of normalize(input).split("\n")) {
    const line = rawLine.trim();
    if (line.length === 0) continue;

    let match = /^Seed:\s*([A-Za-z]+)$/.exec(line);
    if (match) {
      seed = match[1];
      continue;
    }

    match = /^Password start:\s*(\d+)$/.exec(line);
    if (match) {
      start = parseParameter(match[1], "Password start");
      continue;
    }

    match = /^Password length:\s*(\d+)$/.exec(line);
    if (match) {
      length = parseParameter(match[1], "Password length");
      continue;
    }

    throw new Error(`cannot parse word pass line: ${JSON.stringify(rawLine)}`);
  }

  if (seed === undefined) throw new Error("missing Seed");
  if (start === undefined) throw new Error("missing Password start");
  if (length === undefined) throw new Error("missing Password length");
  if (start < 1) throw new Error(`Password start must be at least 1, got ${start}`);
  return { seed, start, length };
}

/**
 * How long the word is after `steps` extension steps.
 *
 * Step N appends exactly N letters, so after N steps the word has grown by
 * 1 + 2 + ... + N = N(N+1)/2 letters.
 */
export function wordLength(seedLength: number, steps: number): number {
  return seedLength + (steps * (steps + 1)) / 2;
}

/**
 * Fewest extension steps that make the word at least `needed` letters long.
 *
 * Solves `seedLength + steps*(steps+1)/2 >= needed` for the smaller root, then
 * nudges the answer upwards because a floating-point square root can be off by
 * one for large values.
 */
export function stepsForLength(seedLength: number, needed: number): number {
  if (needed <= seedLength) return 0;

  let steps = Math.max(0, Math.ceil((Math.sqrt(8 * (needed - seedLength) + 1) - 1) / 2) - 2);
  while (wordLength(seedLength, steps) < needed) steps += 1;
  return steps;
}

/**
 * A one-letter seed has nothing to copy at step 2 (it needs two letters from
 * position 2 onwards), which is the only way the extension can run dry.
 */
function requireExtendable(seedLength: number, steps: number): void {
  if (steps >= 2 && seedLength < 2) {
    throw new Error(`seed of length ${seedLength} is too short to extend to step ${steps}`);
  }
}

/**
 * Literally run the extension for `steps` steps (fine for small step counts;
 * the tests use it to reproduce the puzzle's diagram). Step N copies the N
 * letters starting at the Nth letter, reversed, onto the end of the word.
 */
export function extend(seed: string, steps: number): string {
  requireExtendable(seed.length, steps);

  let word = seed;
  for (let step = 1; step <= steps; step += 1) {
    const copied = word.slice(step - 1, 2 * step - 1);
    word += [...copied].reverse().join("");
  }
  return word;
}

/**
 * Largest step `n >= 1` whose appended block starts at or before `position`, i.e.
 * the largest `n` with `seedLength + n(n-1)/2 <= position` (0 when the position is
 * still inside the seed). The estimate comes from the quadratic formula and is then
 * corrected with exact integer comparisons, because floating point sqrt can be off
 * by one near 10^14.
 */
function lastStepTouching(seedLength: number, position: number): number {
  if (position < seedLength) return 0;
  const grown = position - seedLength;
  let step = Math.floor((1 + Math.sqrt(1 + 8 * grown)) / 2);
  while (step > 1 && (step * (step - 1)) / 2 > grown) step -= 1;
  while (((step + 1) * step) / 2 <= grown) step += 1;
  return step;
}

/**
 * One letter of the extended word, by 0-based index, without ever building the word.
 *
 * Step N leaves the previous word untouched and appends the reverse of the slice
 * `previous[N-1 .. 2N-2]`. So to locate letter `index` of the word after `steps`
 * steps, walk the steps back down:
 *
 *   - if the index sits inside the previous word, it is simply that index there;
 *   - if it sits in the appended block at offset `j`, the block is the copied
 *     slice in reverse, so it is letter `2N - 2 - j` of the previous word.
 *
 * Steps whose appended block lies completely after the index cannot move it, so
 * whole runs of them are skipped in a single jump: the next reflection happens at
 * the largest N with `length(N-1) <= index`. A reflection pulls the index from
 * O(N^2) down to O(N), so even the 10^14-letter word of part 2 needs only a few
 * jumps per letter instead of a giant string or millions of iterations.
 */
export function letterAt(seed: string, steps: number, index: number): string {
  requireExtendable(seed.length, steps);

  if (!Number.isInteger(index) || index < 0) {
    throw new Error(`invalid letter index: ${index}`);
  }
  const end = wordLength(seed.length, steps);
  if (index >= end) {
    throw new Error(`letter ${index} is past the end of the word after ${steps} steps (${end} letters)`);
  }

  let step = steps;
  let position = index;
  while (step > 0) {
    const reflectedAt = Math.min(step, lastStepTouching(seed.length, position));
    if (reflectedAt === 0) break; // the letter already sits inside the seed

    // In the appended block: offset 0 is the last letter of the copied slice,
    // which is letter 2*step - 2 of the previous word.
    const offset = position - wordLength(seed.length, reflectedAt - 1);
    position = 2 * reflectedAt - 2 - offset;
    step = reflectedAt - 1;
  }

  return seed[position];
}

/** Read `length` letters starting at the 1-based `start` letter of the extended word. */
export function generatePassword({ seed, start, length }: WordPass): string {
  const first = start - 1;
  if (first < 0) throw new Error(`Password start must be at least 1, got ${start}`);
  if (length < 0) throw new Error(`Password length cannot be negative, got ${length}`);

  const steps = stepsForLength(seed.length, first + length);
  let password = "";
  for (let index = first; index < first + length; index += 1) {
    password += letterAt(seed, steps, index);
  }
  return password;
}

/** Part 1: the password the Elves generated from the seed and parameters. */
export function part1(input: string): string {
  return generatePassword(parseWordPass(input));
}

/** Part 2: the warden's protocol change shifts the password start by this much. */
export const PART_TWO_SHIFT = 100_000_000_000_000;

/** Part 2: the same password, read 100000000000000 letters further into the word. */
export function part2(input: string): string {
  const pass = parseWordPass(input);
  return generatePassword({ ...pass, start: pass.start + PART_TWO_SHIFT });
}

