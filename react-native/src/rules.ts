import { drag, stagger } from './tokens';

// The sums behind every drag, with no views in them, so they can be tested.
// The Swift package has the same functions in DragRule.swift. Both run tokens/rule-cases.json.

export function clamp(value: number, low: number, high: number) {
  'worklet';
  return Math.min(Math.max(value, low), high);
}

/** Where it would be a moment from now. One number for slow drags and for flicks. Speed is in points a second. */
export function projected(place: number, speed: number) {
  'worklet';
  return place + speed * drag.lookAhead;
}

/** Past an edge, the further you pull the less it moves. `room` is the size of the thing being pulled. */
export function resisted(pull: number, room: number) {
  'worklet';
  if (room <= 0) return 0;
  const part = room * (1 - 1 / (1 + (Math.abs(pull) * drag.resist) / room));
  return pull < 0 ? -part : part;
}

/** The other way round: the pull that would show as `shown`. Needed when it is caught past the edge. */
export function pullShownAs(shown: number, room: number) {
  'worklet';
  if (room <= 0) return 0;
  const part = Math.min(Math.abs(shown) / room, 0.99);
  const pull = (room / drag.resist) * (1 / (1 - part) - 1);
  return shown < 0 ? -pull : pull;
}

/**
 * Where a sheet goes when the finger lifts. Null means it closes.
 * `stops` are how far down it may rest, from 0 at fully open. `travel` is how far down closed is.
 */
export function sheetStop(y: number, speed: number, stops: readonly number[], travel: number): number | null {
  'worklet';
  const lowest = stops.length > 0 ? Math.max(...stops) : 0;
  const next = projected(y, speed);
  if (next >= lowest + (travel - lowest) * drag.closeAt) return null;
  let best = stops[0] ?? 0;
  for (const stop of stops) if (Math.abs(stop - next) < Math.abs(best - next)) best = stop;
  return best;
}

/** Which row a dragged row is over. */
export function slot(y: number, step: number, count: number) {
  'worklet';
  if (step <= 0 || count <= 0) return 0;
  return clamp(Math.round(y / step), 0, count - 1);
}

/** How far a digit rolls to get from one figure to the next, the way the number is going. */
export function roll(from: number, to: number, isRising: boolean) {
  'worklet';
  const up = (((to - from) % 10) + 10) % 10;
  return isRising || up === 0 ? up : up - 10;
}

/** When an item in a list starts, in milliseconds. Past the last step they all arrive together. */
export function waitFor(index: number) {
  'worklet';
  return clamp(index, 0, stagger.most - 1) * stagger.item;
}
