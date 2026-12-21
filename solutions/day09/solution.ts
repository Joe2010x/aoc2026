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
  const rows = parseBoard(input);
  const height = rows.length;
  const width = rows[0].length;

  const domains: number[][] = rows.map((row) =>
    [...row].map((tile) => {
      if (tile === "#") return OBSTRUCTION;
      if (tile === ".") return ALL_SHAPES_MASK;
      return shapeMask(tile as TraceShape);
    }),
  );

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

        if (remaining === 0) {
          throw new Error(`the sketch is contradictory at row ${r}, column ${c}`);
        }
        if (remaining !== mask) {
          domains[r][c] = remaining;
          changed = true;
        }
      }
    }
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
 * Microseconds to print every trace whose shape is known: the undamaged ones
 * plus the damaged ones that could be deduced. Obstructions and still-unknown
 * damaged traces cost nothing.
 */
export function printTime(input: string): number {
  const board = deduceShapes(input);
  let total = 0;

  board.forEach((row, r) => {
    [...row].forEach((tile, c) => {
      if (tile === "#" || tile === ".") return;
      total += BASE_PRINT_TIME[tile as TraceShape] * positionFactor(r, c);
    });
  });

  return total;
}

/** Part 1: print time of the mainboard after deducing every forced trace. */
export function part1(input: string): number {
  return printTime(input);
}

/** Part 2 is unlocked as soon as part 1 is solved on adventofcode.com. */
export function part2(_input: string): number {
  throw new Error("part 2 is still locked");
}
