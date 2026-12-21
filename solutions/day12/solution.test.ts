import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

import {
  composeBlock,
  findDoorways,
  mundaneSummary,
  parseSchematic,
  part1,
  RECURSIVE_EXPANSIONS,
  shortestPath,
} from "./solution.ts";

const example = readFileSync(join(import.meta.dirname, "input.example.txt"), "utf8");

/** A 2x2 block of one simple room: 2 steps across each room, plus 1 to cross. */
const TWO_BY_TWO = ['Room "T":', "", "TT", "TT", "", "#.#", "...", "#.#", ""].join("\n");

/** Room T with centred doorways but a walled-off room "B" whose doors sit lower. */
const MISALIGNED = [
  'Room "T":',
  "",
  "B",
  "",
  "##.##",
  "##..#",
  "..#..",
  "#...#",
  "##.##",
  "",
  "",
  'Room "B":',
  "",
  "B",
  "",
  "##.##",
  "..#..",
  "#####",
  "#####",
  "##.##",
  "",
].join("\n");

test("part 1 of the example is 19472200 after eight recursive expansions", () => {
  assert.equal(RECURSIVE_EXPANSIONS, 8);
  assert.equal(part1(example), 19472200);
});

test("the example takes 40 steps before any recursive expansion", () => {
  assert.equal(shortestPath(example, 0), 40);
});

test("smaller expansion counts agree with literally deploying the map", () => {
  // Cross-checked against a brute-force BFS on the 125x125, 625x625 and
  // 3125x3125 cell maps built by actually expanding and deploying the rooms.
  assert.equal(shortestPath(example, 1), 222);
  assert.equal(shortestPath(example, 2), 1168);
  assert.equal(shortestPath(example, 3), 6006);
});

test("the schematic parses four 5x5 rooms", () => {
  const rooms = parseSchematic(example);
  assert.deepEqual([...rooms.keys()], ["T", "t", "9", "2"]);
  for (const room of rooms.values()) {
    assert.equal(room.recursive.length, 5);
    assert.equal(room.mundane.length, 5);
    assert.ok(room.recursive.every((row) => row.length === 5));
    assert.ok(room.mundane.every((row) => row.length === 5));
  }
  const root = rooms.get("T");
  assert.ok(root);
  assert.equal(root.recursive[0], "92tt9");
  assert.equal(root.mundane[0], "##.##");
});

test("every room keeps one doorway in the middle of each wall", () => {
  const rooms = parseSchematic(example);
  for (const room of rooms.values()) {
    assert.deepEqual(findDoorways(room.mundane), {
      L: { row: 2, col: 0 },
      R: { row: 2, col: 4 },
      T: { row: 0, col: 2 },
      B: { row: 4, col: 2 },
    });
  }
});

test("mundane rooms connect their doorways exactly as their shapes allow", () => {
  const rooms = parseSchematic(example);
  const summaries = new Map([...rooms.keys()].map((name) => [name, mundaneSummary(rooms.get(name)!)]));

  const T = summaries.get("T")!;
  assert.deepEqual(T.L, { L: 0, R: 6, T: 8, B: 4 });
  assert.deepEqual(T.R, { L: 6, R: 0, T: 4, B: 4 });
  assert.deepEqual(T.T, { L: 8, R: 4, T: 0, B: 6 });
  assert.deepEqual(T.B, { L: 4, R: 4, T: 6, B: 0 });

  // "t" and "2" are pairs of elbows; "9" connects no two doorways at all.
  const t = summaries.get("t")!;
  assert.equal(t.L.R, Infinity);
  assert.equal(t.L.B, 4);
  assert.equal(t.R.T, 4);
  assert.equal(t.T.B, Infinity);

  const nine = summaries.get("9")!;
  for (const to of ["R", "T", "B"] as const) assert.equal(nine.L[to], Infinity);
  assert.equal(nine.R.T, Infinity);
  assert.equal(nine.R.B, Infinity);
  assert.equal(nine.T.B, Infinity);

  const two = summaries.get("2")!;
  assert.equal(two.L.T, 4);
  assert.equal(two.R.B, 4);
  assert.equal(two.L.R, Infinity);
  assert.equal(two.T.B, Infinity);

  // Every summary is symmetric.
  for (const summary of summaries.values()) {
    for (const from of ["L", "R", "T", "B"] as const) {
      for (const to of ["L", "R", "T", "B"] as const) {
        assert.equal(summary[from][to], summary[to][from]);
      }
    }
  }
});

test("composing one recursive deployment of T gives the 25x25 map's 40 steps", () => {
  const rooms = parseSchematic(example);
  const singles = new Map([...rooms.keys()].map((name) => [name, mundaneSummary(rooms.get(name)!)]));
  const root = rooms.get("T");
  assert.ok(root);
  const block = composeBlock(root, singles);
  assert.equal(block.L.R, 40);
  // A 5x5 room block never links the left wall to the top or bottom wall here.
  assert.equal(block.L.T, Infinity);
  assert.equal(block.L.B, Infinity);
});

test("a one-room schematic keeps its own crossing distance at any depth", () => {
  const oneRoom = ['Room "T":', "", "T", "", "#.#", "...", "#.#", ""].join("\n");
  assert.equal(shortestPath(oneRoom, 0), 2);
  assert.equal(shortestPath(oneRoom, 5), 2);
  assert.equal(shortestPath(TWO_BY_TWO, 0), 5);
});

test("parsing tolerates CRLF", () => {
  assert.equal(part1(example.split(/\r?\n/).join("\r\n")), 19472200);
});

test("an unreachable receiving department is reported", () => {
  const walled = ['Room "T":', "", "T", "", "##.##", "###.#", "..#..", "#.###", "##.##", ""].join("\n");
  assert.throws(() => shortestPath(walled, 0), /cannot be reached/);
});

test("doorways that do not line up between rooms are rejected", () => {
  assert.throws(() => parseSchematic(MISALIGNED), /left and right doorways do not line up/);
});

test("malformed schematics are rejected", () => {
  assert.throws(() => parseSchematic(""), /defines no rooms/);
  assert.throws(() => parseSchematic("###\n...\n###"), /before any Room header/);
  assert.throws(() => parseSchematic('Room "T":\n\nT\n'), /needs exactly two diagrams/);
  assert.throws(() => parseSchematic('Room "T":\n\nTT\nT\n\n#.#\n...\n#.#'), /row 1 has 1 tiles, expected 2/);
  assert.throws(() => parseSchematic('Room "T":\n\nX\n\n#.#\n...\n#.#'), /deploys unknown room "X"/);
  assert.throws(() => parseSchematic('Room "T":\n\nT\n\n#x#\n...\n#.#'), /expected # or \./);
  assert.throws(() => parseSchematic('Room "T":\n\nT\n\n...\n...\n...'), /3 doorways on its left wall/);
});

