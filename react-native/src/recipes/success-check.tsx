import { type ReactNode, useEffect, useRef } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';
import Animated, { cancelAnimation, type SharedValue, useAnimatedProps, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';
import { useFeel, useFeelColours, useFeelWords } from '../feel';
import { fadeTo, springTo, turning } from '../motion';
import { distance, duration, scale, stagger } from '../tokens';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const AnimatedPath = Animated.createAnimatedComponent(Path);

const SIZE = 88;
const RADIUS = SIZE / 2 - 1.5;
const ROUND = 2 * Math.PI * RADIUS;
const TICK = 'M28.5 45.5 L39.5 56.5 L59.5 34';
const TICK_LENGTH = Math.hypot(11, 11) + Math.hypot(20, 22.5);

/**
 * Recipe: success-check. An arc waits, closes into a ring, a tick draws, and the check fills with a pop.
 * Your words, as children, rise in under it.
 *
 * Set `isDone` only when the work has really finished. Never from the tap, never from a timer, never
 * as a hopeful guess. If it is already true when this appears, the finished check is shown with no
 * motion and no haptic.
 */
export function SuccessCheck({ isDone, children }: { isDone: boolean; children?: ReactNode }) {
  const { move, pop, haptics, reduceMotion } = useFeel();
  const { ink, paper, faint } = useFeelColours();
  const say = useFeelWords();
  const wasDone = useRef(isDone);
  const start = isDone ? 1 : 0;
  const ring = useSharedValue(isDone ? 1 : 0.35);
  const spin = useSharedValue(0);
  const tick = useSharedValue(start);
  const size = useSharedValue(1);
  const fill = useSharedValue(start);
  const fillOpacity = useSharedValue(1);
  const sparks = useSharedValue(start);
  const sparksOpacity = useSharedValue(isDone ? 0 : 1);
  const words = useSharedValue(start);
  const wordsOpacity = useSharedValue(start);

  useEffect(() => {
    if (reduceMotion) cancelAnimation(spin);
    if (isDone || reduceMotion) return;
    spin.value = 0;
    spin.value = turning(360, duration.turn * 2);
  }, [isDone, reduceMotion]);

  useEffect(() => {
    if (wasDone.current === isDone) return;
    wasDone.current = isDone;
    if (!isDone) {
      ring.value = 0.35;
      size.value = 1;
      fillOpacity.value = 1;
      for (const value of [tick, fill, sparks, words, wordsOpacity]) value.value = 0;
      sparksOpacity.value = 1;
      return;
    }
    const timers: ReturnType<typeof setTimeout>[] = [];
    const at = (ms: number, run: () => void) => timers.push(setTimeout(run, ms));
    const land = () => {
      haptics.land();
      AccessibilityInfo.announceForAccessibility(say.done);
    };
    if (reduceMotion) {
      fillOpacity.value = 0;
      fill.value = 1;
      fillOpacity.value = fadeTo(1);
      words.value = 1;
      wordsOpacity.value = fadeTo(1);
      sparksOpacity.value = 0;
      at(duration.fade, land);
    } else {
      fillOpacity.value = 1;
      // A drawn line cannot go past its end, so the ring and tick never take the pop spring.
      ring.value = springTo(1, move);
      at(stagger.beat, () => {
        tick.value = springTo(1, move);
        size.value = springTo(scale.squeeze, move);
      });
      at(stagger.beat * 2, () => {
        land();
        size.value = springTo(1, pop);
        fill.value = springTo(1, move);
        sparks.value = springTo(1, move);
      });
      at(stagger.beat * 3, () => {
        words.value = springTo(1, move);
        wordsOpacity.value = fadeTo(1);
      });
      at(stagger.beat * 4, () => {
        sparksOpacity.value = fadeTo(0);
        // Out of sight behind the finished check.
        cancelAnimation(spin);
      });
    }
    // Leaving the screen cancels what is left, so no haptic arrives late.
    return () => timers.forEach(clearTimeout);
  }, [isDone]);

  const badge = useAnimatedStyle(() => ({ transform: [{ scale: size.value }] }));
  const turn = useAnimatedStyle(() => ({ transform: [{ rotate: `${spin.value - 90}deg` }] }));
  const arc = useAnimatedProps(() => ({ strokeDashoffset: ROUND * (1 - Math.min(ring.value, 1)) }));
  const line = useAnimatedProps(() => ({
    strokeDashoffset: TICK_LENGTH * (1 - Math.min(tick.value, 1)),
    strokeOpacity: tick.value > 0.01 ? 1 : 0,
  }));
  // The hole grows and what is in it stays still, so the tick flips colour as the edge passes.
  const hole = useAnimatedStyle(() => {
    const side = SIZE * Math.min(Math.max(fill.value, 0), 1);
    return { width: side, height: side, borderRadius: side / 2, opacity: fillOpacity.value };
  });
  const still = useAnimatedStyle(() => {
    const side = SIZE * Math.min(Math.max(fill.value, 0), 1);
    return { left: (side - SIZE) / 2, top: (side - SIZE) / 2 };
  });
  const lines = useAnimatedStyle(() => ({
    opacity: wordsOpacity.value,
    transform: [{ translateY: (1 - words.value) * distance.riseSmall }],
  }));

  return (
    <View style={styles.all}>
      <View accessible accessibilityLabel={isDone ? say.done : say.waiting} style={styles.stage}>
        {!reduceMotion &&
          Array.from({ length: 8 }, (_, index) => (
            <Spark key={index} index={index} color={ink} place={sparks} opacity={sparksOpacity} />
          ))}
        <Animated.View style={[styles.badge, badge]}>
          <Animated.View style={turn}>
            <Svg width={SIZE} height={SIZE}>
              <Circle cx={SIZE / 2} cy={SIZE / 2} r={RADIUS} stroke={faint} strokeWidth={3} fill="none" />
              <AnimatedCircle
                cx={SIZE / 2}
                cy={SIZE / 2}
                r={RADIUS}
                stroke={ink}
                strokeWidth={3}
                strokeLinecap="round"
                strokeDasharray={[ROUND, ROUND]}
                fill="none"
                animatedProps={arc}
              />
            </Svg>
          </Animated.View>
          <Svg width={SIZE} height={SIZE} style={StyleSheet.absoluteFill}>
            <AnimatedPath
              d={TICK}
              stroke={ink}
              strokeWidth={4}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={[TICK_LENGTH, TICK_LENGTH]}
              fill="none"
              animatedProps={line}
            />
          </Svg>
          <View style={[StyleSheet.absoluteFill, styles.middle]}>
            <Animated.View style={[styles.hole, { backgroundColor: ink }, hole]}>
              <Animated.View style={[styles.still, still]}>
                <Svg width={SIZE} height={SIZE}>
                  <Path d={TICK} stroke={paper} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" fill="none" />
                </Svg>
              </Animated.View>
            </Animated.View>
          </View>
        </Animated.View>
      </View>
      <Animated.View
        accessibilityElementsHidden={!isDone}
        importantForAccessibility={isDone ? 'auto' : 'no-hide-descendants'}
        style={[styles.words, lines]}
      >
        {children}
      </Animated.View>
    </View>
  );
}

type SparkProps = { index: number; color: string; place: SharedValue<number>; opacity: SharedValue<number> };

function Spark({ index, color, place, opacity }: SparkProps) {
  const isBig = index % 2 === 0;
  const side = isBig ? 6 : 4;
  const look = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [
      { rotate: `${index * 45 - 78}deg` },
      { translateX: (isBig ? 60 : 56) - 16 * (1 - place.value) },
      { scale: Math.max(place.value, 0) },
    ],
  }));
  return <Animated.View style={[styles.spark, { width: side, height: side, borderRadius: side / 2, backgroundColor: color }, look]} />;
}

const styles = StyleSheet.create({
  all: { alignItems: 'center', gap: 28 },
  stage: { width: 126, height: 126, alignItems: 'center', justifyContent: 'center' },
  badge: { width: SIZE, height: SIZE },
  middle: { alignItems: 'center', justifyContent: 'center' },
  hole: { overflow: 'hidden' },
  still: { position: 'absolute' },
  spark: { position: 'absolute' },
  words: { alignItems: 'center' },
});
