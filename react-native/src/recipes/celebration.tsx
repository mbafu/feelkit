import { type ReactNode, useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { useFeel, useFeelColours, useFeelWords } from '../feel';
import { useBackButton, usePresence } from '../hooks';
import { fadeTo, springTo } from '../motion';
import { distance, duration, stagger } from '../tokens';

type CelebrationProps = {
  isOpen: boolean;
  onClose: () => void;
  prize: ReactNode;
  words: ReactNode;
  /** The sparks take turns with these. */
  colours?: readonly string[];
};

const SPARKS = 14;

/**
 * Recipe: celebration. The screen dims, the prize pops in with the success haptic, sparks fly once, and then
 * the words rise. Tap anywhere to leave, from the first frame.
 *
 * Put it last inside the view it should cover. Keep it for something that took effort. If it plays every day
 * it stops meaning anything.
 */
export function Celebration({ isOpen, ...rest }: CelebrationProps) {
  const { isMounted, opacity } = usePresence(isOpen);
  useBackButton(isOpen, rest.onClose);
  const fade = useAnimatedStyle(() => ({ opacity: opacity.value }));
  if (!isMounted) return null;
  return (
    <Animated.View style={[StyleSheet.absoluteFill, fade]} pointerEvents={isOpen ? 'auto' : 'none'}>
      <Stage isOpen={isOpen} {...rest} />
    </Animated.View>
  );
}

function Stage({ isOpen, onClose, prize, words, colours }: CelebrationProps) {
  const { move, pop, haptics, reduceMotion } = useFeel();
  const { ink, paper } = useFeelColours();
  const say = useFeelWords();
  const shades = colours && colours.length > 0 ? colours : [ink];
  const prizeSize = useSharedValue(reduceMotion ? 1 : 0.4);
  const prizeOpacity = useSharedValue(reduceMotion ? 1 : 0);
  const sparks = useSharedValue(0);
  const sparksOpacity = useSharedValue(1);
  const wordsRise = useSharedValue(reduceMotion ? 1 : 0);
  const wordsOpacity = useSharedValue(reduceMotion ? 1 : 0);

  useEffect(() => {
    if (!isOpen) return;
    if (reduceMotion) {
      haptics.success();
      return;
    }
    const timers = [
      setTimeout(() => {
        haptics.success();
        prizeSize.value = springTo(1, pop);
        prizeOpacity.value = fadeTo(1);
        sparks.value = springTo(1, move);
      }, duration.fade),
      setTimeout(() => {
        wordsRise.value = springTo(1, move);
        wordsOpacity.value = fadeTo(1);
      }, duration.fade + stagger.beat),
      setTimeout(() => {
        sparksOpacity.value = fadeTo(0);
      }, duration.fade + stagger.beat * 3),
    ];
    // Leaving cancels what is left, so nothing arrives late.
    return () => timers.forEach(clearTimeout);
  }, [isOpen]);

  const prizeLook = useAnimatedStyle(() => ({ opacity: prizeOpacity.value, transform: [{ scale: prizeSize.value }] }));
  const wordsLook = useAnimatedStyle(() => ({
    opacity: wordsOpacity.value,
    transform: [{ translateY: (1 - wordsRise.value) * distance.rise }],
  }));
  return (
    // Takes the tap wherever it lands, words included. The labelled button inside is for VoiceOver.
    <Pressable accessible={false} onPress={onClose} style={styles.all} accessibilityViewIsModal onAccessibilityEscape={onClose}>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: paper, opacity: 0.98 }]} />
      <Pressable accessibilityRole="button" accessibilityLabel={say.close} onPress={onClose} style={StyleSheet.absoluteFill} />
      <View style={styles.middle} pointerEvents="box-none">
        {!reduceMotion && (
          <View style={[StyleSheet.absoluteFill, styles.middle]} pointerEvents="none">
            {Array.from({ length: SPARKS }, (_, index) => (
              <Spark key={index} index={index} color={shades[index % shades.length] ?? ink} place={sparks} opacity={sparksOpacity} />
            ))}
          </View>
        )}
        <Animated.View style={prizeLook} pointerEvents="none">
          {prize}
        </Animated.View>
      </View>
      <Animated.View style={wordsLook} pointerEvents="box-none">
        {words}
      </Animated.View>
    </Pressable>
  );
}

type SparkProps = { index: number; color: string; place: SharedValue<number>; opacity: SharedValue<number> };

function Spark({ index, color, place, opacity }: SparkProps) {
  // Two rings of different reach, so it reads as a burst and not as a clock face.
  const reach = distance.burst * (index % 2 === 0 ? 1 : 0.72);
  const side = index % 3 === 0 ? 10 : 7;
  const look = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [
      { rotate: `${(index * 360) / SPARKS - 90}deg` },
      { translateX: 24 + (reach - 24) * place.value },
      { scale: Math.max(place.value, 0) },
    ],
  }));
  return <Animated.View style={[styles.spark, { width: side, height: side, borderRadius: side / 2, backgroundColor: color }, look]} />;
}

const styles = StyleSheet.create({
  all: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 24, padding: 32 },
  middle: { alignItems: 'center', justifyContent: 'center' },
  spark: { position: 'absolute' },
});
