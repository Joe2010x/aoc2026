import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

import { parseInstructions, part1, part2, solveLocations } from "./solution.ts";

const example = readFileSync(join(import.meta.dirname, "input.example.txt"), "utf8");

test("part 1 of the example finds the SHOVEL at 10185,13797", () => {
  assert.equal(part1(example), "10185,13797");
});

test("parsing recognises the three instruction kinds", () => {
  assert.deepEqual(parseInstructions("A is at 0,0\nB is +3,-4 from A\nD is between A and B"), [
    { kind: "absolute", name: "A", at: { x: 0, y: 0 } },
    { kind: "offset", name: "B", delta: { x: 3, y: -4 }, base: "A" },
    { kind: "between", name: "D", a: "A", b: "B" },
  ]);
});

test("an offset is resolved forwards from its known base", () => {
  const known = solveLocations(parseInstructions("A is at 0,0\nB is +3,+4 from A"));
  assert.deepEqual(known.get("B"), { x: 3, y: 4 });
});

test("an offset is also resolved backwards from a known target", () => {
  const known = solveLocations(parseInstructions("B is at 3,4\nB is +3,+4 from A"));
  assert.deepEqual(known.get("A"), { x: 0, y: 0 });
});

test("a midpoint is resolved forwards from both endpoints", () => {
  const known = solveLocations(parseInstructions("A is at 0,0\nB is at 10,4\nM is between A and B"));
  assert.deepEqual(known.get("M"), { x: 5, y: 2 });
});

test("a midpoint is resolved backwards from the middle and one endpoint", () => {
  const known = solveLocations(parseInstructions("A is at 0,0\nM is between A and B\nM is at 5,2"));
  assert.deepEqual(known.get("B"), { x: 10, y: 4 });
});

test("unrelated locations do not stop the SHOVEL from being found", () => {
  const known = solveLocations(parseInstructions(example));
  assert.ok(known.has("SHOVEL"));
  assert.equal(known.has("G"), false);
  assert.equal(known.has("H"), false);
});

test("negative coordinates are parsed and formatted correctly", () => {
  const known = solveLocations(parseInstructions("X is at -5,-10\nY is +2,-3 from X"));
  assert.deepEqual(known.get("X"), { x: -5, y: -10 });
  assert.deepEqual(known.get("Y"), { x: -3, y: -13 });
  assert.equal(part1("X is at -5,-10\nSHOVEL is at 7,-8"), "7,-8");
});

test("a missing SHOVEL or malformed line is reported", () => {
  assert.throws(() => part1("A is at 0,0"), /could not determine the location of SHOVEL/);
  assert.throws(() => parseInstructions("A is somewhere"), /cannot parse location instruction/);
});

test("part 2 resolves a location stuck in a cyclic between that greedy propagation cannot", () => {
  // X = C and C = X, M = midpoint(X, C), X = midpoint(B, M): the greedy pass has
  // no 1-of-2 or 2-of-3 trigger, so it stalls, but the system is solvable.
  const cyclic = "A is at 0,0\nB is 20,0 from A\nX is 0,0 from C\nC is 0,0 from X\nM is between X and C\nX is between B and M";
  assert.equal(solveLocations(parseInstructions(cyclic)).has("X"), false);
  // Solving the equations gives X = B = (20, 0).
  assert.equal(part2(cyclic), "20,0");
});

test("part 2 reports a contradictory instruction set", () => {
  assert.throws(() => part2("A is at 0,0\nA is at 1,1"), /contradictory/);
});
