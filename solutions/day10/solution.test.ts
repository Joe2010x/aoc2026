import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

import {
  broadcastInstructions,
  broadcastPlan,
  minAssignmentCost,
  parseRegions,
  part1,
  part2,
  regionInstructions,
  robotAutomata,
  shelterDistances,
  simulateBroadcast,
} from "./solution.ts";

const example = readFileSync(join(import.meta.dirname, "input.example.txt"), "utf8");

test("part 1 of the example is 28 * 36 * 48 = 48384", () => {
  assert.equal(part1(example), "48384");
});

test("the example splits into three regions with the documented robots and shelters", () => {
  const regions = parseRegions(example);
  assert.equal(regions.length, 3);
  assert.deepEqual(
    regions.map((region) => region.robots.length),
    [3, 4, 3],
  );
  assert.deepEqual(
    regions.map((region) => region.shelters.length),
    [3, 4, 3],
  );
});

test("the example regions need 28, 36 and 48 instructions", () => {
  const regions = parseRegions(example);
  assert.deepEqual(
    regions.map((region) => regionInstructions(region)),
    [28, 36, 48],
  );
});

test("the documented moves for region 1 match the computed distances", () => {
  const region = parseRegions(example)[0];
  const leftmost = shelterDistances(region, 0);
  const middle = shelterDistances(region, 1);
  const last = shelterDistances(region, 2);
  // DDDDRRRR (8), RRRRDDDD (8) and DDDDRRUURRDD (12).
  assert.equal(Math.min(...leftmost), 8);
  assert.equal(Math.min(...middle), 8);
  assert.equal(Math.min(...last), 12);
});

test("robots walk paths and shelters but never through crystals", () => {
  const region = parseRegions(["#####", "#@.S#", "#####"].join("\n"))[0];
  assert.deepEqual(shelterDistances(region, 0), [2]);

  const walled = parseRegions(["#####", "#@#S#", "#####"].join("\n"))[0];
  assert.deepEqual(shelterDistances(walled, 0), [Infinity]);
  assert.throws(() => regionInstructions(walled), /not enough reachable shelters/);
});

test("the Hungarian matching picks the cheapest distinct shelters", () => {
  assert.deepEqual(minAssignmentCost([[1, 2], [2, 100]]), { total: 4, columns: [1, 0] });
  assert.equal(minAssignmentCost([[5, 6, 7]]).total, 5);
  assert.equal(minAssignmentCost([[1, 100, 100], [100, 1, 100], [100, 100, 1]]).total, 3);
  // A greedy row-by-row pick (0 -> 0, 1 -> 1) would cost 2 + 2 = 4; 0 -> 1, 1 -> 0 costs 1 + 1 = 2.
  assert.equal(minAssignmentCost([[2, 1], [1, 2]]).total, 2);
});

test("a region with more robots than shelters is rejected", () => {
  assert.throws(() => minAssignmentCost([[1], [2]]), /cannot assign 2 robots to only 1/);
});

test("more shelters than robots leaves one free", () => {
  const region = parseRegions(["#######", "#@.S.S#", "#######"].join("\n"))[0];
  assert.deepEqual(shelterDistances(region, 0), [2, 4]);
  assert.equal(regionInstructions(region), 2);
});

test("parsing tolerates CRLF and rejects malformed regions", () => {
  assert.equal(part1(example.split(/\r?\n/).join("\r\n")), "48384");
  assert.throws(() => parseRegions("###\n#@\n###S"), /expected 3/);
  assert.throws(() => parseRegions("###\n#@#\n#x#"), /unknown region tile/);
  assert.throws(() => parseRegions("###\n#S#\n###"), /no robots/);
  assert.throws(() => parseRegions("###\n#@#\n###"), /no shelters/);
  assert.throws(() => parseRegions("   \n"), /no regions/);
});

/** `"row,col"` of every shelter, sorted so order never matters. */
function shelterKeys(region: { shelters: { row: number; col: number }[] }): string[] {
  return region.shelters.map((shelter) => `${shelter.row},${shelter.col}`).sort();
}

test("part 2 of the example is 21 * 16 * 34 = 11424", () => {
  assert.equal(part2(example), "11424");
});

test("the example regions need 21, 16 and 34 broadcast instructions", () => {
  const regions = parseRegions(example);
  assert.deepEqual(
    regions.map((region) => broadcastInstructions(region)),
    [21, 16, 34],
  );
});

test("every robot of the example reaches exactly one shelter", () => {
  for (const region of parseRegions(example)) {
    const automata = robotAutomata(region);
    assert.equal(automata.length, region.robots.length);
    for (const automaton of automata) {
      assert.equal(automaton.shelters.length, 1);
      assert.equal(automaton.shelterCellAt.filter((cell) => cell !== null).length, 1);
    }
  }
});

test("the documented example broadcasts park every robot in its own shelter", () => {
  const regions = parseRegions(example);
  const sequences = [
    "RRRRDLLLLDDDDRRUURRDD",
    "DDRRRRDDLLDRDRRR",
    "RRRLDLLDDDDRRDDRRRRUULLLUURRRRDDDD",
  ];
  regions.forEach((region, index) => {
    const finalCells = simulateBroadcast(region, sequences[index]).map(
      (cell) => `${cell.row},${cell.col}`,
    );
    assert.equal(new Set(finalCells).size, region.robots.length);
    assert.deepEqual([...finalCells].sort(), shelterKeys(region));
  });
});

test("each example plan has its own steps and parks every robot", () => {
  for (const region of parseRegions(example)) {
    const plan = broadcastPlan(region);
    assert.equal(plan.instructions.length, plan.steps);
    const finalCells = simulateBroadcast(region, plan.instructions).map(
      (cell) => `${cell.row},${cell.col}`,
    );
    assert.deepEqual([...finalCells].sort(), shelterKeys(region));
  }
});

test("robots in different corridors share one broadcast", () => {
  // The left robot needs two rights, the top-right robot needs three downs.
  const region = parseRegions(
    ["#######", "#@.S#@#", "#####.#", "#####.#", "#####S#", "#######"].join("\n"),
  )[0];
  const plan = broadcastPlan(region);
  assert.equal(plan.steps, 5);
  const finalCells = simulateBroadcast(region, plan.instructions).map(
    (cell) => `${cell.row},${cell.col}`,
  );
  assert.deepEqual([...finalCells].sort(), shelterKeys(region));
});

test("a robot leaves a shelter again when the next instruction allows it", () => {
  const region = parseRegions(["#######", "#@.S..#", "#######"].join("\n"))[0];
  assert.equal(broadcastInstructions(region), 2);
  assert.deepEqual(simulateBroadcast(region, "RR"), [{ row: 1, col: 3 }]);
  assert.deepEqual(simulateBroadcast(region, "RRR"), [{ row: 1, col: 4 }]);
  assert.throws(() => simulateBroadcast(region, "X"), /unknown broadcast instruction/);
});

test("a region whose robots need opposite horizontal walks has no broadcast solution", () => {
  const region = parseRegions(["#########", "#@.S#S.@#", "#########"].join("\n"))[0];
  // On their own both robots can reach a shelter, so part 1 is fine.
  assert.equal(regionInstructions(region), 4);
  assert.throws(() => broadcastPlan(region), /no broadcast sequence/);
});

test("a robot sealed away from every shelter is rejected", () => {
  const region = parseRegions(["#######", "#@#.#S#", "#######"].join("\n"))[0];
  assert.throws(() => broadcastPlan(region), /cannot reach any shelter/);
});
