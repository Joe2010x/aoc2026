import { normalize } from "../../lib/aoc.ts";

export const meta = {
  day: 11,
  title: "Sprawling Warehouse",
  url: "https://adventofcode.com/2026/day/11",
};

/** The item number of the official North Pole hard copy of pi. */
export const PI_ITEM = 2026n;

/** A guard that decides whether an instruction runs at all. */
export interface Condition {
  comparison: "less" | "greater";
  value: bigint;
}

/**
 * One line of logistics software:
 *
 *   - `acc = acc + X`  adds X to the accumulator;
 *   - `acc = X - acc`  replaces the accumulator with X minus itself.
 *
 * Either form may carry a trailing `if acc < Y` or `if acc > Y` guard.
 */
export interface Instruction {
  kind: "add" | "reflect";
  value: bigint;
  condition: Condition | null;
}

/** Build the optional guard from the two regex groups that spell it. */
function readCondition(operator: string | undefined, limit: string | undefined): Condition | null {
  if (operator === undefined) return null;
  if (limit === undefined) throw new Error("condition is missing its comparison value");
  return { comparison: operator === "<" ? "less" : "greater", value: BigInt(limit) };
}

/** Parse one line (already trimmed) of assembly; throws on anything else. */
export function parseInstruction(line: string): Instruction {
  let match = /^acc = acc \+ (-?\d+)(?: if acc ([<>]) (-?\d+))?$/.exec(line);
  if (match) {
    return { kind: "add", value: BigInt(match[1]), condition: readCondition(match[2], match[3]) };
  }

  match = /^acc = (-?\d+) - acc(?: if acc ([<>]) (-?\d+))?$/.exec(line);
  if (match) {
    return { kind: "reflect", value: BigInt(match[1]), condition: readCondition(match[2], match[3]) };
  }

  throw new Error(`cannot parse logistics instruction: ${JSON.stringify(line)}`);
}

/** Parse the whole program, skipping blank lines. */
export function parseProgram(input: string): Instruction[] {
  const program: Instruction[] = [];

  for (const rawLine of normalize(input).split("\n")) {
    const line = rawLine.trim();
    if (line.length === 0) continue;
    program.push(parseInstruction(line));
  }

  if (program.length === 0) throw new Error("the logistics software is empty");
  return program;
}

/** Whether an instruction's guard lets it run for the current accumulator. */
function guardHolds(condition: Condition, acc: bigint): boolean {
  return condition.comparison === "less" ? acc < condition.value : acc > condition.value;
}

/**
 * Run the program from top to bottom, starting with `start` in the
 * accumulator, and return the accumulator afterwards. BigInt keeps the exact
 * value even when instructions reflect through very large numbers.
 */
export function runProgram(program: Instruction[], start: bigint): bigint {
  let acc = start;

  for (const instruction of program) {
    if (instruction.condition !== null && !guardHolds(instruction.condition, acc)) continue;
    acc = instruction.kind === "add" ? acc + instruction.value : instruction.value - acc;
  }

  return acc;
}

/**
 * Part 1: the location ID the software reports for item number 2026.
 *
 * Returned as a string so a very large location ID keeps every digit.
 */
export function part1(input: string): string {
  return runProgram(parseProgram(input), PI_ITEM).toString();
}

/** A closed range of integer location IDs, `[low, high]`. */
export type Interval = [bigint, bigint];

/** Keep only the IDs between `low` and `high`; `null` leaves that side open. */
function clipInterval([from, to]: Interval, low: bigint | null, high: bigint | null): Interval {
  const clippedLow = low !== null && from < low ? low : from;
  const clippedHigh = high !== null && to > high ? high : to;
  return [clippedLow, clippedHigh];
}

/** Sort ranges and fuse any that overlap or touch, dropping empty ones. */
function mergeIntervals(intervals: Interval[]): Interval[] {
  const sorted = [...intervals].sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
  const merged: Interval[] = [];

  for (const [low, high] of sorted) {
    if (low > high) continue;
    const last = merged[merged.length - 1];
    if (last !== undefined && low <= last[1] + 1n) {
      if (high > last[1]) last[1] = high;
      continue;
    }
    merged.push([low, high]);
  }

  return merged;
}

/**
 * Undo one instruction: every location ID whose step lands in `intervals`.
 *
 * Without a guard both forms are one-to-one, so each range is just shifted or
 * reflected. With a guard an output `y` has two candidate inputs: the guarded
 * `y - value` (or `value - y`) and the untouched `y` itself. Both are kept
 * whenever their guard allows them, which is how one output can come from a
 * whole stretch of IDs.
 */
function inverseStep(instruction: Instruction, intervals: Interval[]): Interval[] {
  const { kind, value, condition } = instruction;
  const next: Interval[] = [];

  for (const interval of intervals) {
    const [low, high] = interval;
    if (condition === null) {
      next.push(kind === "add" ? [low - value, high - value] : [value - high, value - low]);
      continue;
    }

    const less = condition.comparison === "less";
    const limit = condition.value;
    // Inputs that reach `interval` through the guarded branch.
    const guarded: Interval = kind === "add" ? [low - value, high - value] : [value - high, value - low];
    next.push(less ? clipInterval(guarded, null, limit - 1n) : clipInterval(guarded, limit + 1n, null));
    // Inputs that reach `interval` untouched because their guard failed.
    next.push(less ? clipInterval(interval, limit, null) : clipInterval(interval, null, limit));
  }

  return mergeIntervals(next);
}

/**
 * Every integer location ID the software turns into `target`, as sorted
 * disjoint ranges. The walk goes bottom-up: each step's preimages are found
 * from the next step's, and a guard can at most double the range count.
 */
export function preimageIntervals(program: Instruction[], target: bigint): Interval[] {
  let intervals: Interval[] = [[target, target]];

  for (let index = program.length - 1; index >= 0; index -= 1) {
    intervals = inverseStep(program[index], intervals);
  }

  return intervals;
}

/** How many integer location IDs the software turns into `target`. */
export function countPreimages(program: Instruction[], target: bigint): bigint {
  let count = 0n;
  for (const [low, high] of preimageIntervals(program, target)) count += high - low + 1n;
  return count;
}

/**
 * Part 2: how many location IDs produce the item number of the hard copy of pi
 * (2026). Returned as a string for consistency with the other big counts.
 */
export function part2(input: string): string {
  return countPreimages(parseProgram(input), PI_ITEM).toString();
}
