import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

import { deduceShapes, parseBoard, part1, positionFactor } from "./solution.ts";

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
