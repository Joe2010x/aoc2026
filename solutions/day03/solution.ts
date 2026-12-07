import { normalize } from "../../lib/aoc.ts";

export const meta = {
  day: 3,
  title: "Foggy Forest",
  url: "https://adventofcode.com/2026/day/3",
};

/** The only glyph that marks a tree; everything else is ground. */
export const TREE = "#";

/** Turn the raw puzzle input into an array of rows (CRLF-safe, trailing blank lines dropped). */
export function parseGrid(input: string): string[] {
  return normalize(input).split("\n");
}

/** Is there a tree at `(row, col)`? Positions outside the map count as ground. */
export function isTree(grid: string[], row: number, col: number): boolean {
  const line = grid[row];
  return line !== undefined && line[col] === TREE;
}

/**
 * Count the grid-aligned squares whose four corners are all trees.
 *
 * A square is fixed by two rows `r1 < r2` and two columns `c1 < c2` with
 * `r2 - r1 === c2 - c1`. Instead of testing every row pair for every column
 * pair (O(width^2 * height^2)) we walk column pairs and, for each one, only
 * keep the rows that are trees in *both* corner columns. Then a square of side
 * `s = c2 - c1` exists whenever two of those rows are exactly `s` apart. That
 * is O(width^2 * height).
 */
export function countSquares(grid: string[]): number {
  const height = grid.length;
  if (height === 0) return 0;
  const width = grid.reduce((max, row) => Math.max(max, row.length), 0);

  let total = 0;
  for (let c1 = 0; c1 < width; c1 += 1) {
    for (let c2 = c1 + 1; c2 < width; c2 += 1) {
      const side = c2 - c1;

      // Rows where both corner columns hold a tree.
      const corners: number[] = [];
      for (let row = 0; row < height; row += 1) {
        if (isTree(grid, row, c1) && isTree(grid, row, c2)) corners.push(row);
      }

      const cornersSet = new Set(corners);
      for (const row of corners) {
        if (cornersSet.has(row + side)) total += 1;
      }
    }
  }
  return total;
}

/** Part 1: how many axis-aligned squares does the map of trees contain? */
export function part1(input: string): number {
  return countSquares(parseGrid(input));
}

/** Part 2 is unlocked as soon as part 1 is solved on adventofcode.com. */
export function part2(_input: string): number {
  throw new Error("part 2 is still locked");
}
