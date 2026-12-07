import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

import { concatenateBarcode, minInstructions, parseBarcodes, part1, part2 } from "./solution.ts";

const example = readFileSync(join(import.meta.dirname, "input.example.txt"), "utf8");

test("part 1 of the example barcodes is 16", () => {
  assert.equal(part1(example), 16);
});

test("the documented per-barcode instruction counts", () => {
  assert.equal(minInstructions("rgbrgbrgbr"), 3);
  assert.equal(minInstructions("?rv"), 2);
  assert.equal(minInstructions("o??v???y"), 5);
  assert.equal(minInstructions("??bg?v??"), 4);
  assert.equal(minInstructions("??b?????"), 1);
  assert.equal(minInstructions("???"), 1);
});

test("a fully-legible repeating barcode collapses to its period", () => {
  assert.equal(minInstructions("rgbrgb"), 3);
  assert.equal(minInstructions("rororo"), 2);
  assert.equal(minInstructions("rgb"), 3);
  assert.equal(minInstructions("roygbv"), 6);
});

test("a single color needs a single instruction", () => {
  assert.equal(minInstructions("r"), 1);
  assert.equal(minInstructions("vvvvvv"), 1);
});

test("all-question barcodes need just one instruction", () => {
  assert.equal(minInstructions("?"), 1);
  assert.equal(minInstructions("????????"), 1);
});

test("parsing drops blank lines and handles CRLF", () => {
  assert.deepEqual(parseBarcodes("rgb\r\n\r\n?rv\r\n"), ["rgb", "?rv"]);
});

test("part 1 tolerates CRLF and blank lines between barcodes", () => {
  assert.equal(part1("rgbrgbrgbr\r\n\r\n?rv\r\n"), 5);
});

test("empty barcodes and unknown colors are rejected", () => {
  assert.throws(() => minInstructions(""), /empty barcode/);
  assert.throws(() => minInstructions("rgx"), /unknown barcode color/);
});

const part2Example = [
  "rro??",
  "?g",
  "?g???",
  "??r?????",
  "??g?",
  "??",
  "yy?v?o",
  "???v",
  "b?g??",
  "?y??v?or",
  "????r?o",
  "??",
  "?????",
  "?r??v?r",
].join("\n");

test("part 2 strips all whitespace into a single barcode", () => {
  assert.equal(concatenateBarcode("rg\nb\t?r v\r\n"), "rgb?rv");
});

test("part 2 of the example document is 16", () => {
  assert.equal(part2(part2Example), 16);
});

test("part 2 concatenates across lines into one periodic barcode", () => {
  assert.equal(part2("r\ng\nb\nr\ng\nb"), 3);
});

test("part 2 agrees with the minimal period of the joined barcode", () => {
  const barcode = concatenateBarcode(part2Example);
  assert.equal(part2(part2Example), minInstructions(barcode));
  assert.equal("rrovbrgogryybvro".length, 16);
});

