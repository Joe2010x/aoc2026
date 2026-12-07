import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

import { eccentricity, embedGrid, gridCenter, parseGraph, part1, placeLights } from "./solution.ts";

const example = readFileSync(join(import.meta.dirname, "input.example.txt"), "utf8");

/** Build the wire manual for an `side` x `side` grid with row-major ids 1..side^2. */
function gridManual(side: number): string {
  const id = (row: number, col: number): number => row * side + col + 1;
  const lines: string[] = [];

  for (let row = 0; row < side; row += 1) {
    for (let col = 0; col < side; col += 1) {
      const neighbors: number[] = [];
      if (row > 0) neighbors.push(id(row - 1, col));
      if (row < side - 1) neighbors.push(id(row + 1, col));
      if (col > 0) neighbors.push(id(row, col - 1));
      if (col < side - 1) neighbors.push(id(row, col + 1));
      lines.push(`${id(row, col)}-${neighbors.join(",")}`);
    }
  }

  return lines.join("\n");
}

test("part 1 of the example manual is light 6", () => {
  assert.equal(part1(example), 6);
});

test("the example graph has nine lights and symmetric connections", () => {
  const graph = parseGraph(example);
  assert.equal(graph.size, 9);
  assert.ok(graph.get(6)?.has(5));
  assert.ok(graph.get(5)?.has(6));
  assert.deepEqual([...(graph.get(6) ?? [])].sort((a, b) => a - b), [1, 5, 8, 9]);
});

test("the center of generated square grids is the middle id", () => {
  assert.equal(part1(gridManual(3)), 5);
  assert.equal(part1(gridManual(5)), 13);
  assert.equal(part1(gridManual(7)), 25);
});

test("eccentricity measures the distance to the farthest light", () => {
  const graph = parseGraph(gridManual(5));
  assert.equal(eccentricity(graph, 13), 4); // center of a 5x5 grid
  assert.equal(eccentricity(graph, 1), 8); // a corner
});

test("a lone light is its own center", () => {
  assert.equal(part1("5-"), 5);
});

test("an even-sided grid has no unique center", () => {
  assert.throws(() => gridCenter(parseGraph(gridManual(2))), /no unique center/);
});

test("a disconnected manual is rejected", () => {
  assert.throws(() => gridCenter(parseGraph("1-\n2-")), /cannot reach the whole grid/);
});

test("malformed lines are rejected", () => {
  assert.throws(() => parseGraph("this is not a wire"), /cannot parse wire line/);
});

test("part 2 example: light 7 lands on 12,22", () => {
  const coordinates = embedGrid(parseGraph(example));
  const anchors = [
    { id: 1, x: 11, y: 20 },
    { id: 2, x: 10, y: 22 },
    { id: 3, x: 12, y: 20 },
  ];
  assert.equal(placeLights(coordinates, anchors, 7), "12,22");
});

test("embedGrid reproduces the true lattice up to a square symmetry", () => {
  const side = 5;
  const graph = parseGraph(gridManual(side));
  const coordinates = embedGrid(graph);
  // In `gridManual` light `row*side+col+1` sits at true coordinate (x=col, y=row).
  const id = (row: number, col: number): number => row * side + col + 1;
  const anchors = [
    { id: id(0, 0), x: 0, y: 0 },
    { id: id(1, 0), x: 0, y: 1 },
    { id: id(0, 1), x: 1, y: 0 },
  ];
  assert.equal(placeLights(coordinates, anchors, id(0, 2)), "2,0");
  assert.equal(placeLights(coordinates, anchors, id(4, 3)), "3,4");
});

test("embedGrid rejects a non-square light count", () => {
  assert.throws(() => embedGrid(parseGraph("1-\n2-")), /not a perfect square/);
});
