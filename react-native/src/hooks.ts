import { useEffect, useRef, useState } from 'react';
import { BackHandler, I18nManager } from 'react-native';
import { type SharedValue, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useFeel } from './feel';
import { fadeTo, type SpringValues, springTo } from './motion';

/** Runs when `value` changes, and not when the component first appears. */
export function useOnChange<T>(value: T, run: (value: T, previous: T) => void) {
  const previous = useRef(value);
  useEffect(() => {
    if (Object.is(previous.current, value)) return;
    const before = previous.current;
    previous.current = value;
    run(value, before);
  });
}

/** Gives a still thing a push. It swings and comes home on its spring. */
export function push(place: SharedValue<number>, speed: number, spring: SpringValues) {
  'worklet';
  // Reanimated skips a spring that is already where it is going, so take it a hair off first.
  if (place.value === 0) place.value = 1e-6;
  place.value = springTo(0, spring, speed);
}

/** Android's back button closes what is on top before it leaves the screen. */
export function useBackButton(isOpen: boolean, close: () => void) {
  const latest = useLatest(close);
  useEffect(() => {
    if (!isOpen) return;
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      latest.current();
      return true;
    });
    return () => listener.remove();
  }, [isOpen]);
}

/** The newest value, for something that runs later. */
export function useLatest<T>(value: T) {
  const latest = useRef(value);
  latest.current = value;
  return latest;
}

/** 1, or -1 in a right to left layout. React Native mirrors `left` and `right` there, but not movement. */
export const flow = () => (I18nManager.isRTL ? -1 : 1);

/**
 * For anything that comes and goes. It stays mounted until it has finished leaving, and turning it
 * round part way keeps its place and speed.
 */
export function usePresence(isOpen: boolean) {
  const { move, leave, reduceMotion } = useFeel();
  const [isMounted, setIsMounted] = useState(isOpen);
  /** 0 is away, 1 is in place. */
  const place = useSharedValue(0);
  const opacity = useSharedValue(0);
  if (isOpen && !isMounted) setIsMounted(true);

  useEffect(() => {
    if (!isMounted) return;
    const gone = () => setIsMounted(false);
    opacity.value = fadeTo(isOpen ? 1 : 0);
    if (reduceMotion) {
      place.value = 1;
      if (!isOpen) {
        opacity.value = fadeTo(0, (finished) => {
          'worklet';
          if (finished) scheduleOnRN(gone);
        });
      }
      return;
    }
    place.value = isOpen
      ? springTo(1, move)
      : springTo(0, leave, undefined, (finished) => {
          'worklet';
          if (finished) scheduleOnRN(gone);
        });
  }, [isOpen, isMounted]);

  // The next opening starts from away, whatever Reduce Motion left behind.
  useEffect(() => {
    if (isMounted) return;
    place.value = 0;
    opacity.value = 0;
  }, [isMounted]);

  return { isMounted, place, opacity };
}
