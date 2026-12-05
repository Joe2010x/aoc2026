import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

import {
  WAYPOINT_CYCLE,
  countInstructions,
  distanceToNext,
  part1,
  part2,
  rearrange,
  walk,
  waypointIndex,
} from "./solution.ts";

const example = readFileSync(join(import.meta.dirname, "input.example.txt"), "utf8");

/** Brute force: the best distance any permutation of `program` can travel. */
function bestDistance(program: string): number {
  const letters = [...program];
  const used = letters.map(() => false);
  const order: string[] = [];
  let best = 0;

  const search = (): void => {
    if (order.length === letters.length) {
      best = Math.max(best, part1(order.join("")));
      return;
    }
    for (let index = 0; index < letters.length; index += 1) {
      if (used[index]) continue;
      used[index] = true;
      order.push(letters[index]);
      search();
      order.pop();
      used[index] = false;
    }
  };

  search();
  return best;
}

test("part 1 of the example program obbvb is 16", () => {
  assert.equal(part1(example), 16);
});

test("the smaller examples from the puzzle walk the documented distances", () => {
  assert.equal(part1("roygbv"), 11);
  assert.equal(part1("vbgyor"), 30);
  assert.equal(part1("vvvvvv"), 35);
});

test("a single instruction counts the waypoints in front of the robot", () => {
  assert.equal(part1("o"), 1);
  assert.equal(part1("r"), 6);
  assert.equal(part1("v"), 5);
});

test("the robot finishes the example on the last blue waypoint", () => {
  assert.deepEqual(walk(example), { position: waypointIndex("b"), distance: 16 });
});

test("walking one of every colour costs 11 but ends on the last waypoint", () => {
  const robot = walk(WAYPOINT_CYCLE);
  assert.equal(robot.distance, 11);
  assert.equal(robot.position, waypointIndex("v"));
});

test("every colour is six waypoints ahead of itself", () => {
  for (let position = 0; position < WAYPOINT_CYCLE.length; position += 1) {
    assert.equal(distanceToNext(position, WAYPOINT_CYCLE[position]), 6);
  }
});

test("part 1 tolerates CRLF, tabs and blank lines", () => {
  assert.equal(part1("ob\r\nbv\tb\n\n"), 16);
});

test("an empty program leaves the robot where it started", () => {
  assert.equal(part1(""), 0);
  assert.equal(part2(""), 0);
  assert.deepEqual(walk(""), { position: 0, distance: 0 });
});

test("part 1 rejects characters that are not waypoint colours", () => {
  assert.throws(() => part1("robx"), /unknown waypoint colour/);
});

test("part 2 rearranges rybryb into rrbbyy for a distance of 32", () => {
  assert.deepEqual(rearrange("rybryb"), { program: "rrbbyy", distance: 32 });
});

test("part 2 rearranges vrvbvg into rvvvbg for a distance of 33", () => {
  assert.deepEqual(rearrange("vrvbvg"), { program: "rvvvbg", distance: 33 });
});

test("the larger part 2 examples travel the documented distances", () => {
  assert.equal(part2("groovyyoyo"), 55);
  assert.equal(part2("roygbvroygbvroygbv"), 103);
});

test("the rearrangement keeps exactly the same instructions", () => {
  const program = "roygbvroygbvroygbv";
  const rearranged = rearrange(program).program;
  assert.equal(rearranged.length, program.length);
  assert.deepEqual(countInstructions(rearranged), countInstructions(program));
});

test("part 2 never travels less far than the original program order", () => {
  for (const program of ["obbvb", "rybryb", "vrvbvg", "groovyyoyo", "roygbvroygbvroygbv"]) {
    assert.ok(
      part2(program) >= part1(program),
      `${program}: part 2 gave ${part2(program)}, part 1 gave ${part1(program)}`,
    );
  }
});

test("part 2 also improves on the part 1 example", () => {
  assert.equal(part1(example), 16);
  assert.deepEqual(rearrange(example), { program: "vbbbo", distance: 25 });
});

test("part 2 tolerates CRLF, tabs and blank lines", () => {
  assert.equal(part2("ryb\r\nryb\t\n\n"), 32);
});

test("part 2 rejects characters that are not waypoint colours", () => {
  assert.throws(() => part2("rybx"), /unknown waypoint colour/);
});

test("the greedy rearrangement is optimal for small programs", () => {
  for (const program of ["rybryb", "roygbv", "groovy", "vvrbgo"]) {
    assert.equal(part2(program), bestDistance(program), program);
  }
});
