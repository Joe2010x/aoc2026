import { parseInts } from "../../lib/aoc.ts";

export const meta = {
  day: 1,
  title: "Dusty Shed",
  url: "https://adventofcode.com/2026/day/1",
};

export interface IdCount {
  id: number;
  count: number;
}

/** Which end of the frequency ranking to use. */
export type Extreme = "most" | "least";

/** How often does every ID in the inventory list appear? */
export function countIds(input: string): Map<number, number> {
  const counts = new Map<number, number>();
  for (const id of parseInts(input)) {
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  return counts;
}

/**
 * IDs sorted by frequency, `extreme: "most"` puts the most common first.
 * Ties are broken by the ID itself (ascending) so the ranking is deterministic.
 */
export function rankIds(input: string, extreme: Extreme = "most"): IdCount[] {
  const sign = extreme === "most" ? -1 : 1;
  return [...countIds(input)]
    .map(([id, count]) => ({ id, count }))
    .sort((a, b) => sign * (a.count - b.count) || a.id - b.id);
}

/** Multiply together the three IDs sitting at the requested end of the ranking. */
function productOfExtremeThree(ranked: IdCount[], extreme: Extreme): number {
  if (ranked.length < 3) {
    throw new Error(`need at least 3 distinct IDs, got ${ranked.length}`);
  }

  const [first, second, third] = ranked as [IdCount, IdCount, IdCount];
  const runnerUp = ranked[3];
  if (runnerUp && runnerUp.count === third.count) {
    // The puzzle always has a unique answer; warn instead of silently guessing.
    console.warn(
      `[day01] ambiguous ranking (${extreme}): ID ${third.id} and ID ${runnerUp.id} both appear ${third.count} times`,
    );
  }

  return first.id * second.id * third.id;
}

/**
 * Part 1: multiply together the three IDs that appear most often
 * (the contraptions, gizmos and apparatuses).
 */
export function part1(input: string): number {
  return productOfExtremeThree(rankIds(input, "most"), "most");
}

/**
 * Part 2: multiply together the three IDs that appear least often
 * (the thingamabobs, thingamajigs and screws).
 */
export function part2(input: string): number {
  return productOfExtremeThree(rankIds(input, "least"), "least");
}
