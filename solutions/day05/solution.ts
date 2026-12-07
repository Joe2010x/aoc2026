import { normalize, sum } from "../../lib/aoc.ts";

export const meta = {
  day: 5,
  title: "Rhythmic Factory",
  url: "https://adventofcode.com/2026/day/5",
};

/** A single fancy-microwave button. */
export type Button =
  | { kind: "append"; digit: number }
  | { kind: "multiply"; factor: number }
  | { kind: "divide"; factor: number }
  | { kind: "replace"; from: number; to: number }
  | { kind: "octal" }
  | { kind: "backspace" };

/**
 * Turn one textual button token (already stripped of the surrounding `[...]`)
 * into a `Button`. Throws on anything that is not a known button.
 */
export function parseButton(token: string): Button {
  if (token === "oct") return { kind: "octal" };
  if (token === "bksp") return { kind: "backspace" };

  let match = /^(\d)->(\d)$/.exec(token);
  if (match) return { kind: "replace", from: Number(match[1]), to: Number(match[2]) };

  match = /^\*(\d+)$/.exec(token);
  if (match) return { kind: "multiply", factor: Number(match[1]) };

  match = /^\/(\d+)$/.exec(token);
  if (match) return { kind: "divide", factor: Number(match[1]) };

  match = /^(\d)$/.exec(token);
  if (match) return { kind: "append", digit: Number(match[1]) };

  throw new Error(`unknown microwave button: ${JSON.stringify(token)}`);
}

/**
 * Read the button list. Supports both the bracketed form shown in the puzzle
 * (`[9] [*9] ...`) and a plain whitespace/newline separated list.
 */
export function parseButtons(input: string): Button[] {
  const text = normalize(input);
  const bracketed = [...text.matchAll(/\[([^\]]+)\]/g)].map((match) => match[1]);
  const tokens = bracketed.length > 0 ? bracketed : text.split(/\s+/).filter((token) => token.length > 0);
  return tokens.map(parseButton);
}

/** Apply a button to the currently displayed value and return the new value. */
export function applyButton(button: Button, value: number): number {
  switch (button.kind) {
    case "append":
      return value === 0 ? button.digit : value * 10 + button.digit;
    case "multiply":
      return value * button.factor;
    case "divide":
      return Math.floor(value / button.factor);
    case "replace":
      return Number(String(value).split(String(button.from)).join(String(button.to)));
    case "octal":
      return Number(value.toString(8));
    case "backspace":
      return Math.floor(value / 10);
  }
}

/**
 * Every distinct value reachable from `0` with at most `maxPresses` presses.
 *
 * This is a breadth-first search that remembers the first (shallowest) time it
 * sees each value: reaching a value with fewer presses leaves strictly more
 * budget to branch from it later, so values are only expanded once.
 */
export function reachable(buttons: Button[], maxPresses = 3): Set<number> {
  const seen = new Set<number>([0]);
  let frontier: number[] = [0];

  for (let press = 0; press < maxPresses && frontier.length > 0; press += 1) {
    const next: number[] = [];
    for (const value of frontier) {
      for (const button of buttons) {
        const produced = applyButton(button, value);
        if (!seen.has(produced)) {
          seen.add(produced);
          next.push(produced);
        }
      }
    }
    frontier = next;
  }

  return seen;
}

/** Part 1: sum of every value reachable in at most three button presses. */
export function part1(input: string): number {
  return sum([...reachable(parseButtons(input))]);
}

/** The biggest value a four-digit screen can show. */
export const MAX_DISPLAY = 9999;

/**
 * Every distinct value reachable from `0` with any number of presses.
 *
 * The screen only shows four digits, so any press that would push the value past
 * `MAX_DISPLAY` does nothing (the value stays where it is). That caps the state
 * space at 0..9999, so a plain breadth-first search to a fixed point finds every
 * reachable number — there is no need to bound the number of presses.
 */
export function reachableAll(buttons: Button[], maxDisplay = MAX_DISPLAY): Set<number> {
  const seen = new Set<number>([0]);
  const queue: number[] = [0];

  for (let head = 0; head < queue.length; head += 1) {
    const value = queue[head];
    for (const button of buttons) {
      const produced = applyButton(button, value);
      // Over-long results (or anything impossible) leave the screen unchanged.
      if (produced < 0 || produced > maxDisplay) continue;
      if (seen.has(produced)) continue;
      seen.add(produced);
      queue.push(produced);
    }
  }

  return seen;
}

/** Part 2: sum of every value reachable in any number of button presses. */
export function part2(input: string): number {
  return sum([...reachableAll(parseButtons(input))]);
}
