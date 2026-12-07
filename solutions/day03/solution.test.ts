import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

import { countSquares, isTree, parseGrid, part1 } from "./solution.ts";

const example = readFileSync(join(import.meta.dirname, "input.example.txt"), "utf8");

/** Straightforward O(width^2 * height^2) reference implementation to cross-check. */
function countSquaresBrute(grid: string[]): number {
  const height = grid.length;
  const width = grid.reduce((max, row) => Math.max(max, row.length), 0);
  const tree = (row: number, col: number): boolean => grid[row]?.[col] === "#";

  let total = 0;
  for (let r1 = 0; r1 < height; r1 += 1) {
    for (let r2 = r1 + 1; r2 < height; r2 += 1) {
      const side = r2 - r1;
      for (let c1 = 0; c1 + side < width; c1 += 1) {
        const c2 = c1 + side;
        if (tree(r1, c1) && tree(r1, c2) && tree(r2, c1) && tree(r2, c2)) total += 1;
      }
    }
  }
  return total;
}

test("part 1 of the example map (a 5x5 forest) is 30", () => {
  assert.equal(part1(example), 30);
});

test("a map whose four corners form one big square", () => {
  const grid = ["#...#", ".....", ".....", ".....", "#...#"];
  assert.equal(countSquares(grid), 1);
});

test("two opposite corners on a tall map still make one square", () => {
  const grid = [".#..#", ".....", ".....", ".#..#"];
  assert.equal(countSquares(grid), 1);
});

test("the cross of trees from the puzzle contains five squares", () => {
  const grid = ["#.#.#", ".....", "#.#.#", ".....", "#.#.#"];
  assert.equal(countSquares(grid), 5);
});

test("two independent 2x2 blocks make two unit squares", () => {
  const grid = ["##..", "##..", "....", "..##", "..##"];
  assert.equal(countSquares(grid), 2);
});

test("a map without any tree has no squares", () => {
  assert.equal(countSquares([".....", ".....", "....."]), 0);
  assert.equal(countSquares([]), 0);
});

test("a single row or column cannot hold a square", () => {
  assert.equal(countSquares(["#####"]), 0);
  assert.equal(countSquares(["#", "#", "#"]), 0);
});

test("isTree treats positions outside the map as ground", () => {
  const grid = parseGrid("##\n..");
  assert.equal(isTree(grid, 0, 0), true);
  assert.equal(isTree(grid, 0, 2), false);
  assert.equal(isTree(grid, 5, 0), false);
});

test("parsing tolerates CRLF and a trailing newline", () => {
  assert.deepEqual(parseGrid("##\r\n#.\r\n"), ["##", "#."]);
});

test("part 1 tolerates CRLF and trailing blank lines", () => {
  assert.equal(part1("#####\r\n#####\r\n#####\r\n#####\r\n#####\r\n\r\n"), 30);
});

test("the fast counter agrees with the brute-force reference", () => {
  const grids = [
    ["#...#", ".....", ".....", ".....", "#...#"],
    ["#.#.#", ".....", "#.#.#", ".....", "#.#.#"],
    ["##..", "##..", "....", "..##", "..##"],
    ["#####", "#####", "#####", "#####", "#####"],
    ["#.#", ".#.", "#.#"],
    ["####", "#..#", "#..#", "####"],
  ];
  for (const grid of grids) {
    assert.equal(countSquares(grid), countSquaresBrute(grid), grid.join("|"));
  }
});
