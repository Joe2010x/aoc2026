import { normalize } from "../../lib/aoc.ts";

export const meta = {
  day: 7,
  title: "Lava Flows",
  url: "https://adventofcode.com/2026/day/7",
};

/** A named 2D location. */
export interface Coord {
  x: number;
  y: number;
}

/** One line of the location instructions. */
export type Instruction =
  | { kind: "absolute"; name: string; at: Coord }
  | { kind: "offset"; name: string; base: string; delta: Coord }
  | { kind: "between"; name: string; a: string; b: string };

/** Parse the whole location document into typed instructions. */
export function parseInstructions(input: string): Instruction[] {
  const instructions: Instruction[] = [];

  for (const rawLine of normalize(input).split("\n")) {
    const line = rawLine.trim();
    if (line.length === 0) continue;

    let match = /^([A-Z]+) is at (-?\d+),(-?\d+)$/.exec(line);
    if (match) {
      instructions.push({
        kind: "absolute",
        name: match[1],
        at: { x: Number(match[2]), y: Number(match[3]) },
      });
      continue;
    }

    match = /^([A-Z]+) is between ([A-Z]+) and ([A-Z]+)$/.exec(line);
    if (match) {
      instructions.push({ kind: "between", name: match[1], a: match[2], b: match[3] });
      continue;
    }

    match = /^([A-Z]+) is ([+-]?\d+),([+-]?\d+) from ([A-Z]+)$/.exec(line);
    if (match) {
      instructions.push({
        kind: "offset",
        name: match[1],
        delta: { x: Number(match[2]), y: Number(match[3]) },
        base: match[4],
      });
      continue;
    }

    throw new Error(`cannot parse location instruction: ${JSON.stringify(rawLine)}`);
  }

  return instructions;
}

/**
 * Try to fill in the unknown endpoint of a single instruction.
 * Returns `true` if it learned something new.
 */
function propagate(instruction: Instruction, known: Map<string, Coord>): boolean {
  switch (instruction.kind) {
    case "absolute": {
      if (known.has(instruction.name)) return false;
      known.set(instruction.name, { ...instruction.at });
      return true;
    }
    case "offset": {
      const base = known.get(instruction.base);
      const target = known.get(instruction.name);
      if (!target && base) {
        known.set(instruction.name, { x: base.x + instruction.delta.x, y: base.y + instruction.delta.y });
        return true;
      }
      if (!base && target) {
        known.set(instruction.base, { x: target.x - instruction.delta.x, y: target.y - instruction.delta.y });
        return true;
      }
      return false;
    }
    case "between": {
      const a = known.get(instruction.a);
      const b = known.get(instruction.b);
      const middle = known.get(instruction.name);
      if (!middle && a && b) {
        known.set(instruction.name, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
        return true;
      }
      if (!a && b && middle) {
        known.set(instruction.a, { x: 2 * middle.x - b.x, y: 2 * middle.y - b.y });
        return true;
      }
      if (!b && a && middle) {
        known.set(instruction.b, { x: 2 * middle.x - a.x, y: 2 * middle.y - a.y });
        return true;
      }
      return false;
    }
  }
}

/**
 * Resolve as many locations as possible by repeatedly filling in the one
 * unknown endpoint of each instruction (in both directions), until a full pass
 * makes no progress.
 */
export function solveLocations(instructions: Instruction[]): Map<string, Coord> {
  const known = new Map<string, Coord>();
  // Seed every directly-known location first so one pass already helps a lot.
  for (const instruction of instructions) {
    if (instruction.kind === "absolute") known.set(instruction.name, { ...instruction.at });
  }

  let changed = true;
  while (changed) {
    changed = false;
    for (const instruction of instructions) {
      if (propagate(instruction, known)) changed = true;
    }
  }

  return known;
}

/** Look up a location, requiring integer coordinates (AoC wants two integers). */
export function coordOf(known: Map<string, Coord>, name: string): string {
  const coord = known.get(name);
  if (!coord) throw new Error(`could not determine the location of ${name}`);

  if (!Number.isInteger(coord.x) || !Number.isInteger(coord.y)) {
    throw new Error(`location of ${name} is not integral: ${coord.x},${coord.y}`);
  }
  return `${coord.x},${coord.y}`;
}

/** Part 1: the coordinates of the SHOVEL, formatted like `x,y`. */
export function part1(input: string): string {
  return coordOf(solveLocations(parseInstructions(input)), "SHOVEL");
}

/** Part 2 is unlocked as soon as part 1 is solved on adventofcode.com. */
export function part2(_input: string): string {
  throw new Error("part 2 is still locked");
}
