import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

import { countIds, part1, rankIds } from "./solution.ts";

const example = readFileSync(join(import.meta.dirname, "input.example.txt"), "utf8");

test("the example list contains exactly the documented counts", () => {
  const counts = countIds(example);
  assert.equal(counts.get(57), 6);
  assert.equal(counts.get(43), 5);
  assert.equal(counts.get(76), 4);
  assert.equal(counts.get(78), 3);
  assert.equal(counts.get(45), 2);
  assert.equal(counts.get(55), 1);
});

test("the three most common IDs of the example are 57, 43 and 76", () => {
  const top3 = rankIds(example).slice(0, 3).map((entry) => entry.id);
  assert.deepEqual(top3, [57, 43, 76]);
});

test("part 1 of the example is 186276", () => {
  assert.equal(part1(example), 186276);
});

test("part 1 tolerates CRLF, tabs and blank lines", () => {
  assert.equal(part1("5\r\n5\t5\n\n6  6\r\n7\n"), 5 * 6 * 7);
});

test("part 1 breaks frequency ties deterministically by ID", () => {
  assert.equal(part1("3 2 1"), 1 * 2 * 3);
  assert.equal(part1("1 1 2 2 3 3 4 4"), 1 * 2 * 3);
});

test("part 1 rejects lists with fewer than three distinct IDs", () => {
  assert.throws(() => part1("1 1 2 2"), /at least 3 distinct IDs/);
});
