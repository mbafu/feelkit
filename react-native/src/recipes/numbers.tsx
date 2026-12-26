import { type ReactNode, useMemo, useRef, useState } from 'react';
import { type StyleProp, StyleSheet, Text, type TextStyle, View, type ViewStyle } from 'react-native';
import Animated, { LayoutAnimationConfig, type SharedValue, useAnimatedProps, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { type HapticName, useFeel, useFeelColours, useFeelWords } from '../feel';
import { push, useOnChange } from '../hooks';
import { fadeTo, springTo } from '../motion';
import { clamp, roll } from '../rules';
import { distance, kick } from '../tokens';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const FIGURES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

type CounterTickerProps = { value: number; format?: (value: number) => string; style?: StyleProp<TextStyle> };

/**
 * Recipe: counter-ticker. Each digit rolls to its new figure, up when the number rises and down when it
 * falls. Only the digits that changed move.
 */
export function CounterTicker({ value, format = (n) => n.toLocaleString(), style }: CounterTickerProps) {
  const text = format(value);
  const characters = [...text];
  return (
    <View accessible accessibilityRole="text" accessibilityLabel={text} style={styles.digits}>
      {characters.map((character, index) => {
        // Counted from the right, so 99 to 100 keeps the ones over the ones.
        const key = characters.length - index;
        return character >= '0' && character <= '9' ? (
          <RollingDigit key={key} digit={Number(character)} number={value} style={style} />
        ) : (
          <Text key={key} style={style}>
            {character}
          </Text>
        );
      })}
    </View>
  );
}

function RollingDigit({ digit, number, style }: { digit: number; number: number; style?: StyleProp<TextStyle> }) {
  const { move, reduceMotion } = useFeel();
  const [height, setHeight] = useState(0);
  /** Keeps counting past 9, so 9 to 0 is one step on and not nine steps back. */
  const goal = useRef(digit);
  const place = useSharedValue(digit);
  const opacity = useSharedValue(1);
  const before = useRef(number);
  useOnChange(digit, (next, previous) => {
    goal.current += roll(previous, next, number >= before.current);
    if (reduceMotion) {
      place.value = goal.current;
      opacity.value = 0;
      opacity.value = fadeTo(1);
    } else {
      place.value = springTo(goal.current, move);
    }
  });
  useOnChange(number, () => {
    before.current = number;
  });
  const look = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return (
    <View style={styles.window}>
      <Text style={[style, styles.figure, height > 0 && styles.hidden]} onLayout={(e) => setHeight(e.nativeEvent.layout.height)}>
        {height > 0 ? 0 : digit}
      </Text>
      {height > 0 && (
        <Animated.View style={[StyleSheet.absoluteFill, look]}>
          {FIGURES.map((figure) => (
            <Figure key={figure} figure={figure} place={place} height={height} style={style} />
          ))}
        </Animated.View>
      )}
    </View>
  );
}

type FigureProps = { figure: number; place: SharedValue<number>; height: number; style?: StyleProp<TextStyle> };

function Figure({ figure, place, height, style }: FigureProps) {
  // Ten figures on a wheel. Each sits at its shortest way round from the one showing.
  const look = useAnimatedStyle(() => {
    const away = (((figure - place.value + 5) % 10) + 10) % 10 - 5;
    return { opacity: Math.abs(away) < 1.5 ? 1 : 0, transform: [{ translateY: away * height }] };
  });
  return <Animated.Text style={[style, styles.figure, styles.stacked, look]}>{figure}</Animated.Text>;
}

type NumberPopProps = {
  trigger: unknown;
  /** Null for numbers that change without the person doing anything. */
  haptic?: HapticName | null;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
};

/** Recipe: number-pop. A small swell each time `trigger` changes, for a count or a badge. */
export function NumberPop({ trigger, haptic = 'press', style, children }: NumberPopProps) {
  const { pop, haptics, reduceMotion } = useFeel();
  const extra = useSharedValue(0);
  useOnChange(trigger, () => {
    if (haptic) haptics[haptic]();
    if (!reduceMotion) push(extra, kick.pop, pop);
  });
  const look = useAnimatedStyle(() => ({ transform: [{ scale: 1 + extra.value }] }));
  return <Animated.View style={[style, look]}>{children}</Animated.View>;
}

/**
 * Recipe: text-swap. The old words lift away and the new ones rise into their place. For a label that
 * changes where it stands, such as "Copy" to "Copied".
 */
export function TextSwap({ children, style }: { children: string; style?: StyleProp<TextStyle> }) {
  const { move, leave, reduceMotion } = useFeel();
  const motion = useMemo(() => {
    const far = reduceMotion ? 0 : distance.riseSmall;
    return {
      entering: () => {
        'worklet';
        return {
          initialValues: { opacity: 0, transform: [{ translateY: far }] },
          animations: { opacity: fadeTo(1), transform: [{ translateY: springTo(0, move) }] },
        };
      },
      exiting: () => {
        'worklet';
        return {
          initialValues: { opacity: 1, transform: [{ translateY: 0 }] },
          animations: { opacity: fadeTo(0), transform: [{ translateY: springTo(-far, leave) }] },
        };
      },
    };
  }, [move, leave, reduceMotion]);
  return (
    <LayoutAnimationConfig skipEntering>
      <View accessible accessibilityRole="text" accessibilityLabel={children} style={styles.swap}>
        <Animated.Text key={children} entering={motion.entering} exiting={motion.exiting} style={style}>
          {children}
        </Animated.Text>
      </View>
    </LayoutAnimationConfig>
  );
}

type ProgressRingProps = { /** From 0 to 1. */ progress: number; size: number; lineWidth?: number; color?: string };

/** Recipe: progress-ring. The ring fills to where the work is. When it closes, it swells once and lands. */
export function ProgressRing({ progress, size, lineWidth = 6, color }: ProgressRingProps) {
  const { move, pop, haptics, reduceMotion } = useFeel();
  const { tint, faint } = useFeelColours();
  const say = useFeelWords();
  const part = Number.isFinite(progress) ? clamp(progress, 0, 1) : 0;
  const radius = (size - lineWidth) / 2;
  const round = 2 * Math.PI * radius;
  const place = useSharedValue(part);
  const extra = useSharedValue(0);
  useOnChange(part, (next, previous) => {
    place.value = reduceMotion ? fadeTo(next) : springTo(next, move);
    // Tenths added up fall just short of 1.
    if (next < 0.999 || previous >= 0.999) return;
    haptics.land();
    if (!reduceMotion) push(extra, kick.pop / 2, pop);
  });
  const arc = useAnimatedProps(() => ({
    strokeDashoffset: round * (1 - clamp(place.value, 0, 1)),
    // A round end shows as a dot even when nothing is drawn.
    strokeOpacity: place.value > 0.001 ? 1 : 0,
  }));
  const look = useAnimatedStyle(() => ({ transform: [{ scale: 1 + extra.value }, { rotate: '-90deg' }] }));
  const shared = { cx: size / 2, cy: size / 2, r: radius, strokeWidth: lineWidth, fill: 'none' };
  return (
    <Animated.View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={say.progress}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(part * 100) }}
      style={[{ width: size, height: size }, look]}
    >
      <Svg width={size} height={size}>
        <Circle {...shared} stroke={faint} />
        <AnimatedCircle {...shared} stroke={color ?? tint} strokeLinecap="round" strokeDasharray={[round, round]} animatedProps={arc} />
      </Svg>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  // Digits are read left to right in every language.
  digits: { flexDirection: 'row', direction: 'ltr' },
  window: { overflow: 'hidden' },
  figure: { fontVariant: ['tabular-nums'], textAlign: 'center' },
  stacked: { position: 'absolute', left: 0, right: 0, top: 0 },
  hidden: { opacity: 0 },
  swap: { alignItems: 'center', justifyContent: 'center' },
});
