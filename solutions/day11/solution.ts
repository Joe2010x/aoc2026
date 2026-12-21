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

/** Part 2 is unlocked as soon as part 1 is solved on adventofcode.com. */
export function part2(_input: string): string {
  throw new Error("part 2 is still locked");
}
