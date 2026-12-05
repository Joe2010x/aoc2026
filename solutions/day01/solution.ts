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

/** How often does every ID in the inventory list appear? */
export function countIds(input: string): Map<number, number> {
  const counts = new Map<number, number>();
  for (const id of parseInts(input)) {
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  return counts;
}

/**
 * IDs sorted by frequency, most common first.
 * Ties are broken by the ID itself (ascending) so the ranking is deterministic.
 */
export function rankIds(input: string): IdCount[] {
  return [...countIds(input)]
    .map(([id, count]) => ({ id, count }))
    .sort((a, b) => b.count - a.count || a.id - b.id);
}

/**
 * Part 1: multiply together the three IDs that appear most often.
 */
export function part1(input: string): number {
  const ranked = rankIds(input);
  if (ranked.length < 3) {
    throw new Error(`need at least 3 distinct IDs, got ${ranked.length}`);
  }

  const [first, second, third] = ranked as [IdCount, IdCount, IdCount];
  const runnerUp = ranked[3];
  if (runnerUp && runnerUp.count === third.count) {
    // The puzzle always has a unique answer; warn instead of silently guessing.
    console.warn(
      `[day01] ambiguous ranking: ID ${third.id} and ID ${runnerUp.id} both appear ${third.count} times`,
    );
  }

  return first.id * second.id * third.id;
}

/**
 * Part 2 is locked until part 1 has been submitted
 * (https://adventofcode.com/2026/day/1), so this stays a stub for now.
 */
export function part2(_input: string): number {
  throw new Error("day 1 part 2 is still locked - submit part 1 to unlock the text");
}
