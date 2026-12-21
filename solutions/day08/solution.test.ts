import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

import {
  extend,
  generatePassword,
  letterAt,
  parseWordPass,
  part1,
  part2,
  PART_TWO_SHIFT,
  stepsForLength,
  wordLength,
} from "./solution.ts";

const example = readFileSync(join(import.meta.dirname, "input.example.txt"), "utf8");

/** The 71-letter word the puzzle diagram ends with after step 11. */
const DIAGRAM_WORD = "abcdeacbedccaedebcaecdebcaaccdebcdeaccdebbedeaccdeacbedeaccdceacbedeacc";

test("part 1 of the example password is dceacbed", () => {
  assert.equal(part1(example), "dceacbed");
});

test("part 2 shifts the password start by 100000000000000 and reads edebcaac", () => {
  assert.equal(PART_TWO_SHIFT, 100_000_000_000_000);
  assert.equal(part2(example), "edebcaac");
});

test("the example parameters are parsed from their labelled lines", () => {
  assert.deepEqual(parseWordPass(example), { seed: "abcde", start: 60, length: 8 });
});

test("parsing tolerates CRLF and blank lines", () => {
  const parsed = parseWordPass("Seed: abc\r\n\r\nPassword start: 1\r\nPassword length: 3\r\n");
  assert.deepEqual(parsed, { seed: "abc", start: 1, length: 3 });
});

test("malformed or incomplete parameters are rejected", () => {
  assert.throws(() => parseWordPass("Seed: abcde\nPassword start: 60"), /missing Password length/);
  assert.throws(() => parseWordPass("Seed: abcde\nPassword length: 8"), /missing Password start/);
  assert.throws(() => parseWordPass("Password start: 60\nPassword length: 8"), /missing Seed/);
  assert.throws(() => parseWordPass("Seed: abcde\nPassword start: 0\nPassword length: 8"), /at least 1/);
  assert.throws(() => parseWordPass("Seed: abcde\nnonsense"), /cannot parse word pass line/);
  assert.throws(
    () => parseWordPass("Seed: 123\nPassword start: 1\nPassword length: 1"),
    /cannot parse word pass line/,
  );
});

test("the diagram's steps extend abcde into the documented words", () => {
  assert.equal(extend("abcde", 0), "abcde");
  assert.equal(extend("abcde", 1), "abcdea");
  assert.equal(extend("abcde", 2), "abcdeacb");
  assert.equal(extend("abcde", 3), "abcdeacbedc");
  assert.equal(extend("abcde", 4), "abcdeacbedccaed");
  assert.equal(extend("abcde", 5), "abcdeacbedccaedebcae");
  assert.equal(extend("abcde", 11), DIAGRAM_WORD);
  assert.equal(DIAGRAM_WORD.length, 71);
});

test("word length grows by N on step N", () => {
  assert.equal(wordLength(5, 0), 5);
  assert.equal(wordLength(5, 1), 6);
  assert.equal(wordLength(5, 11), 71);
});

test("stepsForLength returns the fewest steps that reach a position", () => {
  assert.equal(stepsForLength(5, 5), 0);
  assert.equal(stepsForLength(5, 6), 1);
  assert.equal(stepsForLength(5, 7), 2);
  assert.equal(stepsForLength(5, 8), 2);
  assert.equal(stepsForLength(5, 20), 5);
  assert.equal(stepsForLength(5, 71), 11);
  assert.equal(stepsForLength(5, 72), 12);
});

test("letterAt agrees with literally extending the word for every position", () => {
  const word = extend("abcde", 11);
  for (let index = 0; index < word.length; index += 1) {
    assert.equal(letterAt("abcde", 11, index), word[index], `letter ${index}`);
  }
  assert.equal(letterAt("abcde", 0, 0), "a");
  assert.equal(letterAt("abcde", 0, 4), "e");
});

test("letterAt rejects positions outside the extended word", () => {
  assert.throws(() => letterAt("abcde", 0, 5), /past the end of the word/);
  assert.throws(() => letterAt("abcde", 1, 6), /past the end of the word/);
  assert.throws(() => letterAt("abcde", 0, -1), /invalid letter index/);
});

test("a one-letter seed cannot be extended past step 1", () => {
  assert.equal(extend("a", 1), "aa");
  assert.throws(() => extend("a", 2), /too short to extend/);
  assert.equal(generatePassword({ seed: "a", start: 1, length: 1 }), "a");
});

test("the password is read from the 1-based start position", () => {
  assert.equal(generatePassword({ seed: "abcde", start: 1, length: 5 }), "abcde");
  assert.equal(generatePassword({ seed: "abcde", start: 2, length: 3 }), "bcd");
  // Letter 71 is the final letter of the word after 11 steps.
  assert.equal(generatePassword({ seed: "abcde", start: 71, length: 1 }), DIAGRAM_WORD[70]);
  // Start 58 spans the join between the previous 60-letter word and the appended block.
  assert.equal(generatePassword({ seed: "abcde", start: 58, length: 8 }), DIAGRAM_WORD.slice(57, 65));
});

test("random access matches brute-force extension beyond the toy example", () => {
  const seed = "lighthouse";
  const steps = stepsForLength(seed.length, 4000);
  const word = extend(seed, steps);
  assert.ok(word.length >= 4000);
  assert.equal(generatePassword({ seed, start: 3975, length: 26 }), word.slice(3974, 4000));
});

test("a huge password start is answered without building the word", () => {
  const seed = "abcde";
  const start = 10_000_000_000; // the extended word would be about ten gigabytes
  const steps = stepsForLength(seed.length, start + 7);
  assert.ok(steps > 100_000); // extension really is far out of reach for `extend`

  const password = generatePassword({ seed, start, length: 8 });
  assert.equal(password.length, 8);
  assert.match(password, /^[a-e]{8}$/);
  for (let offset = 0; offset < password.length; offset += 1) {
    assert.equal(password[offset], letterAt(seed, steps, start - 1 + offset));
  }
});

/** Step-by-step index walk; the reference the accelerated letterAt is checked against. */
function slowLetterAt(seedLength: number, steps: number, index: number): number {
  let position = index;
  for (let step = steps; step > 0; step -= 1) {
    const previousLength = wordLength(seedLength, step - 1);
    if (position >= previousLength) position = 2 * step - 2 - (position - previousLength);
  }
  return position;
}

test("letterAt agrees with a step-by-step walk at part 2 distances", () => {
  const seed = "lighthouse";
  const start = PART_TWO_SHIFT + 1622; // the example's 60 shifted into part 2 territory
  const steps = stepsForLength(seed.length, start + 16);
  assert.ok(steps > 10_000_000); // a literal walk really is out of reach for `extend`

  for (const offset of [0, 7, 15]) {
    const index = start - 1 + offset;
    const expected = seed[slowLetterAt(seed.length, steps, index)];
    assert.equal(letterAt(seed, steps, index), expected, `letter ${index}`);
  }
});
