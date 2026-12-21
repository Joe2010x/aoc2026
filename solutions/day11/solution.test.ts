import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

import { PI_ITEM, parseInstruction, parseProgram, part1, runProgram } from "./solution.ts";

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
