import { springTo } from '../src/motion';
import { kick, springs } from '../src/tokens';

const FRAME = 1000 / 60;
type Running = {
  current: number;
  velocity: number;
  onStart: (self: Running, value: number, now: number, previous?: Running) => void;
  onFrame: (self: Running, now: number) => boolean;
};

/** Where a loose spring is after `ms`, from the textbook. The shake and the pop are both this kind. */
function textbook(spring: { stiffness: number; damping: number }, from: number, speed: number, ms: number) {
  const t = ms / 1000;
  const fade = spring.damping / 2;
  const swing = Math.sqrt(spring.stiffness - fade * fade);
  return Math.exp(-fade * t) * (from * Math.cos(swing * t) + ((speed + fade * from) / swing) * Math.sin(swing * t));
}

const start = (to: number, spring: (typeof springs)['shake'] | (typeof springs)['playful'], from: number, speed?: number, previous?: Running) => {
  const animation = springTo(to, spring, speed) as unknown as Running;
  animation.onStart(animation, from, 0, previous);
  return animation;
};

test.each([
  ['shake', springs.shake, 0, kick.shake],
  ['shake', springs.shake, 0, -kick.shake],
  ['a second push, part way', springs.shake, 6, kick.shake],
  ['pop', springs.playful, 0, kick.pop],
] as const)('a push moves it as a spring should: %s', (_, spring, from, speed) => {
  const animation = start(0, spring, from, speed);
  for (let frame = 1; frame <= 12; frame++) {
    animation.onFrame(animation, frame * FRAME);
    expect(animation.current).toBeCloseTo(textbook(spring, from, speed, frame * FRAME), 6);
  }
});

test('turned round part way, it keeps the speed it had', () => {
  const going = start(1, springs.playful, 0);
  for (let frame = 1; frame <= 6; frame++) going.onFrame(going, frame * FRAME);
  expect(going.velocity).toBeGreaterThan(1);
  const back = start(0, springs.playful, going.current, undefined, { ...going, onStart: going.onStart });
  expect(back.velocity).toBe(going.velocity);
});
