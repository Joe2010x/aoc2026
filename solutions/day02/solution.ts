import { normalize, sum } from "../../lib/aoc.ts";

export const meta = {
  day: 2,
  title: "Fulminating Farmland",
  url: "https://adventofcode.com/2026/day/2",
};

/** The waypoints repeat in this order forever, and the robot starts on the first one (red). */
export const WAYPOINT_CYCLE = "roygbv";

/** Where the robot stands (index into `WAYPOINT_CYCLE`) and how far it has travelled. */
export interface RobotState {
  position: number;
  distance: number;
}

/** `r` -> 0, `o` -> 1, ... `v` -> 5. Anything else is not a waypoint colour. */
export function waypointIndex(color: string): number {
  const index = WAYPOINT_CYCLE.indexOf(color);
  if (index === -1) throw new Error(`unknown waypoint colour: ${JSON.stringify(color)}`);
  return index;
}

/**
 * How far the robot walks to stand on the *next* waypoint of `color`.
 *
 * The robot only ever moves forwards, so asking for the waypoint it is already
 * standing on wraps all the way around the cycle (a distance of 6).
 */
export function distanceToNext(position: number, color: string): number {
  const cycle = WAYPOINT_CYCLE.length;
  const ahead = (waypointIndex(color) - position + cycle) % cycle;
  return ahead === 0 ? cycle : ahead;
}

/**
 * The program as a list of single-character instructions.
 * Whitespace (including CRLF and blank lines) is ignored, every other character
 * must be a waypoint colour.
 */
export function parseProgram(input: string): string[] {
  const program = normalize(input).replace(/\s+/g, "").split("");
  for (const instruction of program) waypointIndex(instruction);
  return program;
}

/**
 * Run the whole program, reporting where the robot ends up and how far it went.
 * `start` is the index of the waypoint the robot begins on (0 = red).
 */
export function walk(input: string, start = 0): RobotState {
  const cycle = WAYPOINT_CYCLE.length;
  let position = ((start % cycle) + cycle) % cycle;
  let distance = 0;

  for (const instruction of parseProgram(input)) {
    distance += distanceToNext(position, instruction);
    position = waypointIndex(instruction);
  }

  return { position, distance };
}

/** Part 1: total distance the program walks, starting on a red waypoint. */
export function part1(input: string): number {
  return walk(input).distance;
}

/** How many instructions of each colour the program contains. */
export function countInstructions(input: string): Map<string, number> {
  const counts = new Map<string, number>();
  for (const instruction of parseProgram(input)) {
    counts.set(instruction, (counts.get(instruction) ?? 0) + 1);
  }
  return counts;
}

/**
 * The six colours ordered by how far the robot walks to reach them from
 * `position`, furthest first.
 *
 * From a fixed waypoint the six distances are always a permutation of 1..6, so
 * two colours can never tie and the greedy choice of part 2 is unambiguous.
 */
const FARTHEST_FIRST: string[][] = Array.from({ length: WAYPOINT_CYCLE.length }, (_, position) =>
  [...WAYPOINT_CYCLE].sort((a, b) => distanceToNext(position, b) - distanceToNext(position, a)),
);

/** A program rearranged with the Elves' trick, plus the distance it travels. */
export interface RearrangedProgram {
  program: string;
  distance: number;
}

/**
 * Part 2: rearrange the instructions so that every move is as long as possible.
 *
 * The robot always spends the remaining instruction that takes it furthest.
 * That is optimal: the waypoints repeat with a fixed period, so every move's
 * distance only depends on the waypoint it starts from, and trading a long move
 * for a shorter one can never make a later move longer.
 */
export function rearrange(input: string, start = 0): RearrangedProgram {
  const cycle = WAYPOINT_CYCLE.length;
  const remaining = countInstructions(input);
  const steps = sum([...remaining.values()]);

  let position = ((start % cycle) + cycle) % cycle;
  let distance = 0;
  const instructions: string[] = [];

  for (let step = 0; step < steps; step += 1) {
    const next = FARTHEST_FIRST[position].find((color) => (remaining.get(color) ?? 0) > 0);
    if (next === undefined) {
      throw new Error(`ran out of instructions after ${step} of ${steps} steps`);
    }

    remaining.set(next, (remaining.get(next) ?? 1) - 1);
    distance += distanceToNext(position, next);
    position = waypointIndex(next);
    instructions.push(next);
  }

  return { program: instructions.join(""), distance };
}

/** Part 2: total distance of the furthest-first rearrangement, starting on red. */
export function part2(input: string): number {
  return rearrange(input).distance;
}
