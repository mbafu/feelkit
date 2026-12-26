import { type AnimationCallback, Easing, ReduceMotion, withDelay, withRepeat, withSpring, withTiming } from 'react-native-reanimated';
import { duration, easing } from './tokens';

export type SpringValues = { readonly stiffness: number; readonly damping: number; readonly mass: number };

// Reanimated skips every animation when Reduce Motion is on, fades included. Each recipe here has its
// own Reduce Motion version that needs its fades, so that switch is turned off and handled by hand.
const reduceMotion = ReduceMotion.Never;

/** The parts of a running Reanimated spring that its types leave out. */
type Running = { velocity?: number; lastTimestamp?: number; initialEnergy?: number };
type Starting = Running & { onStart: (self: Running, value: number, now: number, previous?: Running) => void };

/**
 * `velocity` is in units a second. Leave it out to keep the speed it already has.
 *
 * Reanimated drops any speed that points away from the target, so a thing turned round part way would
 * stop dead, and a thing at home could not be pushed. The start is wrapped here to put the speed back.
 */
export function springTo(to: number, spring: SpringValues, velocity?: number, done?: AnimationCallback): number {
  'worklet';
  const { stiffness, damping, mass } = spring;
  const config = { stiffness, damping, mass, reduceMotion };
  const animation = withSpring(to, velocity === undefined ? config : { ...config, velocity }, done);
  // The first time a style is worked out, Reanimated gives back a plain number and not an animation.
  if (typeof animation !== 'object') return animation;
  const spun = animation as unknown as Starting;
  const start = spun.onStart;
  spun.onStart = (self, value, now, previous) => {
    'worklet';
    start(self, value, now, undefined);
    const speed = velocity ?? previous?.velocity ?? 0;
    self.velocity = speed;
    self.lastTimestamp = previous?.lastTimestamp || now;
    self.initialEnergy = 0.5 * stiffness * (value - to) ** 2 + 0.5 * mass * speed ** 2;
  };
  return animation;
}

/** Opacity never rides a spring. Every fade uses this. */
export function fadeTo(to: number, done?: AnimationCallback) {
  'worklet';
  const [x1, y1, x2, y2] = easing.fade;
  return withTiming(to, { duration: duration.fade, easing: Easing.bezier(x1, y1, x2, y2), reduceMotion }, done);
}

export function after(ms: number, animation: number) {
  'worklet';
  return ms > 0 ? withDelay(ms, animation, reduceMotion) : animation;
}

/** Goes round and round at one speed. */
export function turning(to: number, ms: number) {
  'worklet';
  return withRepeat(withTiming(to, { duration: ms, easing: Easing.linear, reduceMotion }), -1, false, undefined, reduceMotion);
}

/** There and back, for as long as something is waiting. */
export function breathing(to: number, ms: number) {
  'worklet';
  return withRepeat(
    withTiming(to, { duration: ms, easing: Easing.inOut(Easing.quad), reduceMotion }), -1, true, undefined, reduceMotion
  );
}

/**
 * The value part way from one to another. Pass `place.value` in from the style itself: Reanimated only
 * watches the shared values it can see there, and not ones read inside a helper.
 */
export function mix(part: number, from: number, to: number) {
  'worklet';
  return from + (to - from) * part;
}
