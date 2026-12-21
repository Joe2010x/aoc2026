import { normalize } from "../../lib/aoc.ts";

export const meta = {
  day: 12,
  title: "Unfathomable Workshop",
  url: "https://adventofcode.com/2026/day/12",
};

/** Recursive expansions part 1 performs before the final mundane deployment. */
export const RECURSIVE_EXPANSIONS = 8;

/** The whole workshop starts as a single deployment of this room. */
export const ROOT_ROOM = "T";

/** One side of a square room. */
export type Side = "L" | "R" | "T" | "B";

const SIDES: readonly Side[] = ["L", "R", "T", "B"];

/** One kind of room: its recursive template and its mundane shape. */
export interface RoomType {
  name: string;
  /** Square grid of room names, used when the room is deployed in recursive mode. */
  recursive: string[];
  /** Square grid of `#` walls and `.` floors, used in mundane mode. */
  mundane: string[];
}

/** A tile inside a grid. */
export interface Cell {
  row: number;
  col: number;
}

/** The single opening on each of a mundane room's four outer walls. */
export interface Doorways {
  L: Cell;
  R: Cell;
  T: Cell;
  B: Cell;
}

/** Reject grids that are not non-empty squares. */
function requireSquare(rows: string[], what: string): void {
  if (rows.length === 0) throw new Error(`${what} is empty`);
  rows.forEach((row, index) => {
    if (row.length !== rows.length) {
      throw new Error(`${what} row ${index} has ${row.length} tiles, expected ${rows.length}`);
    }
  });
}

/** Locate the one doorway on each outer wall of a mundane room. */
export function findDoorways(mundane: string[], name = "room"): Doorways {
  const size = mundane.length;
  const indexes = [...Array(size).keys()];

  const wall = (what: string, cells: Cell[]): Cell => {
    const openings = cells.filter(({ row, col }) => mundane[row][col] === ".");
    if (openings.length !== 1) {
      throw new Error(`${name} has ${openings.length} doorways on its ${what} wall, expected 1`);
    }
    return openings[0];
  };

  return {
    L: wall("left", indexes.map((row) => ({ row, col: 0 }))),
    R: wall("right", indexes.map((row) => ({ row, col: size - 1 }))),
    T: wall("top", indexes.map((col) => ({ row: 0, col }))),
    B: wall("bottom", indexes.map((col) => ({ row: size - 1, col }))),
  };
}

/**
 * Every mundane room must line up with its neighbours: the same room sizes and
 * the same doorway offsets on both sides of every wall, so that adjacent
 * openings really form a doorway. A schematic that would need a different
 * geometry is rejected instead of silently mis-measured.
 */
function validateAlignment(rooms: Map<string, RoomType>): void {
  const recursiveSizes = new Set<number>();
  const mundaneSizes = new Set<number>();
  const sideDoorRows = new Set<number>();
  const endDoorCols = new Set<number>();

  for (const room of rooms.values()) {
    recursiveSizes.add(room.recursive.length);
    mundaneSizes.add(room.mundane.length);
    const doors = findDoorways(room.mundane, `room "${room.name}"`);
    sideDoorRows.add(doors.L.row).add(doors.R.row);
    endDoorCols.add(doors.T.col).add(doors.B.col);
  }

  if (recursiveSizes.size > 1) {
    throw new Error(`unsupported schematic: recursive diagrams have different sizes (${[...recursiveSizes].join(", ")})`);
  }
  if (mundaneSizes.size > 1) {
    throw new Error(`unsupported schematic: mundane diagrams have different sizes (${[...mundaneSizes].join(", ")})`);
  }
  if (sideDoorRows.size > 1) {
    throw new Error("unsupported schematic: left and right doorways do not line up across rooms");
  }
  if (endDoorCols.size > 1) {
    throw new Error("unsupported schematic: top and bottom doorways do not line up across rooms");
  }
}

/**
 * Parse the schematic into room types.
 *
 * Each room is a `Room "x":` header followed by two square diagrams separated
 * by blank lines: the recursive template (a grid of room names) and the mundane
 * shape (a grid of `#` and `.`).
 */
export function parseSchematic(input: string): Map<string, RoomType> {
  const rooms = new Map<string, RoomType>();
  let pending: { name: string; diagrams: string[][] } | null = null;

  const finishRoom = (): void => {
    if (!pending) return;
    if (pending.diagrams.length !== 2) {
      throw new Error(`room "${pending.name}" needs exactly two diagrams, got ${pending.diagrams.length}`);
    }
    const [recursive, mundane] = pending.diagrams;
    requireSquare(recursive, `recursive diagram of room "${pending.name}"`);
    requireSquare(mundane, `mundane diagram of room "${pending.name}"`);
    for (const row of mundane) {
      for (const tile of row) {
        if (tile !== "#" && tile !== ".") {
          throw new Error(`room "${pending.name}" has a mundane tile ${JSON.stringify(tile)}, expected # or .`);
        }
      }
    }
    rooms.set(pending.name, { name: pending.name, recursive, mundane });
    pending = null;
  };

  for (const block of normalize(input).split(/\n\s*\n/)) {
    const lines = block.split("\n").filter((line) => line.length > 0);
    if (lines.length === 0) continue;

    const header = /^Room "(.)":$/.exec(lines[0].trim());
    if (header) {
      finishRoom();
      pending = { name: header[1], diagrams: lines.length > 1 ? [lines.slice(1)] : [] };
      continue;
    }

    if (!pending) throw new Error(`a diagram appears before any Room header: ${JSON.stringify(lines[0])}`);
    pending.diagrams.push(lines);
  }
  finishRoom();

  if (rooms.size === 0) throw new Error("the schematic defines no rooms");
  for (const room of rooms.values()) {
    for (const row of room.recursive) {
      for (const name of row) {
        if (!rooms.has(name)) {
          throw new Error(`room "${room.name}" deploys unknown room ${JSON.stringify(name)}`);
        }
      }
    }
  }

  validateAlignment(rooms);
  return rooms;
}

/**
 * Summary of any square block of rooms: the fewest steps between every pair of
 * its outer sides, minimised over all the doorways along those sides.
 */
export type BlockSummary = Record<Side, Record<Side, number>>;

/** 0 on the diagonal, `Infinity` everywhere else (no connection yet). */
function emptySummary(): BlockSummary {
  const summary = {} as BlockSummary;
  for (const from of SIDES) {
    summary[from] = {} as Record<Side, number>;
    for (const to of SIDES) summary[from][to] = from === to ? 0 : Infinity;
  }
  return summary;
}

/** The four moves through a mundane room. */
const STEPS: readonly [number, number][] = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
];

/**
 * Summary of a single mundane room: the fewest steps inside it between each
 * pair of its four doorways (a breadth-first search from every doorway).
 */
export function mundaneSummary(room: RoomType): BlockSummary {
  const { mundane } = room;
  const size = mundane.length;
  const doors = findDoorways(mundane, `room "${room.name}"`);
  const summary = emptySummary();

  for (const from of SIDES) {
    const source = doors[from];
    const start = source.row * size + source.col;
    const distance = new Map<number, number>([[start, 0]]);
    let frontier = [start];

    for (let steps = 0; frontier.length > 0; steps += 1) {
      const next: number[] = [];
      for (const cell of frontier) {
        const row = Math.floor(cell / size);
        const col = cell % size;
        for (const [dr, dc] of STEPS) {
          const nr = row + dr;
          const nc = col + dc;
          if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue;
          if (mundane[nr][nc] === "#") continue;
          const key = nr * size + nc;
          if (distance.has(key)) continue;
          distance.set(key, steps + 1);
          next.push(key);
        }
      }
      frontier = next;
    }

    for (const to of SIDES) {
      const target = doors[to];
      const steps = distance.get(target.row * size + target.col);
      if (steps !== undefined) summary[from][to] = steps;
    }
  }

  return summary;
}

/** Multi-seed Dijkstra on a small undirected graph given as adjacency lists. */
function dijkstra(adjacency: [number, number][][], seeds: number[]): number[] {
  const distance = new Array<number>(adjacency.length).fill(Infinity);
  const settled = new Array<boolean>(adjacency.length).fill(false);
  for (const seed of seeds) distance[seed] = 0;

  for (;;) {
    let node = -1;
    let best = Infinity;
    for (let index = 0; index < distance.length; index += 1) {
      if (!settled[index] && distance[index] < best) {
        best = distance[index];
        node = index;
      }
    }
    if (node === -1) break;
    settled[node] = true;
    for (const [next, weight] of adjacency[node]) {
      if (best + weight < distance[next]) distance[next] = best + weight;
    }
  }

  return distance;
}

/**
 * Summarise the block made by deploying `room` in recursive mode and filling
 * every cell with a block already summarised in `children`.
 *
 * Every cell contributes four terminals (its sides): inside a cell the sides
 * are joined by the child summary's distance, and neighbouring cells are joined
 * by the single step through their shared doorway. Four Dijkstras over that
 * tiny graph (4 nodes per cell) then read off the parent's side-to-side
 * distances — the reason a 9,765,625 x 9,765,625 map stays cheap.
 */
export function composeBlock(room: RoomType, children: Map<string, BlockSummary>): BlockSummary {
  const grid = room.recursive;
  const size = grid.length;
  const sides = SIDES.length;
  const nodeCount = size * size * sides;
  const node = (row: number, col: number, side: number): number => (row * size + col) * sides + side;

  const adjacency: [number, number][][] = Array.from({ length: nodeCount }, () => []);
  const connect = (a: number, b: number, weight: number): void => {
    adjacency[a].push([b, weight]);
    adjacency[b].push([a, weight]);
  };

  for (let row = 0; row < size; row += 1) {
    for (let col = 0; col < size; col += 1) {
      const child = children.get(grid[row][col]);
      if (!child) throw new Error(`no summary for room "${grid[row][col]}"`);

      for (let a = 0; a < sides; a += 1) {
        for (let b = a + 1; b < sides; b += 1) {
          const weight = child[SIDES[a]][SIDES[b]];
          if (Number.isFinite(weight)) connect(node(row, col, a), node(row, col, b), weight);
        }
      }
      // The right side of this cell opens straight into the next cell's left
      // side, and likewise downwards; either move is one step.
      if (col + 1 < size) connect(node(row, col, 1), node(row, col + 1, 0), 1);
      if (row + 1 < size) connect(node(row, col, 3), node(row + 1, col, 2), 1);
    }
  }

  /** Terminal node of outer wall `side`, at `offset` cells along that wall. */
  const boundaryNode = (side: number, offset: number): number => {
    if (side === 0) return node(offset, 0, 0);
    if (side === 1) return node(offset, size - 1, 1);
    if (side === 2) return node(0, offset, 2);
    return node(size - 1, offset, 3);
  };

  const summary = emptySummary();
  for (let from = 0; from < sides; from += 1) {
    const seeds: number[] = [];
    for (let offset = 0; offset < size; offset += 1) seeds.push(boundaryNode(from, offset));
    const distance = dijkstra(adjacency, seeds);

    for (let to = 0; to < sides; to += 1) {
      let best = Infinity;
      for (let offset = 0; offset < size; offset += 1) {
        const value = distance[boundaryNode(to, offset)];
        if (value < best) best = value;
      }
      summary[SIDES[from]][SIDES[to]] = best;
    }
  }

  return summary;
}

/**
 * Fewest steps from any empty tile in the leftmost column to any empty tile in
 * the rightmost column after `expansions` recursive expansions of room T and
 * the final mundane deployment.
 *
 * Instead of materialising the grid, the summaries are composed: the first pass
 * deploys T's recursive diagram, and every further pass swaps each cell for
 * that room's own recursive diagram, exactly as the puzzle's expansion does.
 * Only the final `L -> R` distance of room T matters. (On the example this
 * yields the documented 40 steps before any expansion and 19,472,200 after
 * eight.)
 */
export function shortestPath(input: string, expansions = RECURSIVE_EXPANSIONS): number {
  const rooms = parseSchematic(input);

  let summaries = new Map<string, BlockSummary>();
  for (const room of rooms.values()) summaries.set(room.name, mundaneSummary(room));

  for (let pass = 0; pass <= expansions; pass += 1) {
    const next = new Map<string, BlockSummary>();
    for (const room of rooms.values()) next.set(room.name, composeBlock(room, summaries));
    summaries = next;
  }

  const root = summaries.get(ROOT_ROOM);
  if (!root) throw new Error(`the schematic has no room "${ROOT_ROOM}" to start from`);
  const answer = root.L.R;
  if (!Number.isFinite(answer)) {
    throw new Error("the receiving department cannot be reached from the front door");
  }
  return answer;
}

/**
 * Part 1: the fewest steps across the workshop after eight recursive expansions.
 *
 * Day 12 is the final puzzle of the 2026 calendar and has no second part: the
 * site awards the day's second star once this one is solved and every day is
 * complete (recorded as `bonusStars` in `meta.json`).
 */
export function part1(input: string): number {
  return shortestPath(input);
}
