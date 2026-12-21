import { normalize } from "../../lib/aoc.ts";

export const meta = {
  day: 9,
  title: "Peaceful Parlor",
  url: "https://adventofcode.com/2026/day/9",
};

/** The four sides of a tile. */
export type Direction = "up" | "down" | "left" | "right";

/** The six trace shapes; every trace connects exactly two of its four sides. */
export type TraceShape = "|" | "-" | "F" | "7" | "L" | "J";

export const TRACE_SHAPES: readonly TraceShape[] = ["|", "-", "F", "7", "L", "J"];

/** Which two sides each trace shape connects to. */
export const SHAPE_CONNECTIONS: Record<TraceShape, readonly [Direction, Direction]> = {
  "|": ["up", "down"],
  "-": ["left", "right"],
  F: ["down", "right"],
  "7": ["down", "left"],
  L: ["up", "right"],
  J: ["up", "left"],
};

/** Microseconds each trace shape takes to print before the position factor. */
export const BASE_PRINT_TIME: Record<TraceShape, number> = {
  "|": 2,
  "-": 3,
  F: 5,
  "7": 7,
  L: 11,
  J: 13,
};

/** Where the neighbour in each direction sits, and which side faces back at us. */
const NEIGHBORS: Record<Direction, { dr: number; dc: number; opposite: Direction }> = {
  up: { dr: -1, dc: 0, opposite: "down" },
  down: { dr: 1, dc: 0, opposite: "up" },
  left: { dr: 0, dc: -1, opposite: "right" },
  right: { dr: 0, dc: 1, opposite: "left" },
};

const DIRECTIONS: readonly Direction[] = ["up", "down", "left", "right"];

/** A tile is either an obstruction or one of the six traces. */
const OBSTRUCTION = -1;

/** Bit `i` of a domain mask means `TRACE_SHAPES[i]` is still possible. */
const ALL_SHAPES_MASK = (1 << TRACE_SHAPES.length) - 1;

/** Shapes that touch a given side, as a domain mask. */
const SHAPES_TOUCHING: Record<Direction, number> = (() => {
  const masks: Record<Direction, number> = { up: 0, down: 0, left: 0, right: 0 };
  TRACE_SHAPES.forEach((shape, index) => {
    for (const side of SHAPE_CONNECTIONS[shape]) masks[side] |= 1 << index;
  });
  return masks;
})();

/** Domain mask of a single trace shape. */
function shapeMask(shape: TraceShape): number {
  return 1 << TRACE_SHAPES.indexOf(shape);
}

/** The single shape a one-bit domain mask stands for. */
function shapeOfMask(mask: number): TraceShape {
  return TRACE_SHAPES[Math.log2(mask)];
}

/** Split the sketch into rows, rejecting anything that is not a rectangular grid. */
export function parseBoard(input: string): string[] {
  const rows = normalize(input).split("\n");
  const width = rows[0].length;
  if (width === 0) throw new Error("the mainboard sketch is empty");

  rows.forEach((row, index) => {
    if (row.length !== width) {
      throw new Error(`row ${index} has ${row.length} tiles, expected ${width}`);
    }
    for (const tile of row) {
      if (tile !== "#" && tile !== "." && !TRACE_SHAPES.includes(tile as TraceShape)) {
        throw new Error(`unknown tile ${JSON.stringify(tile)} on row ${index}`);
      }
    }
  });

  return rows;
}

/** Where a domain ran out of candidates. */
type Conflict = { row: number; col: number };

/** Split a sketch into candidate domains; `#` stays an obstruction. */
function buildDomains(rows: string[]): number[][] {
  return rows.map((row) =>
    [...row].map((tile) => {
      if (tile === "#") return OBSTRUCTION;
      if (tile === ".") return ALL_SHAPES_MASK;
      return shapeMask(tile as TraceShape);
    }),
  );
}

/**
 * Narrow every candidate domain until neighbouring traces agree on whether
 * they connect to each other, returning the first cell that runs out of
 * candidates (or null when every cell keeps at least one).
 */
function propagateDomains(domains: number[][]): Conflict | null {
  const height = domains.length;
  const width = domains[0].length;

  let changed = true;
  while (changed) {
    changed = false;
    for (let r = 0; r < height; r += 1) {
      for (let c = 0; c < width; c += 1) {
        const mask = domains[r][c];
        if (mask === OBSTRUCTION) continue;

        let remaining = mask;
        for (const direction of DIRECTIONS) {
          const { dr, dc, opposite } = NEIGHBORS[direction];
          const nr = r + dr;
          const nc = c + dc;
          const outside = nr < 0 || nr >= height || nc < 0 || nc >= width;
          const neighbor = outside ? OBSTRUCTION : domains[nr][nc];

          const touching = SHAPES_TOUCHING[direction];
          if (neighbor === OBSTRUCTION) {
            // Nothing there to connect to, so the trace cannot point this way.
            remaining &= ~touching;
            continue;
          }

          const touchingBack = SHAPES_TOUCHING[opposite];
          const canConnect = (neighbor & touchingBack) !== 0;
          const mustConnect = (neighbor & ~touchingBack) === 0;
          if (!canConnect) remaining &= ~touching;
          else if (mustConnect) remaining &= touching;
        }

        if (remaining === 0) return { row: r, col: c };
        if (remaining !== mask) {
          domains[r][c] = remaining;
          changed = true;
        }
      }
    }
  }
  return null;
}

/**
 * Deduce every damaged trace whose shape is forced, using constraint propagation.
 *
 * Each damaged cell starts with all six shapes as candidates. Neighbours must
 * agree on whether they connect to each other, so a neighbour that cannot (or
 * must) touch us removes the shapes that disagree. Repeating that to a fixed
 * point leaves a cell deduced when a single candidate survives; `#` stays an
 * obstruction and anything still ambiguous stays `.`.
 *
 * Throws on a contradiction (a cell with no candidate shapes left).
 */
export function deduceShapes(input: string): string[] {
  const domains = buildDomains(parseBoard(input));
  const conflict = propagateDomains(domains);
  if (conflict) {
    throw new Error(`the sketch is contradictory at row ${conflict.row}, column ${conflict.col}`);
  }

  return domains.map((row) =>
    row
      .map((mask) => {
        if (mask === OBSTRUCTION) return "#";
        return (mask & (mask - 1)) === 0 ? shapeOfMask(mask) : ".";
      })
      .join(""),
  );
}

/** Position factor of a tile: 1 + rows above it + 1000 * columns left of it. */
export function positionFactor(row: number, col: number): number {
  return 1 + row + 1000 * col;
}

/**
 * Microseconds to print every trace drawn on a board. Obstructions and
 * still-unknown damaged traces cost nothing.
 */
function boardPrintTime(board: string[]): number {
  let total = 0;

  board.forEach((row, r) => {
    [...row].forEach((tile, c) => {
      if (tile === "#" || tile === ".") return;
      total += BASE_PRINT_TIME[tile as TraceShape] * positionFactor(r, c);
    });
  });

  return total;
}

/**
 * Microseconds to print every trace whose shape is known: the undamaged ones
 * plus the damaged ones that could be deduced. Obstructions and still-unknown
 * damaged traces cost nothing.
 */
export function printTime(input: string): number {
  return boardPrintTime(deduceShapes(input));
}

/** Part 1: print time of the mainboard after deducing every forced trace. */
export function part1(input: string): number {
  return printTime(input);
}

/** True when a domain mask still leaves a choice of shape. */
function isAmbiguous(mask: number): boolean {
  return (mask & (mask - 1)) !== 0;
}

/** How many candidate shapes a domain mask still holds. */
function candidateCount(mask: number): number {
  let count = 0;
  let rest = mask;
  while (rest !== 0) {
    rest &= rest - 1;
    count += 1;
  }
  return count;
}

/** The sides to scan so that every edge between two tiles is listed once. */
const EDGE_DIRECTIONS: readonly Direction[] = ["right", "down"];

/** How one pass of loop reasoning ended. */
type LoopStatus = "fail" | "solved" | "changed" | "stalled";

/**
 * Fill every damaged trace so that all traces form one closed loop.
 *
 * Neighbour agreement alone leaves damaged traces that could still bend either
 * way. The loop itself decides them: the connections already forced form paths
 * and cycles, so a candidate shape that would close a cycle before it covers
 * the whole board is impossible. Repeating that to a fixed point leaves either
 * the finished loop or a few genuinely open choices, which a smallest-domain
 * search tries one by one.
 *
 * Returns the repaired rows, or null when no single closed loop exists.
 */
function solveLoop(rows: string[]): string[] | null {
  const height = rows.length;
  const width = rows[0].length;
  const domains = buildDomains(rows);

  let traceCount = 0;
  for (const row of rows) {
    for (const tile of row) if (tile !== "#") traceCount += 1;
  }

  /** Where a neighbour sits, or null when it is off the board. */
  function neighbor(r: number, c: number, direction: Direction): { row: number; col: number } | null {
    const { dr, dc } = NEIGHBORS[direction];
    const nr = r + dr;
    const nc = c + dc;
    if (nr < 0 || nr >= height || nc < 0 || nc >= width) return null;
    return { row: nr, col: nc };
  }

  /** Every candidate shape touches this side, so the trace must connect. */
  function sideForced(mask: number, direction: Direction): boolean {
    return (mask & ~SHAPES_TOUCHING[direction] & ALL_SHAPES_MASK) === 0;
  }

  /** Is some cell still choosing between shapes? */
  function hasAmbiguousCell(): boolean {
    for (let r = 0; r < height; r += 1) {
      for (let c = 0; c < width; c += 1) {
        const mask = domains[r][c];
        if (mask !== OBSTRUCTION && isAmbiguous(mask)) return true;
      }
    }
    return false;
  }

  /**
   * One pass of loop reasoning: join the forced connections, reject any
   * candidate shape that would close a cycle smaller than the whole board,
   * and report whether anything is left to decide.
   */
  function applyLoopConstraints(): LoopStatus {
    const cellCount = height * width;
    const parent: number[] = [];
    const componentSize: number[] = [];
    for (let cell = 0; cell < cellCount; cell += 1) {
      parent.push(cell);
      componentSize.push(1);
    }

    const find = (cell: number): number => {
      let root = cell;
      while (parent[root] !== root) root = parent[root];
      while (parent[cell] !== root) {
        const next = parent[cell];
        parent[cell] = root;
        cell = next;
      }
      return root;
    };

    let complete = false;
    for (let r = 0; r < height; r += 1) {
      for (let c = 0; c < width; c += 1) {
        const mask = domains[r][c];
        if (mask === OBSTRUCTION) continue;
        for (const direction of EDGE_DIRECTIONS) {
          if (!sideForced(mask, direction)) continue;
          const spot = neighbor(r, c, direction);
          if (spot === null || domains[spot.row][spot.col] === OBSTRUCTION) return "fail";
          if (!sideForced(domains[spot.row][spot.col], NEIGHBORS[direction].opposite)) return "fail";

          const here = r * width + c;
          const there = spot.row * width + spot.col;
          const from = find(here);
          const to = find(there);
          if (from === to) {
            // The forced connections already close a loop; it has to be the
            // whole board, because nothing can join a closed loop later.
            if (componentSize[from] !== traceCount) return "fail";
            complete = true;
          } else if (componentSize[from] < componentSize[to]) {
            parent[from] = to;
            componentSize[to] += componentSize[from];
          } else {
            parent[to] = from;
            componentSize[from] += componentSize[to];
          }
        }
      }
    }
    if (complete) return "solved";

    /**
     * Would giving this cell this shape close a loop before the loop covers
     * the whole board? Sides already forced are part of the joined components;
     * the remaining sides are joined in a scratch union-find to see what the
     * shape would weld together.
     */
    const closesShorterLoop = (r: number, c: number, shape: TraceShape): boolean => {
      const localParent = new Map<number, number>();
      const localSize = new Map<number, number>();

      const localFind = (cell: number): number => {
        let root = cell;
        while (localParent.get(root) !== root) root = localParent.get(root) as number;
        return root;
      };
      const add = (cell: number): number => {
        const root = find(cell);
        if (!localParent.has(root)) {
          localParent.set(root, root);
          localSize.set(root, componentSize[root]);
        }
        return root;
      };

      const home = add(r * width + c);
      for (const side of SHAPE_CONNECTIONS[shape]) {
        if (sideForced(domains[r][c], side)) continue;
        const spot = neighbor(r, c, side);
        if (spot === null || domains[spot.row][spot.col] === OBSTRUCTION) return true;
        const from = localFind(home);
        const to = localFind(add(spot.row * width + spot.col));
        if (from === to) {
          if (localSize.get(from) !== traceCount) return true;
          continue;
        }
        localParent.set(to, from);
        localSize.set(from, (localSize.get(from) as number) + (localSize.get(to) as number));
      }
      return false;
    };

    let changed = false;
    for (let r = 0; r < height; r += 1) {
      for (let c = 0; c < width; c += 1) {
        const mask = domains[r][c];
        if (mask === OBSTRUCTION || !isAmbiguous(mask)) continue;

        let remaining = mask;
        for (let index = 0; index < TRACE_SHAPES.length; index += 1) {
          const bit = 1 << index;
          if ((remaining & bit) === 0) continue;
          if (closesShorterLoop(r, c, TRACE_SHAPES[index])) {
            remaining &= ~bit;
            changed = true;
          }
        }
        if (remaining === 0) return "fail";
        domains[r][c] = remaining;
      }
    }
    if (changed) return "changed";
    return hasAmbiguousCell() ? "stalled" : "solved";
  }

  /** Settle the domains, branching on the tightest cell whenever they stall. */
  function solve(): boolean {
    for (;;) {
      if (propagateDomains(domains) !== null) return false;
      const status = applyLoopConstraints();
      if (status === "fail") return false;
      if (status === "solved") return true;
      if (status === "stalled") break;
    }

    let choiceRow = -1;
    let choiceCol = -1;
    let fewest = ALL_SHAPES_MASK + 1;
    for (let r = 0; r < height; r += 1) {
      for (let c = 0; c < width; c += 1) {
        const mask = domains[r][c];
        if (mask === OBSTRUCTION || !isAmbiguous(mask)) continue;
        const count = candidateCount(mask);
        if (count < fewest) {
          fewest = count;
          choiceRow = r;
          choiceCol = c;
        }
      }
    }

    // Every shape is tried against the same domains, so snapshot them first.
    const snapshot = domains.map((row) => [...row]);
    const choiceMask = snapshot[choiceRow][choiceCol];
    for (let index = 0; index < TRACE_SHAPES.length; index += 1) {
      const bit = 1 << index;
      if ((choiceMask & bit) === 0) continue;
      for (let r = 0; r < height; r += 1) domains[r] = [...snapshot[r]];
      domains[choiceRow][choiceCol] = bit;
      if (solve()) return true;
    }
    return false;
  }

  if (!solve()) return null;

  return domains.map((row) =>
    row.map((mask) => (mask === OBSTRUCTION ? "#" : shapeOfMask(mask))).join(""),
  );
}

/**
 * Repair every damaged trace so that all traces on the board form one closed
 * loop, leaving the undamaged traces and the obstructions untouched.
 *
 * Throws when the sketch cannot be repaired into a single closed loop.
 */
export function repairBoard(input: string): string[] {
  const board = solveLoop(parseBoard(input));
  if (board === null) throw new Error("the sketch cannot be repaired into a single closed loop");
  return board;
}

/** Part 2: microsecond cost of printing the fully repaired mainboard. */
export function part2(input: string): number {
  return boardPrintTime(repairBoard(input));
}


