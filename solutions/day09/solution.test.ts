import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

import {
  type Direction,
  type TraceShape,
  SHAPE_CONNECTIONS,
  deduceShapes,
  parseBoard,
  part1,
  part2,
  positionFactor,
  repairBoard,
} from "./solution.ts";

const example = readFileSync(join(import.meta.dirname, "input.example.txt"), "utf8");

/** The three-by-three mainboard the puzzle says takes 50104 microseconds. */
const TINY = ["F-7", "|#|", "L-J"].join("\n");

/** The ten-by-ten mainboard the puzzle says takes 1853455 microseconds. */
const LARGE = [
  "..........",
  ".|.F..|...",
  "..|....-..",
  "...L.F-..J",
  "L...#...-.",
  ".....-...|",
  "..7#L..|..",
  "|.........",
  "..||..-.-.",
  "..........",
].join("\n");

const LARGE_REPAIRED = [
  "F7F-.....7",
  "|||F..|L..",
  "..||FJL-..",
  "...LJF-..J",
  "L..7#L..-7",
  "F..JF-.F7|",
  "|F7#L..|||",
  "|||F...JLJ",
  "||||..---7",
  "LJLJL----J",
].join("\n");

const EXAMPLE_REPAIRED = ["F-7#F7", "L.....", "F..JF.", "L..7..", "F.....", "L-J#LJ"].join("\n");

/** The loop the puzzle documents for the first example (662985 microseconds). */
const EXAMPLE_LOOP = [
  "F-7#F7",
  "L7|FJ|",
  "FJLJFJ",
  "L7F7L7",
  "FJ|L7|",
  "L-J#LJ",
].join("\n");

/** The loop the puzzle documents for the ten-by-ten example (2663193 microseconds). */
const LARGE_LOOP = [
  "F7F-7F7F-7",
  "|||FJ||L7|",
  "||||FJL-J|",
  "|LJLJF---J",
  "L--7#L---7",
  "F--JF-7F7|",
  "|F7#L7||||",
  "|||F7|LJLJ",
  "|||||L---7",
  "LJLJL----J",
].join("\n");

const STEP: Record<Direction, { dr: number; dc: number }> = {
  up: { dr: -1, dc: 0 },
  down: { dr: 1, dc: 0 },
  left: { dr: 0, dc: -1 },
  right: { dr: 0, dc: 1 },
};

const OPPOSITE: Record<Direction, Direction> = {
  up: "down",
  down: "up",
  left: "right",
  right: "left",
};

/** Walk the single loop and report the tile of every step, in visiting order. */
function walkLoop(board: string[]): string[] {
  const height = board.length;
  const width = board[0].length;
  let start: { row: number; col: number } | null = null;
  for (let r = 0; r < height && start === null; r += 1) {
    for (let c = 0; c < width && start === null; c += 1) {
      if (board[r][c] !== "#") start = { row: r, col: c };
    }
  }
  assert.ok(start, "the board has no traces to walk");

  const first = SHAPE_CONNECTIONS[board[start.row][start.col] as TraceShape][0];
  let row = start.row + STEP[first].dr;
  let col = start.col + STEP[first].dc;
  let cameFrom = OPPOSITE[first];
  const visited = [board[start.row][start.col]];

  while (row !== start.row || col !== start.col) {
    const tile = board[row][col];
    assert.notEqual(tile, "#", `the loop runs into an obstruction at ${row},${col}`);
    const sides = SHAPE_CONNECTIONS[tile as TraceShape];
    assert.ok(sides.includes(cameFrom), `the trace at ${row},${col} does not connect back`);
    const leaving = sides[0] === cameFrom ? sides[1] : sides[0];
    visited.push(tile);
    row += STEP[leaving].dr;
    col += STEP[leaving].dc;
    cameFrom = OPPOSITE[leaving];
    assert.ok(visited.length <= height * width, "the loop never closes");
  }
  return visited;
}

/** Count the trace tiles on a board, obstructions aside. */
function traceTileCount(board: string[]): number {
  return board.join("").replaceAll("#", "").length;
}

test("part 1 of the example mainboard is 290521", () => {
  assert.equal(part1(example), 290521);
});

test("the example deduces exactly the documented traces", () => {
  assert.equal(deduceShapes(example).join("\n"), EXAMPLE_REPAIRED);
});

test("the degenerate corner steps from the puzzle text are forced first", () => {
  // Top-left corner: no trace above or to the left, so it must be an F.
  const corner = deduceShapes(["..#..", ".....", ".....", ".....", "....."].join("\n"));
  assert.equal(corner[0][0], "F");
});

test("the tiny mainboard takes 50104 microseconds", () => {
  assert.equal(part1(TINY), 50104);
});

test("the larger mainboard repairs to the documented board and takes 1853455 microseconds", () => {
  assert.equal(deduceShapes(LARGE).join("\n"), LARGE_REPAIRED);
  assert.equal(part1(LARGE), 1853455);
});

test("undeduced damaged traces are left out of the print time", () => {
  // The example leaves several damaged traces ambiguous; their cells stay `.`.
  const board = deduceShapes(example);
  assert.ok(board.some((row) => row.includes(".")), "expected some damaged traces to stay unknown");
  assert.equal(part1(example), 290521);
});

test("the position factor matches the documented corner values", () => {
  assert.equal(positionFactor(0, 0), 1);
  assert.equal(positionFactor(25, 2), 2026);
  // A J in the bottom-right corner of a 26x3 board: 13 * 2026 = 26338.
  assert.equal(13 * positionFactor(25, 2), 26338);
});

test("parsing tolerates CRLF and rejects malformed sketches", () => {
  assert.equal(part1(example.split(/\r?\n/).join("\r\n")), 290521);
  assert.throws(() => parseBoard("...\n.."), /expected 3/);
  assert.throws(() => parseBoard("..x"), /unknown tile/);
  assert.throws(() => parseBoard(""), /empty/);
});

test("a trace pointing into an obstruction is reported as contradictory", () => {
  assert.throws(() => deduceShapes("F#"), /contradictory at row 0, column 0/);
  // A lone trace has no neighbours to connect to at all.
  assert.throws(() => deduceShapes("."), /contradictory/);
});

test("part 2 repairs the example into the documented loop for 662985 microseconds", () => {
  assert.equal(repairBoard(example).join("\n"), EXAMPLE_LOOP);
  assert.equal(part2(example), 662985);
});

test("part 2 repairs the larger mainboard into the documented loop for 2663193 microseconds", () => {
  assert.equal(repairBoard(LARGE).join("\n"), LARGE_LOOP);
  assert.equal(part2(LARGE), 2663193);
});

test("the repaired mainboards are one closed loop that keeps every fixed tile", () => {
  for (const sketch of [example, LARGE]) {
    const repaired = repairBoard(sketch);
    assert.equal(walkLoop(repaired).length, traceTileCount(repaired));
    parseBoard(sketch).forEach((row, r) => {
      [...row].forEach((original, c) => {
        const tile = repaired[r][c];
        if (original === "#") assert.equal(tile, "#", `the obstruction at ${r},${c} moved`);
        else if (original !== ".") assert.equal(tile, original, `the trace at ${r},${c} changed`);
      });
    });
  }
});

test("part 2 leaves a mainboard that is already one loop untouched", () => {
  assert.equal(repairBoard(TINY).join("\n"), TINY);
  assert.equal(part2(TINY), 50104);
});

test("part 2 rejects a sketch whose traces cannot become one loop", () => {
  // Two complete loops with obstructions between them: neither can join up.
  const twoLoops = ["F-7#F-7", "|#|#|#|", "L-J#L-J"].join("\n");
  assert.throws(() => repairBoard(twoLoops), /cannot be repaired into a single closed loop/);
});
