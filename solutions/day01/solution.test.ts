import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

import { countIds, part1, part2, rankIds } from "./solution.ts";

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

test("the three least common IDs of the example are 55, 45 and 78", () => {
  const bottom3 = rankIds(example, "least").slice(0, 3).map((entry) => entry.id);
  assert.deepEqual(bottom3, [55, 45, 78]);
});

test("part 2 of the example is 193050", () => {
  assert.equal(part2(example), 193050);
});

test("part 2 tolerates CRLF, tabs and blank lines", () => {
  assert.equal(part2("5\r\n5\t5\n\n6  6\r\n7\n"), 5 * 6 * 7);
});

test("part 2 breaks frequency ties deterministically by ID", () => {
  assert.equal(part2("3 2 1"), 1 * 2 * 3);
  assert.equal(part2("5 5 4 4 3 3 2 2 1 1"), 1 * 2 * 3);
});

test("part 2 rejects lists with fewer than three distinct IDs", () => {
  assert.throws(() => part2("9 9 9 8"), /at least 3 distinct IDs/);
});

test("part 1 and part 2 pick opposite ends of the same ranking", () => {
  assert.equal(rankIds(example, "most")[0].id, 57);
  assert.equal(rankIds(example, "least")[0].id, 55);
  assert.notEqual(part1(example), part2(example));
});
