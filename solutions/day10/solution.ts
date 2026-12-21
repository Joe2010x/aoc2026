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

/** Broadcast instruction letters, in the same order as `STEPS`. */
const BROADCAST_NAMES = "UDLR";

/**
 * One robot's private corridor: every cell it can ever reach, the four
 * broadcasts as transitions and the shelters among those cells. Broadcast
 * instructions are shared by the whole group, so each robot is its own
 * deterministic automaton.
 */
export interface RobotAutomaton {
  /** Number of cells this robot can stand on. */
  size: number;
  /** `transitions[cell][move]`: where the robot ends up (move order = `STEPS`). */
  transitions: number[][];
  /** `predecessors[cell][move]`: every cell one broadcast sends into `cell`. */
  predecessors: number[][][];
  /** Local cell indexes of the shelters this robot can reach. */
  shelters: number[];
  /** Grid position (`"row,col"`) when the local cell is a shelter, else null. */
  shelterCellAt: (string | null)[];
}

/** Build the movement automaton of every robot in a region. */
export function robotAutomata(region: Region): RobotAutomaton[] {
  const { grid, robots } = region;
  const height = grid.length;
  const width = grid[0].length;

  return robots.map((start) => {
    const startCell = start.row * width + start.col;
    const order = [startCell];
    const localAt = new Map<number, number>([[startCell, 0]]);

    for (let head = 0; head < order.length; head += 1) {
      const row = Math.floor(order[head] / width);
      const col = order[head] % width;
      for (const step of STEPS) {
        const nr = row + step.row;
        const nc = col + step.col;
        if (nr < 0 || nr >= height || nc < 0 || nc >= width) continue;
        if (grid[nr][nc] === "#") continue;
        const cell = nr * width + nc;
        if (localAt.has(cell)) continue;
        localAt.set(cell, order.length);
        order.push(cell);
      }
    }

    const transitions = order.map((cell) => {
      const row = Math.floor(cell / width);
      const col = cell % width;
      return STEPS.map((step) => {
        const nr = row + step.row;
        const nc = col + step.col;
        if (nr < 0 || nr >= height || nc < 0 || nc >= width) return localAt.get(cell) as number;
        const local = localAt.get(nr * width + nc);
        return local === undefined ? (localAt.get(cell) as number) : local;
      });
    });

    const predecessors: number[][][] = order.map(() => STEPS.map(() => []));
    for (let cell = 0; cell < order.length; cell += 1) {
      for (let move = 0; move < STEPS.length; move += 1) {
        predecessors[transitions[cell][move]][move].push(cell);
      }
    }

    const shelterCellAt = order.map((cell) => {
      const row = Math.floor(cell / width);
      const col = cell % width;
      return grid[row][col] === "S" ? `${row},${col}` : null;
    });
    const shelters: number[] = [];
    shelterCellAt.forEach((shelter, local) => {
      if (shelter !== null) shelters.push(local);
    });

    return { size: order.length, transitions, predecessors, shelters, shelterCellAt };
  });
}

/** Every subset of `size` robot indexes out of `count`, in order. */
function robotSubsets(count: number, size: number): number[][] {
  const subsets: number[][] = [];
  const chosen: number[] = [];
  const extend = (start: number) => {
    if (chosen.length === size) {
      subsets.push([...chosen]);
      return;
    }
    for (let index = start; index <= count - (size - chosen.length); index += 1) {
      chosen.push(index);
      extend(index + 1);
      chosen.pop();
    }
  };
  extend(0);
  return subsets;
}

/** A pattern database: exact broadcast distance for every state of a robot subset. */
interface PatternDatabase {
  /** Robot indexes covered by this database. */
  indices: number[];
  /** Mixed-radix weights used to encode a joint state of the subset. */
  multipliers: number[];
  /** Fewest broadcasts to a goal, or `-1` when the subset cannot get there. */
  distance: number[];
}

/**
 * Exact fewest broadcasts from every joint state of a robot subset to a state
 * where those robots occupy distinct shelters. Built by a backward breadth-first
 * search: every broadcast has at most two predecessors per robot (stay put, or
 * step in from the opposite side), so the preimages stay small.
 */
function patternDatabase(automata: RobotAutomaton[], indices: number[]): PatternDatabase {
  const multipliers: number[] = [];
  let total = 1;
  for (const robot of indices) {
    multipliers.push(total);
    total *= automata[robot].size;
  }

  const distance = new Array<number>(total).fill(-1);
  const queue: number[] = [];

  // Seed with every way this subset's robots can sit in distinct shelters.
  const position = new Array<number>(indices.length).fill(0);
  const usedCells = new Set<string>();
  const seed = (slot: number) => {
    if (slot === indices.length) {
      let key = 0;
      for (let j = 0; j < indices.length; j += 1) key += position[j] * multipliers[j];
      distance[key] = 0;
      queue.push(key);
      return;
    }
    const automaton = automata[indices[slot]];
    for (const shelter of automaton.shelters) {
      const cell = automaton.shelterCellAt[shelter] as string;
      if (usedCells.has(cell)) continue;
      usedCells.add(cell);
      position[slot] = shelter;
      seed(slot + 1);
      usedCells.delete(cell);
    }
  };
  seed(0);

  const cells = new Array<number>(indices.length).fill(0);
  for (let head = 0; head < queue.length; head += 1) {
    const key = queue[head];
    let rest = key;
    for (let j = 0; j < indices.length; j += 1) {
      const size = automata[indices[j]].size;
      cells[j] = rest % size;
      rest = (rest - cells[j]) / size;
    }
    const nextDistance = distance[key] + 1;
    for (let move = 0; move < STEPS.length; move += 1) {
      const lists = indices.map((robot, j) => automata[robot].predecessors[cells[j]][move]);
      if (lists.some((list) => list.length === 0)) continue;
      const counters = new Array<number>(indices.length).fill(0);
      for (;;) {
        let predecessor = 0;
        for (let j = 0; j < indices.length; j += 1) {
          predecessor += lists[j][counters[j]] * multipliers[j];
        }
        if (distance[predecessor] < 0) {
          distance[predecessor] = nextDistance;
          queue.push(predecessor);
        }
        let slot = indices.length - 1;
        while (slot >= 0) {
          counters[slot] += 1;
          if (counters[slot] < lists[slot].length) break;
          counters[slot] = 0;
          slot -= 1;
        }
        if (slot < 0) break;
      }
    }
  }

  return { indices, multipliers, distance };
}

/** A minimum broadcast sequence for one region. */
export interface BroadcastPlan {
  /** The instructions to broadcast, e.g. `"RRDD"`. */
  instructions: string;
  /** How many instructions the plan uses. */
  steps: number;
}

/** Walk the search parents back to the start and spell out the broadcasts. */
function rebuildPlan(parent: Map<number, number>, goalKey: number): string {
  const moves: string[] = [];
  let key = goalKey;
  while (key !== 0) {
    const link = parent.get(key);
    if (link === undefined) throw new Error("the broadcast search lost its trail");
    moves.push(BROADCAST_NAMES[link % 4]);
    key = (link - (link % 4)) / 4;
  }
  return moves.reverse().join("");
}

/**
 * Fewest broadcast instructions that park every robot of a region in a shelter.
 */
export function broadcastInstructions(region: Region): number {
  return broadcastPlan(region).steps;
}

/**
 * Apply a broadcast sequence to a region: every robot follows each instruction
 * it can, including leaving a shelter again when the next tile is open.
 */
export function simulateBroadcast(region: Region, instructions: string): Cell[] {
  const { grid } = region;
  const height = grid.length;
  const width = grid[0].length;
  const positions = region.robots.map((robot) => ({ row: robot.row, col: robot.col }));

  for (const instruction of instructions) {
    const move = BROADCAST_NAMES.indexOf(instruction);
    if (move < 0) throw new Error(`unknown broadcast instruction ${JSON.stringify(instruction)}`);
    for (const position of positions) {
      const row = position.row + STEPS[move].row;
      const col = position.col + STEPS[move].col;
      if (row < 0 || row >= height || col < 0 || col >= width) continue;
      if (grid[row][col] === "#") continue;
      position.row = row;
      position.col = col;
    }
  }

  return positions;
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

/**
 * Minimum broadcast sequence that parks every robot of a region in a shelter.
 *
 * An A* search over the joint state of the whole group. Its heuristic takes the
 * largest of the exact distances of every robot triple (pattern databases):
 * each triple's distance is a lower bound on the full answer, and a maximum of
 * consistent bounds is itself consistent, so the first goal popped is optimal.
 */
export function broadcastPlan(region: Region): BroadcastPlan {
  const automata = robotAutomata(region);
  const robots = automata.length;
  automata.forEach((automaton, index) => {
    if (automaton.shelters.length === 0) throw new Error(`robot ${index} cannot reach any shelter`);
  });

  const multipliers: number[] = [];
  let total = 1;
  for (const automaton of automata) {
    multipliers.push(total);
    total *= automaton.size;
  }
  if (total * 4 > Number.MAX_SAFE_INTEGER) {
    throw new Error("the joint robot state space is too large to search");
  }

  // Up to three robots the exact full distance table is already cheap; larger
  // groups use every triple as its pattern.
  const patternSize = Math.min(robots, 3);
  const subsets =
    robots <= patternSize
      ? [automata.map((_, index) => index)]
      : robotSubsets(robots, patternSize);
  const databases = subsets.map((indices) => patternDatabase(automata, indices));

  const digits = new Array<number>(robots).fill(0);
  const decode = (key: number, into: number[]) => {
    let rest = key;
    for (let index = 0; index < robots; index += 1) {
      into[index] = rest % automata[index].size;
      rest = (rest - into[index]) / automata[index].size;
    }
  };
  const heuristic = (key: number): number => {
    decode(key, digits);
    let best = 0;
    for (const database of databases) {
      let patternKey = 0;
      for (let slot = 0; slot < database.indices.length; slot += 1) {
        patternKey += digits[database.indices[slot]] * database.multipliers[slot];
      }
      const value = database.distance[patternKey];
      if (value < 0) return -1;
      if (value > best) best = value;
    }
    return best;
  };
  const isGoal = (state: number[]): boolean => {
    const used = new Set<string>();
    for (let index = 0; index < robots; index += 1) {
      const cell = automata[index].shelterCellAt[state[index]];
      if (cell === null || used.has(cell)) return false;
      used.add(cell);
    }
    return true;
  };

  const startKey = 0; // every automaton numbers its robot's own start cell 0
  const startState = new Array<number>(robots).fill(0);
  if (isGoal(startState)) return { instructions: "", steps: 0 };
  const startBound = heuristic(startKey);
  if (startBound < 0) throw new Error("no broadcast sequence parks every robot in a shelter");

  // Binary heap of `[estimated total, estimate left, state]`, smallest first.
  type HeapEntry = [number, number, number];
  const heap: HeapEntry[] = [];
  const orderedBefore = (a: HeapEntry, b: HeapEntry) =>
    a[0] !== b[0] ? a[0] < b[0] : a[1] < b[1];
  const push = (entry: HeapEntry) => {
    heap.push(entry);
    let index = heap.length - 1;
    while (index > 0) {
      const parent = (index - 1) >> 1;
      if (!orderedBefore(heap[index], heap[parent])) break;
      [heap[index], heap[parent]] = [heap[parent], heap[index]];
      index = parent;
    }
  };
  const pop = (): HeapEntry => {
    const top = heap[0];
    const last = heap[heap.length - 1];
    heap.pop();
    if (heap.length > 0) {
      let index = 0;
      for (;;) {
        const left = 2 * index + 1;
        if (left >= heap.length) break;
        const right = left + 1;
        const child = right < heap.length && orderedBefore(heap[right], heap[left]) ? right : left;
        if (!orderedBefore(heap[child], last)) break;
        heap[index] = heap[child];
        index = child;
      }
      heap[index] = last;
    }
    return top;
  };

  const best = new Map<number, number>();
  const parent = new Map<number, number>();
  const closed = new Set<number>();
  push([startBound, startBound, startKey]);
  best.set(startKey, 0);

  const state = new Array<number>(robots).fill(0);
  while (heap.length > 0) {
    const [estimate, bound, key] = pop();
    if (closed.has(key)) continue;
    closed.add(key);
    const steps = estimate - bound;
    decode(key, state);
    if (isGoal(state)) return { instructions: rebuildPlan(parent, key), steps };

    for (let move = 0; move < STEPS.length; move += 1) {
      let nextKey = 0;
      let moved = false;
      for (let index = 0; index < robots; index += 1) {
        const next = automata[index].transitions[state[index]][move];
        if (next !== state[index]) moved = true;
        nextKey += next * multipliers[index];
      }
      if (!moved || closed.has(nextKey)) continue;
      const nextSteps = steps + 1;
      const known = best.get(nextKey);
      if (known !== undefined && known <= nextSteps) continue;
      const nextBound = heuristic(nextKey);
      if (nextBound < 0) continue;
      best.set(nextKey, nextSteps);
      parent.set(nextKey, key * 4 + move);
      push([nextSteps + nextBound, nextBound, nextKey]);
    }
  }

  throw new Error("no broadcast sequence parks every robot in a shelter");
}

/**
 * Part 2: the product of every region's fewest broadcast instructions, returned
 * as a decimal string so huge products keep every digit.
 */
export function part2(input: string): string {
  let product = 1n;
  for (const region of parseRegions(input)) {
    product *= BigInt(broadcastInstructions(region));
  }
  return product.toString();
}
