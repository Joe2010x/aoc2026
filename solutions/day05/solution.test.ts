import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

import { applyButton, parseButtons, part1, part2, reachable, reachableAll } from "./solution.ts";

const example = readFileSync(join(import.meta.dirname, "input.example.txt"), "utf8");

test("part 1 of the example microwave is 4268", () => {
  assert.equal(part1(example), 4268);
});

test("the append button treats a leading zero as empty", () => {
  const press = { kind: "append" as const, digit: 3 };
  assert.equal(applyButton(press, 0), 3);
  assert.equal(applyButton(press, 3), 33);
  assert.equal(applyButton(press, 12), 123);
});

test("the multiply button keeps zero at zero", () => {
  const press = { kind: "multiply" as const, factor: 11 };
  assert.equal(applyButton(press, 123), 1353);
  assert.equal(applyButton(press, 0), 0);
});

test("the divide button rounds down", () => {
  const press = { kind: "divide" as const, factor: 7 };
  assert.equal(applyButton(press, 118), 16);
  assert.equal(applyButton(press, 16), 2);
});

test("the replace button swaps every matching digit", () => {
  assert.equal(applyButton({ kind: "replace", from: 1, to: 8 }, 101), 808);
  assert.equal(applyButton({ kind: "replace", from: 0, to: 8 }, 0), 8);
});

test("the octal button reinterprets octal digits as decimal", () => {
  assert.equal(applyButton({ kind: "octal" }, 123), 173);
  assert.equal(applyButton({ kind: "octal" }, 173), 255);
  assert.equal(applyButton({ kind: "octal" }, 8), 10);
});

test("the backspace button drops the rightmost digit", () => {
  assert.equal(applyButton({ kind: "backspace" }, 26), 2);
  assert.equal(applyButton({ kind: "backspace" }, 2), 0);
  assert.equal(applyButton({ kind: "backspace" }, 0), 0);
});

test("parsing recognises both bracketed and bare button lists", () => {
  assert.deepEqual(parseButtons("[9] [*9] [/2] [1->9] [oct] [bksp]"), [
    { kind: "append", digit: 9 },
    { kind: "multiply", factor: 9 },
    { kind: "divide", factor: 2 },
    { kind: "replace", from: 1, to: 9 },
    { kind: "octal" },
    { kind: "backspace" },
  ]);
  assert.deepEqual(parseButtons("9\n*9\n/2\n1->9\noct\nbksp"), parseButtons("[9] [*9] [/2] [1->9] [oct] [bksp]"));
});

test("with no usable buttons only zero is reachable", () => {
  assert.deepEqual([...reachable([], 3)], [0]);
  assert.equal(part1(""), 0);
});

test("three presses of a single 9 reach 0, 9, 99 and 999", () => {
  assert.deepEqual([...reachable(parseButtons("9"))].sort((a, b) => a - b), [0, 9, 99, 999]);
  assert.equal(part1("9"), 0 + 9 + 99 + 999);
});

test("unknown buttons are rejected", () => {
  assert.throws(() => parseButtons("[nope]"), /unknown microwave button/);
});

test("part 2 of the example microwave is 35332647", () => {
  assert.equal(part2(example), 35332647);
});

test("part 2 keeps pressing until the four-digit screen is exhausted", () => {
  // A single 9 button: 0 -> 9 -> 99 -> 999 -> 9999, then appending would overflow.
  assert.deepEqual([...reachableAll(parseButtons("9"))].sort((a, b) => a - b), [0, 9, 99, 999, 9999]);
  assert.equal(part2("9"), 0 + 9 + 99 + 999 + 9999);
});

test("part 2 never records a value wider than four digits", () => {
  const values = [...reachableAll(parseButtons(example))];
  assert.ok(values.length > 0);
  for (const value of values) assert.ok(value >= 0 && value <= 9999, String(value));
});

test("part 2 with no buttons is just zero", () => {
  assert.equal(part2(""), 0);
});

