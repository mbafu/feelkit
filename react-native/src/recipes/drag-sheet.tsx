import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { type LayoutChangeEvent, Pressable, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { cancelAnimation, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useFeel } from '../feel';
import { useBackButton, useLatest } from '../hooks';
import { fadeTo, springTo } from '../motion';
import { clamp, pullShownAs, resisted, sheetStop } from '../rules';
import { drag, springs } from '../tokens';

type DragSheetProps = {
  isOpen: boolean;
  /** Called with false when it is dragged away or tapped out, and with true if it is caught on its way out. */
  onChange: (isOpen: boolean) => void;
  /** How much of the sheet shows at each resting place, from 0 to 1. It opens at the first one. */
  stops?: readonly number[];
  /** The space left under the sheet. */
  gap?: number;
  children: ReactNode;
};

const FULL = [1] as const;

/**
 * Recipe: sheet-drag-dismiss. A sheet that follows the finger, rests at your stops and leaves at the
 * speed you let go. It can be caught at any moment, even while it is closing.
 *
 * Put it last inside the view it should cover. Drag works from anywhere on the sheet, so do not put a
 * scrolling list inside it. The app needs a GestureHandlerRootView at the top.
 */
export function DragSheet({ isOpen, onChange, stops = FULL, gap = 8, children }: DragSheetProps) {
  const { move, settle, haptics, reduceMotion } = useFeel();
  const [isMounted, setIsMounted] = useState(isOpen);
  const [height, setHeight] = useState(0);
  if (isOpen && !isMounted) setIsMounted(true);

  const travel = height + gap;
  // A new list only when the numbers change, not each time the parent draws.
  const key = stops.join();
  const rests = useMemo(
    () => (stops.length > 0 ? stops : FULL).map((stop) => height * (1 - clamp(stop, 0, 1))),
    [key, height]
  );
  /** How far down the sheet is. 0 is fully open. */
  const y = useSharedValue(10_000);
  const opacity = useSharedValue(0);
  const grabbedAt = useSharedValue(0);
  const isHeld = useSharedValue(false);
  const wasMoving = useSharedValue(false);
  const isMoving = useSharedValue(false);
  const isClosing = useSharedValue(false);
  const isPlaced = useSharedValue(false);
  /** Which of `stops` it rests at. */
  const stopAt = useSharedValue(0);
  const isOpenNow = useLatest(isOpen);
  useBackButton(isOpen, () => onChange(false));

  const unmount = () => {
    // The app said no to the close, or opened it again just as it went.
    if (isOpenNow.current) return comeIn();
    setIsMounted(false);
    setHeight(0);
  };

  const close = (speed?: number) => {
    'worklet';
    isClosing.value = true;
    isMoving.value = true;
    const gone = (finished?: boolean) => {
      'worklet';
      if (!finished) return;
      isMoving.value = false;
      isPlaced.value = false;
      scheduleOnRN(unmount);
    };
    // Snappy in every feel. A calm close leaves the sheet lingering at the bottom edge.
    if (reduceMotion) opacity.value = fadeTo(0, gone);
    else y.value = springTo(travel, springs.snappy, speed, gone);
  };

  const rest = (stop: number, spring: typeof settle, speed?: number) => {
    'worklet';
    isMoving.value = true;
    y.value = springTo(stop, spring, speed, (finished) => {
      'worklet';
      if (finished) isMoving.value = false;
    });
  };

  const comeIn = () => {
    const isFresh = !isPlaced.value;
    isClosing.value = false;
    isPlaced.value = true;
    stopAt.value = 0;
    if (reduceMotion) {
      y.value = rests[0];
      opacity.value = fadeTo(1);
    } else {
      if (isFresh) y.value = travel;
      opacity.value = 1;
      rest(rests[0], move);
    }
  };

  const size = [height, gap, key].join();
  const placedFor = useRef(size);
  useEffect(() => {
    const isResized = placedFor.current !== size;
    placedFor.current = size;
    if (!isMounted || height === 0) return;
    if (!isOpen) {
      if (!isClosing.value) close();
      return;
    }
    if (isHeld.value) return;
    if (isPlaced.value && !isClosing.value) {
      // Already up. If its size or its stops changed, keep it at the same one.
      if (!isResized) return;
      const place = rests[Math.min(stopAt.value, rests.length - 1)] ?? 0;
      if (isMoving.value) rest(place, move);
      else y.value = place;
      return;
    }
    comeIn();
  }, [isOpen, isMounted, size]);

  const letGo = (speed: number) => {
    'worklet';
    isHeld.value = false;
    // Closed by the app while the finger had it, or only touched on its way out.
    if (isClosing.value) {
      close(speed);
      return;
    }
    const stop = sheetStop(y.value, speed, rests, travel);
    if (stop === null) {
      close(speed);
      scheduleOnRN(haptics.pick);
      scheduleOnRN(onChange, false);
      return;
    }
    stopAt.value = Math.max(rests.indexOf(stop), 0);
    if (reduceMotion) {
      // Nothing travels once the finger is up: fade out here, fade in at rest.
      opacity.value = fadeTo(0, (finished) => {
        'worklet';
        if (!finished) return;
        y.value = stop;
        opacity.value = fadeTo(1);
      });
    } else {
      rest(stop, settle, speed);
    }
  };

  const pan = Gesture.Pan()
    .activeOffsetY([-drag.start, drag.start])
    .onBegin(() => {
      'worklet';
      // A touch stops it on finger down, exactly where it is on screen.
      wasMoving.value = isMoving.value && !reduceMotion;
      if (wasMoving.value) {
        cancelAnimation(y);
        isMoving.value = false;
      }
    })
    .onStart((finger) => {
      'worklet';
      isHeld.value = true;
      if (isClosing.value) {
        isClosing.value = false;
        scheduleOnRN(onChange, true);
      }
      cancelAnimation(opacity);
      opacity.value = 1;
      grabbedAt.value = (y.value < 0 ? pullShownAs(y.value, travel) : y.value) - finger.translationY;
    })
    .onUpdate((finger) => {
      'worklet';
      const pull = grabbedAt.value + finger.translationY;
      y.value = pull < 0 ? resisted(pull, travel) : pull;
    })
    .onFinalize((finger, isDone) => {
      'worklet';
      if (isHeld.value) {
        // Above the top the sheet moves slower than the finger does. A cancelled touch has no speed.
        letGo(isDone ? finger.velocityY * (y.value < 0 ? drag.resist : 1) : 0);
      } else if (wasMoving.value) {
        // Touched while moving, and lifted without a drag. A sheet on its way out carries on.
        letGo(0);
      }
      wasMoving.value = false;
    });

  const all = useAnimatedStyle(() => ({ opacity: opacity.value }));
  // The dim has no motion of its own. It reads where the sheet is.
  const dim = useAnimatedStyle(() => ({ opacity: height > 0 ? 0.46 * clamp(1 - y.value / travel, 0, 1) : 0 }));
  const place = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));

  if (!isMounted) return null;
  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.all, all]} pointerEvents="box-none" accessibilityViewIsModal={isOpen}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.dim, dim]} pointerEvents={isOpen ? 'auto' : 'none'}>
        <Pressable accessible={false} style={StyleSheet.absoluteFill} onPress={() => onChange(false)} />
      </Animated.View>
      <GestureDetector gesture={pan}>
        <Animated.View
          onAccessibilityEscape={() => onChange(false)}
          onLayout={(event: LayoutChangeEvent) => setHeight(event.nativeEvent.layout.height)}
          style={[{ marginBottom: gap }, place]}
        >
          <View>{children}</View>
        </Animated.View>
      </GestureDetector>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  all: { justifyContent: 'flex-end' },
  dim: { backgroundColor: '#000000' },
});
