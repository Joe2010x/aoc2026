import { normalize } from "../../lib/aoc.ts";

export const meta = {
  day: 6,
  title: "Obscured Airfield",
  url: "https://adventofcode.com/2026/day/6",
};

/** Undirected adjacency list: light id -> set of connected light ids. */
export type Graph = Map<number, Set<number>>;

function ensure(graph: Graph, id: number): Set<number> {
  let neighbors = graph.get(id);
  if (!neighbors) {
    neighbors = new Set<number>();
    graph.set(id, neighbors);
  }
  return neighbors;
}

/**
 * Parse the instruction manual into an undirected graph.
 *
 * Each line is `ID-neighbor,neighbor,...`; connections are not directional, so
 * every edge is recorded in both directions. Lights that only ever appear as a
 * neighbor are still added as nodes.
 */
export function parseGraph(input: string): Graph {
  const graph: Graph = new Map();

  for (const rawLine of normalize(input).split("\n")) {
    const line = rawLine.trim();
    if (line.length === 0) continue;

    const match = /^(\d+)-(.*)$/.exec(line);
    if (!match) throw new Error(`cannot parse wire line: ${JSON.stringify(rawLine)}`);

    const from = Number(match[1]);
    ensure(graph, from);

    for (const token of match[2].split(",")) {
      const part = token.trim();
      if (part.length === 0) continue;

      const to = Number(part);
      if (!Number.isInteger(to)) throw new Error(`not a light id: ${JSON.stringify(part)}`);

      ensure(graph, from).add(to);
      ensure(graph, to).add(from);
    }
  }

  return graph;
}

/**
 * The eccentricity of `start`: the greatest shortest-path distance to any other
 * light. Throws if `start` cannot reach the whole grid (a malformed manual).
 */
export function eccentricity(graph: Graph, start: number): number {
  const distances = new Map<number, number>([[start, 0]]);
  const queue: number[] = [start];
  let farthest = 0;

  for (let head = 0; head < queue.length; head += 1) {
    const node = queue[head];
    const distance = distances.get(node) as number;
    for (const neighbor of graph.get(node) ?? []) {
      if (distances.has(neighbor)) continue;
      distances.set(neighbor, distance + 1);
      farthest = distance + 1;
      queue.push(neighbor);
    }
  }

  if (distances.size !== graph.size) {
    throw new Error(`light ${start} cannot reach the whole grid (${distances.size}/${graph.size})`);
  }
  return farthest;
}

/**
 * The light exactly in the middle of the square grid.
 *
 * On a square grid the middle cell is the unique node with the smallest
 * eccentricity (fewest steps to the farthest light). An odd-sided square has a
 * single center; if two lights tie (an even-sided grid) the puzzle no longer has
 * a well-defined answer, so we surface that instead of guessing.
 */
export function gridCenter(graph: Graph): number {
  if (graph.size === 0) throw new Error("no lights in the manual");

  let bestId = -1;
  let bestEccentricity = Infinity;
  let ties: number[] = [];

  for (const node of graph.keys()) {
    const radius = eccentricity(graph, node);
    if (radius < bestEccentricity) {
      bestEccentricity = radius;
      bestId = node;
      ties = [node];
    } else if (radius === bestEccentricity) {
      ties.push(node);
    }
  }

  if (ties.length > 1) {
    throw new Error(`no unique center: ${ties.length} lights tie at eccentricity ${bestEccentricity}`);
  }
  return bestId;
}

/** Part 1: the id of the light exactly in the middle of the grid. */
export function part1(input: string): number {
  return gridCenter(parseGraph(input));
}

/** Part 2 is unlocked as soon as part 1 is solved on adventofcode.com. */
export function part2(_input: string): number {
  throw new Error("part 2 is still locked");
}
