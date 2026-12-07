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

/** A light's integer position on the reconstructed square lattice. */
export interface GridCoordinate {
  row: number;
  col: number;
}

/** An anchor light that must sit at a known coordinate once oriented. */
export interface Anchor {
  id: number;
  x: number;
  y: number;
}

/** Shortest-path distances from `start` to every reachable light (BFS). */
function bfsDistances(graph: Graph, start: number): Map<number, number> {
  const distances = new Map<number, number>([[start, 0]]);
  const queue: number[] = [start];

  for (let head = 0; head < queue.length; head += 1) {
    const node = queue[head];
    const distance = distances.get(node) as number;
    for (const neighbor of graph.get(node) ?? []) {
      if (distances.has(neighbor)) continue;
      distances.set(neighbor, distance + 1);
      queue.push(neighbor);
    }
  }

  return distances;
}

/**
 * Reconstruct integer grid coordinates for every light.
 *
 * Place a corner light (degree 2) at `(0, 0)`. Because it is a corner, the BFS
 * distance to any light equals `row + col`. A second corner one edge away on the
 * same side gives a second equation, which separates the two axes:
 *
 *   along = (distFromCorner - distFromNeighborCorner + (side - 1)) / 2
 *   row   = distFromCorner - along
 *   col   = along
 *
 * This yields the true grid up to the 8 symmetries of the square (the ambiguity
 * part 2 later resolves with the three anchor lights).
 */
export function embedGrid(graph: Graph): Map<number, GridCoordinate> {
  const count = graph.size;
  const side = Math.round(Math.sqrt(count));
  if (side * side !== count) {
    throw new Error(`light count ${count} is not a perfect square`);
  }

  let corner = -1;
  for (const [id, neighbors] of graph) {
    if (neighbors.size === 2) {
      corner = id;
      break;
    }
  }
  // Single-light or degenerate manuals have no corner to anchor on.
  if (corner === -1) corner = graph.keys().next().value as number;

  const fromCorner = bfsDistances(graph, corner);

  let neighborCorner = -1;
  for (const [id, neighbors] of graph) {
    if (neighbors.size === 2 && fromCorner.get(id) === side - 1) {
      neighborCorner = id;
      break;
    }
  }
  if (neighborCorner === -1) {
    throw new Error("could not find a second corner to fix the grid axes");
  }

  const fromNeighbor = bfsDistances(graph, neighborCorner);
  const coordinates = new Map<number, GridCoordinate>();
  for (const node of graph.keys()) {
    const distFromCorner = fromCorner.get(node) as number;
    const distFromNeighbor = fromNeighbor.get(node) as number;
    const col = (distFromCorner - distFromNeighbor + (side - 1)) / 2;
    coordinates.set(node, { row: distFromCorner - col, col });
  }

  return coordinates;
}

/** The eight symmetries of a square, acting on an integer `(a, b)` pair. */
const SQUARE_SYMMETRIES: ReadonlyArray<(a: number, b: number) => [number, number]> = [
  (a, b) => [a, b],
  (a, b) => [-a, b],
  (a, b) => [a, -b],
  (a, b) => [-a, -b],
  (a, b) => [b, a],
  (a, b) => [-b, a],
  (a, b) => [b, -a],
  (a, b) => [-b, -a],
];

/**
 * Orient the reconstructed lattice so the anchor lights land on their target
 * coordinates, then report where `targetId` ends up, formatted like `x,y`.
 *
 * Orienting means picking one of the eight square symmetries plus a translation
 * that maps every anchor to its required coordinate. Three non-collinear anchors
 * pin the transform down uniquely; if the anchors leave it ambiguous we surface
 * that instead of guessing.
 */
export function placeLights(
  coordinates: Map<number, GridCoordinate>,
  anchors: Anchor[],
  targetId: number,
): string {
  if (anchors.length < 2) throw new Error("need at least two anchor lights");

  const placed = anchors.map((anchor) => {
    const point = coordinates.get(anchor.id);
    if (!point) throw new Error(`light ${anchor.id} is not in the manual`);
    return point;
  });
  const target = coordinates.get(targetId);
  if (!target) throw new Error(`light ${targetId} is not in the manual`);

  const results = new Set<string>();
  for (const symmetry of SQUARE_SYMMETRIES) {
    const [firstA, firstB] = symmetry(placed[0].row, placed[0].col);
    const translateX = anchors[0].x - firstA;
    const translateY = anchors[0].y - firstB;

    let consistent = true;
    for (let index = 1; index < anchors.length; index += 1) {
      const [a, b] = symmetry(placed[index].row, placed[index].col);
      if (a + translateX !== anchors[index].x || b + translateY !== anchors[index].y) {
        consistent = false;
        break;
      }
    }
    if (!consistent) continue;

    const [targetA, targetB] = symmetry(target.row, target.col);
    const x = targetA + translateX;
    const y = targetB + translateY;
    if (!Number.isInteger(x) || !Number.isInteger(y)) {
      throw new Error(`light ${targetId} landed on a fractional coordinate: ${x},${y}`);
    }
    results.add(`${x},${y}`);
  }

  if (results.size === 0) {
    throw new Error("the anchor lights are inconsistent with the reconstructed grid");
  }
  if (results.size > 1) {
    throw new Error(`the anchors leave the orientation ambiguous: ${[...results].join(" | ")}`);
  }
  return [...results][0];
}

/** Part 1: the id of the light exactly in the middle of the grid. */
export function part1(input: string): number {
  return gridCenter(parseGraph(input));
}

/** The three anchor lights for this puzzle, fixed by the part 2 statement. */
const PART2_ANCHORS: readonly Anchor[] = [
  { id: 1, x: 47, y: 30 },
  { id: 2, x: 29, y: 59 },
  { id: 3, x: 56, y: 35 },
];

/** Part 2: the coordinates (`x,y`) of light 2026 once the grid is oriented. */
export function part2(input: string): string {
  const coordinates = embedGrid(parseGraph(input));
  return placeLights(coordinates, [...PART2_ANCHORS], 2026);
}
