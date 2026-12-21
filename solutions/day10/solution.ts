import { normalize } from "../../lib/aoc.ts";

export const meta = {
  day: 10,
  title: "Icy Expanse",
  url: "https://adventofcode.com/2026/day/10",
};

/** A cell of a region map. */
export interface Cell {
  row: number;
  col: number;
}

/** One group of robots together with the map of the area it manages. */
export interface Region {
  /** The map rows as given, where `.` and `@` are paths, `S` shelters, `#` crystals. */
  grid: string[];
  robots: Cell[];
  shelters: Cell[];
}

/** The four moves an instruction can give a robot. */
const STEPS: readonly Cell[] = [
  { row: -1, col: 0 },
  { row: 1, col: 0 },
  { row: 0, col: -1 },
  { row: 0, col: 1 },
];

/**
 * Split the input into regions (separated by blank lines) and locate every
 * robot (`@`) and shelter (`S`). Trailing whitespace-only lines are ignored.
 */
export function parseRegions(input: string): Region[] {
  const regions: Region[] = [];

  for (const block of normalize(input).split(/\n\s*\n/)) {
    const grid = block.split("\n").filter((row) => row.trim().length > 0);
    if (grid.length === 0) continue;

    const width = grid[0].length;
    const robots: Cell[] = [];
    const shelters: Cell[] = [];

    grid.forEach((row, r) => {
      if (row.length !== width) {
        throw new Error(`region row ${r} has ${row.length} tiles, expected ${width}`);
      }
      [...row].forEach((tile, c) => {
        if (tile === "@") robots.push({ row: r, col: c });
        else if (tile === "S") shelters.push({ row: r, col: c });
        else if (tile !== "." && tile !== "#") {
          throw new Error(`unknown region tile ${JSON.stringify(tile)}`);
        }
      });
    });

    if (robots.length === 0) throw new Error("a region has no robots");
    if (shelters.length === 0) throw new Error("a region has no shelters");
    regions.push({ grid, robots, shelters });
  }

  if (regions.length === 0) throw new Error("the map has no regions");
  return regions;
}

/**
 * Fewest steps from one robot's start to every shelter, in shelter order.
 *
 * A plain breadth-first search over paths (`@` and `.`) and shelters (`S`);
 * crystals (`#`) and the outside of the map are walls. Unreachable shelters
 * keep `Infinity`.
 */
export function shelterDistances(region: Region, robotIndex: number): number[] {
  const { grid, robots, shelters } = region;
  const height = grid.length;
  const width = grid[0].length;

  const shelterAt = new Map<string, number>();
  shelters.forEach((shelter, index) => shelterAt.set(`${shelter.row},${shelter.col}`, index));

  const distances = new Array<number>(shelters.length).fill(Infinity);
  const start = robots[robotIndex];
  const seen = new Set<number>([start.row * width + start.col]);
  let frontier = [start.row * width + start.col];

  for (let steps = 0; frontier.length > 0; steps += 1) {
    const next: number[] = [];
    for (const cell of frontier) {
      const row = Math.floor(cell / width);
      const col = cell % width;

      const shelter = shelterAt.get(`${row},${col}`);
      if (shelter !== undefined) distances[shelter] = steps;

      for (const step of STEPS) {
        const nr = row + step.row;
        const nc = col + step.col;
        if (nr < 0 || nr >= height || nc < 0 || nc >= width) continue;
        if (grid[nr][nc] === "#") continue;
        const key = nr * width + nc;
        if (seen.has(key)) continue;
        seen.add(key);
        next.push(key);
      }
    }
    frontier = next;
  }

  return distances;
}

/** Result of a minimum-cost assignment: the total and the column picked per row. */
export interface Assignment {
  total: number;
  columns: number[];
}

/**
 * Assign every row of `cost` to a distinct column, minimising the total cost
 * (Hungarian algorithm, O(rows^2 * cols)). `Infinity` marks an impossible pair;
 * if no perfect assignment avoids them, we throw instead of returning nonsense.
 */
export function minAssignmentCost(cost: number[][]): Assignment {
  const rows = cost.length;
  if (rows === 0) return { total: 0, columns: [] };
  const cols = cost[0].length;
  if (cols < rows) throw new Error(`cannot assign ${rows} robots to only ${cols} shelters`);

  // Potentials (u, v), the column-to-row matching (p) and the alternating-tree
  // parent pointers (way); indices are 1-based with a virtual column 0.
  const u = new Array<number>(rows + 1).fill(0);
  const v = new Array<number>(cols + 1).fill(0);
  const p = new Array<number>(cols + 1).fill(0);
  const way = new Array<number>(cols + 1).fill(0);

  for (let i = 1; i <= rows; i += 1) {
    p[0] = i;
    let j0 = 0;
    const minv = new Array<number>(cols + 1).fill(Infinity);
    const used = new Array<boolean>(cols + 1).fill(false);

    do {
      used[j0] = true;
      const i0 = p[j0];
      let delta = Infinity;
      let j1 = 0;
      for (let j = 1; j <= cols; j += 1) {
        if (used[j]) continue;
        const current = cost[i0 - 1][j - 1] - u[i0] - v[j];
        if (current < minv[j]) {
          minv[j] = current;
          way[j] = j0;
        }
        if (minv[j] < delta) {
          delta = minv[j];
          j1 = j;
        }
      }
      if (!Number.isFinite(delta)) {
        throw new Error("not enough reachable shelters for every robot");
      }
      for (let j = 0; j <= cols; j += 1) {
        if (used[j]) {
          u[p[j]] += delta;
          v[j] -= delta;
        } else {
          minv[j] -= delta;
        }
      }
      j0 = j1;
    } while (p[j0] !== 0);

    do {
      const j1 = way[j0];
      p[j0] = p[j1];
      j0 = j1;
    } while (j0 !== 0);
  }

  const columns = new Array<number>(rows).fill(-1);
  for (let j = 1; j <= cols; j += 1) {
    if (p[j] !== 0) columns[p[j] - 1] = j - 1;
  }

  let total = 0;
  for (let i = 0; i < rows; i += 1) {
    const assigned = cost[i][columns[i]];
    if (!Number.isFinite(assigned)) {
      throw new Error(`robot ${i} cannot be assigned a reachable shelter`);
    }
    total += assigned;
  }

  return { total, columns };
}

/** Fewest instructions that park every robot of a region in its own shelter. */
export function regionInstructions(region: Region): number {
  const cost = region.robots.map((_, index) => shelterDistances(region, index));
  return minAssignmentCost(cost).total;
}

/**
 * Part 1: the product of every region's fewest instructions.
 *
 * Returned as a string because a puzzle input with many regions overflows
 * `Number.MAX_SAFE_INTEGER`, and AoC wants the exact decimal digits anyway.
 */
export function part1(input: string): string {
  let product = 1n;
  for (const region of parseRegions(input)) {
    product *= BigInt(regionInstructions(region));
  }
  return product.toString();
}

/** Part 2 is unlocked as soon as part 1 is solved on adventofcode.com. */
export function part2(_input: string): string {
  throw new Error("part 2 is still locked");
}
