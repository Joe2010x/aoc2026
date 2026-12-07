import { normalize } from "../../lib/aoc.ts";

export const meta = {
  day: 4,
  title: "Perilous Pier",
  url: "https://adventofcode.com/2026/day/4",
};

/** The six barcode colors. */
export const COLORS = "roygbv";

/** Marks a color that could not be read; it may be filled with anything. */
export const UNKNOWN = "?";

function assertColor(char: string, barcode: string): void {
  if (char !== UNKNOWN && !COLORS.includes(char)) {
    throw new Error(`unknown barcode color ${JSON.stringify(char)} in ${JSON.stringify(barcode)}`);
  }
}

/** Split the raw input into one non-empty barcode per line (CRLF-safe). */
export function parseBarcodes(input: string): string[] {
  return normalize(input)
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

/**
 * Fewest printer instructions needed to reproduce `barcode`.
 *
 * The printer repeats its instruction string, so a string of length `k` fills
 * position `i` from `pattern[i % k]`. A length `k` is achievable iff all the
 * known colors sharing a residue class (`i % k`) agree — `?` positions impose
 * no constraint. We return the smallest such `k`; `k === length` (one
 * instruction per position) is always achievable, so the loop always returns.
 */
export function minInstructions(barcode: string): number {
  const length = barcode.length;
  if (length === 0) throw new Error("empty barcode");
  for (const char of barcode) assertColor(char, barcode);

  for (let k = 1; k <= length; k += 1) {
    const pattern: (string | undefined)[] = new Array(k).fill(undefined);
    let consistent = true;

    for (let i = 0; i < length; i += 1) {
      const char = barcode[i];
      if (char === UNKNOWN) continue;

      const residue = i % k;
      if (pattern[residue] === undefined) {
        pattern[residue] = char;
      } else if (pattern[residue] !== char) {
        consistent = false;
        break;
      }
    }

    if (consistent) return k;
  }

  return length; // unreachable: k === length is always consistent
}

/** Part 1: total number of printer instructions across every barcode. */
export function part1(input: string): number {
  let total = 0;
  for (const barcode of parseBarcodes(input)) total += minInstructions(barcode);
  return total;
}

/** Join every line of the document into the single giant barcode it describes. */
export function concatenateBarcode(input: string): string {
  return normalize(input).replace(/\s+/g, "");
}

/** Part 2: fewest instructions for the single giant barcode (all whitespace removed). */
export function part2(input: string): number {
  return minInstructions(concatenateBarcode(input));
}
