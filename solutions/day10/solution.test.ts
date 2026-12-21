import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

import {
  minAssignmentCost,
  parseRegions,
  part1,
  regionInstructions,
  shelterDistances,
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
