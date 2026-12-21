import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

import {
  PI_ITEM,
  countPreimages,
  parseInstruction,
  parseProgram,
  part1,
  part2,
  preimageIntervals,
  runProgram,
} from "./solution.ts";

const example = readFileSync(join(import.meta.dirname, "input.example.txt"), "utf8");

test("part 1 of the example locates pi at 3545", () => {
  assert.equal(part1(example), "3545");
});

test("the puzzle looks pi up by item number 2026", () => {
  assert.equal(PI_ITEM, 2026n);
});

test("both instruction forms parse, with and without a guard", () => {
  assert.deepEqual(parseInstruction("acc = acc + -3"), {
    kind: "add",
    value: -3n,
    condition: null,
  });
  assert.deepEqual(parseInstruction("acc = 93 - acc"), {
    kind: "reflect",
    value: 93n,
    condition: null,
  });
  assert.deepEqual(parseInstruction("acc = acc + 10 if acc < 100"), {
    kind: "add",
    value: 10n,
    condition: { comparison: "less", value: 100n },
  });
  assert.deepEqual(parseInstruction("acc = 2109 - acc if acc > 1055"), {
    kind: "reflect",
    value: 2109n,
    condition: { comparison: "greater", value: 1055n },
  });
});

test("the documented single instructions behave as stated", () => {
  assert.equal(runProgram(parseProgram("acc = acc + -3"), 11n), 8n);
  assert.equal(runProgram(parseProgram("acc = 93 - acc"), 8n), 85n);
});

test("a guard stops a repeated instruction once its limit is reached", () => {
  const once = "acc = acc + 10 if acc < 100";
  assert.equal(runProgram(parseProgram(once), 90n), 100n);
  assert.equal(runProgram(parseProgram([once, once].join("\n")), 90n), 100n);
  // A `greater` guard behaves the same way downwards.
  const down = "acc = acc + -10 if acc > 100";
  assert.equal(runProgram(parseProgram([down, down].join("\n")), 110n), 100n);
});

test("instructions run strictly from top to bottom", () => {
  const program = parseProgram("acc = acc + 1\nacc = acc + 2\nacc = 10 - acc");
  assert.equal(runProgram(program, 0n), 7n);
});

test("very large values keep every digit", () => {
  const huge = 9007199254740993n; // one past Number.MAX_SAFE_INTEGER
  assert.equal(runProgram(parseProgram(`acc = ${huge} - acc`), 0n), huge);
});

test("parsing skips blank lines, tolerates CRLF and rejects junk", () => {
  assert.equal(part1(example.split(/\r?\n/).join("\r\n")), "3545");
  assert.equal(parseProgram("\nacc = acc + 1\n\nacc = acc + 1\n").length, 2);
  assert.throws(() => parseProgram("acc = acc * 2"), /cannot parse logistics instruction/);
  assert.throws(() => parseProgram("acc = acc + 1 if acc = 100"), /cannot parse logistics instruction/);
  assert.throws(() => parseProgram("\n \n"), /empty/);
});

test("part 2 of the example counts the 40 documented location IDs", () => {
  assert.equal(part2(example), "40");

  const program = parseProgram(example);
  assert.equal(countPreimages(program, PI_ITEM), 40n);
  const ids: number[] = [];
  for (const [low, high] of preimageIntervals(program, PI_ITEM)) {
    for (let id = low; id <= high; id += 1n) ids.push(Number(id));
  }
  assert.deepEqual(ids, [
    412, 415, 416, 421, 422, 423, 424, 429, 430, 433, 438, 441, 442, 447, 448, 449, 450, 455, 456,
    459, 460, 463, 464, 469, 470, 471, 472, 477, 478, 481, 486, 489, 490, 495, 496, 497, 498, 503,
    504, 507,
  ]);
  for (const id of ids) assert.equal(runProgram(program, BigInt(id)), PI_ITEM);
});

test("a guard lets two location IDs share one output", () => {
  const program = parseProgram("acc = acc + 5 if acc < 10");
  assert.deepEqual(preimageIntervals(program, 12n), [
    [7n, 7n],
    [12n, 12n],
  ]);
  assert.equal(countPreimages(program, 12n), 2n);
});

test("a guarded reflection can pair with an untouched ID too", () => {
  const program = parseProgram("acc = 20 - acc if acc < 5");
  assert.deepEqual(preimageIntervals(program, 17n), [
    [3n, 3n],
    [17n, 17n],
  ]);
  assert.equal(countPreimages(program, 17n), 2n);
});

test("unguarded programs have exactly one preimage, which may be negative", () => {
  const program = parseProgram("acc = acc + 3\nacc = 10 - acc");
  assert.deepEqual(preimageIntervals(program, 2026n), [[-2019n, -2019n]]);
  assert.equal(countPreimages(program, 2026n), 1n);
  assert.equal(runProgram(program, -2019n), 2026n);
});

test("touching location IDs are reported as one range", () => {
  const program = parseProgram("acc = acc + 1 if acc < 1000");
  assert.deepEqual(preimageIntervals(program, 1000n), [[999n, 1000n]]);
  assert.equal(countPreimages(program, 1000n), 2n);
  assert.deepEqual(preimageIntervals(program, 995n), [[994n, 994n]]);
  assert.deepEqual(preimageIntervals(program, 1001n), [[1001n, 1001n]]);
});

test("preimages propagate through several guarded steps", () => {
  const program = parseProgram("acc = acc + 2 if acc < 5\nacc = acc + 1");
  assert.deepEqual(preimageIntervals(program, 6n), [
    [3n, 3n],
    [5n, 5n],
  ]);
  for (const id of [3n, 5n]) assert.equal(runProgram(program, id), 6n);
});
