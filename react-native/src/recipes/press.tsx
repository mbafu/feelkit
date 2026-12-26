import type { ReactNode } from 'react';
import { type GestureResponderEvent, Pressable, type PressableProps, type StyleProp, StyleSheet, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { type HapticName, useFeel, useFeelColours, useFeelWords } from '../feel';
import { flow, push, useOnChange } from '../hooks';
import { fadeTo, springTo } from '../motion';
import { kick, scale, springs } from '../tokens';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/** How strongly a control that cannot be used is drawn. */
const DISABLED = 0.4;

type FeelButtonProps = Omit<PressableProps, 'style' | 'children'> & {
  /** Null for a button that should be silent. */
  haptic?: HapticName | null;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
};

/**
 * Recipe: button-press. The button dips under the finger and the haptic plays when the tap counts,
 * not on finger down, so scrolling past a button stays silent.
 */
export function FeelButton({ haptic = 'press', onPress, onPressIn, onPressOut, style, ...rest }: FeelButtonProps) {
  const { move, haptics, reduceMotion } = useFeel();
  const size = useSharedValue(1);
  const opacity = useSharedValue(1);
  const full = rest.disabled ? DISABLED : 1;
  const look = useAnimatedStyle(() => ({ opacity: opacity.value * full, transform: [{ scale: size.value }] }));
  const dip = (isDown: boolean) => {
    if (reduceMotion) opacity.value = fadeTo(isDown ? 0.7 : 1);
    else size.value = springTo(isDown ? scale.press : 1, move);
  };
  return (
    <AnimatedPressable
      accessibilityRole="button"
      {...rest}
      onPressIn={(event: GestureResponderEvent) => {
        dip(true);
        onPressIn?.(event);
      }}
      onPressOut={(event: GestureResponderEvent) => {
        dip(false);
        onPressOut?.(event);
      }}
      onPress={(event: GestureResponderEvent) => {
        if (haptic) haptics[haptic]();
        onPress?.(event);
      }}
      style={[style, look]}
    />
  );
}

const TRACK = { width: 52, height: 32, inset: 3 };
const KNOB = TRACK.height - TRACK.inset * 2;

type FeelToggleProps = { value: boolean; onValueChange: (value: boolean) => void; accessibilityLabel: string; disabled?: boolean };

/**
 * Recipe: toggle. The knob stretches towards where it is going while a finger is down, then slides.
 * It rides the move spring and never the pop one, because a big bounce would push it out of its track.
 */
export function FeelToggle({ value, onValueChange, accessibilityLabel, disabled }: FeelToggleProps) {
  const { move, haptics, reduceMotion } = useFeel();
  const { faint, tint, knob: onColour } = useFeelColours();
  const place = useSharedValue(value ? 1 : 0);
  const fill = useSharedValue(value ? 1 : 0);
  const stretch = useSharedValue(0);
  useOnChange(value, (isOn) => {
    fill.value = fadeTo(isOn ? 1 : 0);
    place.value = reduceMotion ? (isOn ? 1 : 0) : springTo(isOn ? 1 : 0, move);
  });
  const filled = useAnimatedStyle(() => ({ opacity: fill.value }));
  const way = flow();
  const knob = useAnimatedStyle(() => {
    const width = KNOB + stretch.value;
    return { width, transform: [{ translateX: way * (TRACK.inset + place.value * (TRACK.width - TRACK.inset * 2 - width)) }] };
  });
  const press = (isDown: boolean) => {
    if (!reduceMotion) stretch.value = springTo(isDown ? 6 : 0, move);
  };
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ checked: value, disabled }}
      disabled={disabled}
      hitSlop={8}
      onPressIn={() => press(true)}
      onPressOut={() => press(false)}
      onPress={() => {
        haptics.pick();
        onValueChange(!value);
      }}
      style={[styles.track, { backgroundColor: faint, opacity: disabled ? DISABLED : 1 }]}
    >
      <Animated.View style={[StyleSheet.absoluteFill, styles.pill, { backgroundColor: tint }, filled]} />
      <Animated.View style={[styles.knob, knob]}>
        <Animated.View style={[StyleSheet.absoluteFill, styles.pill, { backgroundColor: onColour }, filled]} />
      </Animated.View>
    </Pressable>
  );
}

const HEART = 'M12 20.3 4.6 13C2.6 11 2.6 7.8 4.6 5.8c2-2 5.1-2 7 0l.4.4.4-.4c2-2 5.1-2 7 0 2 2 2 5.2 0 7.2z';

type FavouriteProps = {
  isOn: boolean;
  onChange: (isOn: boolean) => void;
  /** What is being saved, for VoiceOver. */
  name: string;
  size?: number;
  color?: string;
  /** Your own icon. It is asked for the outline and for the filled one. */
  icon?: (isFilled: boolean) => ReactNode;
};

/**
 * Recipe: favourite. The icon squeezes under the finger, then the filled one springs up from its centre.
 * Turning it off has no bounce. A second tap part way through turns the same springs round.
 */
export function Favourite({ isOn, onChange, name, size = 22, color, icon }: FavouriteProps) {
  const { move, pop, leave, haptics, reduceMotion } = useFeel();
  const { ink } = useFeelColours();
  const say = useFeelWords();
  const squeeze = useSharedValue(1);
  const filled = useSharedValue(isOn ? 1 : 0);
  const opacity = useSharedValue(isOn ? 1 : 0);
  useOnChange(isOn, (on) => {
    if (reduceMotion) {
      filled.value = 1;
      opacity.value = fadeTo(on ? 1 : 0);
    } else {
      if (on && opacity.value === 0) filled.value = 0;
      opacity.value = 1;
      filled.value = springTo(on ? 1 : 0, on ? pop : leave);
    }
  });
  const squeezed = useAnimatedStyle(() => ({ transform: [{ scale: squeeze.value }] }));
  const grown = useAnimatedStyle(() => ({ opacity: opacity.value, transform: [{ scale: Math.max(filled.value, 0) }] }));
  const draw =
    icon ??
    ((isFilled: boolean) => (
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Path d={HEART} fill={isFilled ? (color ?? ink) : 'none'} stroke={color ?? ink} strokeWidth={2} strokeLinejoin="round" />
      </Svg>
    ));
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={say.favourite(name)}
      accessibilityState={{ checked: isOn }}
      onPressIn={() => {
        if (!reduceMotion) squeeze.value = springTo(scale.squeeze, move);
      }}
      onPressOut={() => {
        squeeze.value = springTo(1, move);
      }}
      onPress={() => {
        haptics[isOn ? 'pick' : 'press']();
        onChange(!isOn);
      }}
      style={styles.icon}
    >
      <Animated.View style={squeezed}>
        {draw(false)}
        <Animated.View style={[StyleSheet.absoluteFill, grown]}>{draw(true)}</Animated.View>
      </Animated.View>
    </Pressable>
  );
}

/**
 * Recipe: error-shake. Shakes the field that is wrong, with the error haptic, each time `trigger` changes.
 * Always say what went wrong in words as well. A shake on its own explains nothing.
 */
export function ErrorShake({ trigger, style, children }: { trigger: unknown; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const { haptics, reduceMotion } = useFeel();
  const x = useSharedValue(0);
  const opacity = useSharedValue(1);
  useOnChange(trigger, () => {
    haptics.error();
    if (reduceMotion) {
      opacity.value = fadeTo(0.4, (finished) => {
        'worklet';
        if (finished) opacity.value = fadeTo(1);
      });
    } else {
      push(x, kick.shake, springs.shake);
    }
  });
  const look = useAnimatedStyle(() => ({ opacity: opacity.value, transform: [{ translateX: x.value }] }));
  return <Animated.View style={[style, look]}>{children}</Animated.View>;
}

const styles = StyleSheet.create({
  track: { width: TRACK.width, height: TRACK.height, borderRadius: TRACK.height / 2, justifyContent: 'center' },
  pill: { borderRadius: TRACK.height / 2 },
  knob: {
    height: KNOB,
    borderRadius: KNOB / 2,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 2,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
  },
  icon: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
});
