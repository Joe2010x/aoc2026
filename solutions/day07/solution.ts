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

/**
 * Solve the location instructions as a linear system, returning every coordinate
 * that is uniquely determined.
 *
 * Greedy propagation (`solveLocations`) can stall on a cyclic "between" even when
 * the instructions fully determine the layout (a location waiting for two
 * endpoints that each wait on it). Day 7 part 2 needs the X, which sits inside
 * such a cycle, so we solve the equations directly instead. Each instruction is
 * a linear equation in a location's (x, y):
 *
 *   - "A is at c"          -> A = c
 *   - "A is d from B"      -> A = B + d
 *   - "A is between B and C" -> 2A = B + C
 */
export function solveLinearSystem(input: string): Map<string, Coord> {
  const instructions = parseInstructions(input);

  const names = new Set<string>();
  for (const i of instructions) {
    names.add(i.name);
    if (i.kind === "offset") {
      names.add(i.base);
    } else if (i.kind === "between") {
      names.add(i.a);
      names.add(i.b);
    }
  }
  const index = new Map<string, number>();
  let varCount = 0;
  for (const name of names) index.set(name, varCount++);
  const columns = varCount;
  const rows = instructions.length;

  // Augmented matrix: coefficients in columns 0..columns-1, the x and y
  // constants in the last two columns. The coefficient part is shared by the x
  // and y systems, so one elimination solves both.
  const width = columns + 2;
  const A: number[][] = [];
  for (const i of instructions) {
    const row = new Array<number>(width).fill(0);
    if (i.kind === "absolute") {
      row[index.get(i.name) as number] = 1;
      row[columns] = i.at.x;
      row[columns + 1] = i.at.y;
    } else if (i.kind === "offset") {
      row[index.get(i.name) as number] = 1;
      row[index.get(i.base) as number] -= 1;
      row[columns] = i.delta.x;
      row[columns + 1] = i.delta.y;
    } else {
      row[index.get(i.name) as number] = 2;
      row[index.get(i.a) as number] -= 1;
      row[index.get(i.b) as number] -= 1;
    }
    A.push(row);
  }

  // Gaussian elimination with partial pivoting, tracking the pivot row per column.
  const pivotOfColumn = new Array<number>(columns).fill(-1);
  let rank = 0;
  for (let col = 0; col < columns; col += 1) {
    let pivot = -1;
    for (let r = rank; r < rows; r += 1) {
      if (Math.abs(A[r][col]) > 1e-9) {
        pivot = r;
        break;
      }
    }
    if (pivot === -1) continue;
    [A[rank], A[pivot]] = [A[pivot], A[rank]];

    const factor = A[rank][col];
    for (let c = col; c < width; c += 1) A[rank][c] /= factor;
    for (let r = 0; r < rows; r += 1) {
      if (r === rank) continue;
      const multiple = A[r][col];
      if (Math.abs(multiple) < 1e-12) continue;
      for (let c = col; c < width; c += 1) A[r][c] -= multiple * A[rank][c];
    }
    pivotOfColumn[col] = rank;
    rank += 1;
  }

  // Reject contradictory instructions (a zero row with a nonzero constant).
  for (let r = rank; r < rows; r += 1) {
    let allZero = true;
    for (let c = 0; c < columns; c += 1) {
      if (Math.abs(A[r][c]) > 1e-12) {
        allZero = false;
        break;
      }
    }
    if (allZero && (Math.abs(A[r][columns]) > 1e-9 || Math.abs(A[r][columns + 1]) > 1e-9)) {
      throw new Error("location instructions are contradictory");
    }
  }

  // Back-substitute the pivoted values (highest column first).
  const valueX = new Array<number>(columns).fill(NaN);
  const valueY = new Array<number>(columns).fill(NaN);
  for (let col = columns - 1; col >= 0; col -= 1) {
    const r = pivotOfColumn[col];
    if (r === -1) continue;
    let x = A[r][columns];
    let y = A[r][columns + 1];
    for (let c = col + 1; c < columns; c += 1) {
      const coef = A[r][c];
      if (coef !== 0) {
        x -= coef * valueX[c];
        y -= coef * valueY[c];
      }
    }
    valueX[col] = x;
    valueY[col] = y;
  }

  const result = new Map<string, Coord>();
  for (const [name, i] of index) {
    const x = valueX[i];
    const y = valueY[i];
    if (Number.isFinite(x) && Number.isFinite(y)) {
      result.set(name, { x, y });
    }
  }
  return result;
}

/** Part 1: the coordinates of the SHOVEL, formatted like `x,y`. */
export function part1(input: string): string {
  return coordOf(solveLocations(parseInstructions(input)), "SHOVEL");
}

/** Part 2: the coordinates of the X (the quantum-uncertainty barrel is buried there). */
export function part2(input: string): string {
  return coordOf(solveLinearSystem(input), "X");
}
