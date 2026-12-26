import { type ReactNode, useEffect, useRef, useState } from 'react';
import { I18nManager, Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useFeel, useFeelColours } from '../feel';
import { useBackButton, useOnChange } from '../hooks';
import { fadeTo, mix, springTo } from '../motion';
import { scale } from '../tokens';

export type Slot = { x: number; y: number; width: number; height: number };

type CardToDetailProps = {
  isOpen: boolean;
  onChange: (isOpen: boolean) => void;
  /** The card's frame, measured in the space of the view this is in. */
  slot: Slot;
  /** How tall the cover is once the page is open. */
  coverHeight?: number;
  /** The card's corner radius. */
  radius?: number;
  accessibilityLabel: string;
  /** Fills the space it is given. */
  cover: ReactNode;
  /** Drawn twice, once on the cover and once under it, so the cover's edge wipes one into the other. */
  title: (onCover: boolean) => ReactNode;
  /** The rest of the page. It hangs from the cover's bottom edge. */
  page: ReactNode;
  /** The page's own buttons. It is given the action that goes back. */
  controls: (close: () => void) => ReactNode;
};

/**
 * Recipe: card-to-detail. The page is the card you tapped, opened up, and going back puts it down where
 * you picked it up.
 *
 * Put it last inside the screen that holds the list. Measure the card's place in the list and leave that
 * place empty, so there are never two cards.
 */
export function CardToDetail(props: CardToDetailProps) {
  const { isOpen, onChange, slot: measured, coverHeight: tallest = 349, radius = 28, accessibilityLabel, cover, title, page, controls } = props;
  const { move, leave, haptics, reduceMotion } = useFeel();
  const { paper } = useFeelColours();
  const [whole, setWhole] = useState({ width: 0, height: 0 });
  const [titleHeight, setTitleHeight] = useState(0);
  // On its side a phone is short, and the page still needs room.
  const coverHeight = whole.height > 0 ? Math.min(tallest, whole.height * 0.6) : tallest;
  // A right to left layout reads `left` as `right`, while a measured frame is always from the left.
  const slot = I18nManager.isRTL ? { ...measured, x: whole.width - measured.x - measured.width } : measured;
  /** With Reduce Motion, keeps the still card under the page until the page has faded. */
  const [isOut, setIsOut] = useState(isOpen);
  if (isOpen && !isOut) setIsOut(true);
  useBackButton(isOpen, () => onChange(false));
  /** 0 is the card and 1 is the page. */
  const place = useSharedValue(isOpen ? 1 : 0);
  const fade = useSharedValue(isOpen ? 1 : 0);
  const dip = useSharedValue(1);
  const isOpenNow = useRef(isOpen);
  isOpenNow.current = isOpen;

  // Opened again before it got home: no landing.
  const landed = () => {
    if (isOpenNow.current) return;
    setIsOut(false);
    haptics.land();
  };

  useOnChange(isOpen, (isUp) => {
    // The button goes away as the page opens, so it never hears the finger lift.
    dip.value = springTo(1, move);
    if (reduceMotion) {
      // Nothing travels. The page fades in over the card, and out again.
      if (isUp) {
        place.value = 1;
        fade.value = fadeTo(1);
      } else {
        fade.value = fadeTo(0, (finished) => {
          'worklet';
          if (!finished) return;
          place.value = 0;
          scheduleOnRN(landed);
        });
      }
      return;
    }
    fade.value = fadeTo(isUp ? 1 : 0);
    place.value = springTo(isUp ? 1 : 0, isUp ? move : leave);
  });

  // The landing is felt when the card looks home, which is well before the spring is fully still.
  useEffect(() => {
    if (isOpen || reduceMotion || place.value === 0) return;
    const response = 2 * Math.PI * Math.sqrt(leave.mass / leave.stiffness);
    const timer = setTimeout(landed, response * 1000);
    return () => clearTimeout(timer);
  }, [isOpen]);

  const dim = useAnimatedStyle(() => ({ opacity: reduceMotion ? 0 : fade.value * 0.38 }));
  const frame = useAnimatedStyle(() => ({
    left: mix(place.value, slot.x, 0),
    top: mix(place.value, slot.y, 0),
    width: mix(place.value, slot.width, whole.width),
    height: mix(place.value, slot.height, whole.height),
    borderRadius: Math.max(mix(place.value, radius, 0), 0),
    opacity: reduceMotion && place.value === 1 ? fade.value : 1,
    transform: [{ scale: dip.value }],
  }));
  const coverLook = useAnimatedStyle(() => ({ height: mix(place.value, slot.height, coverHeight) }));
  const titleOn = useAnimatedStyle(() => ({ top: mix(place.value, slot.height - titleHeight, coverHeight) }));
  // The page shrinks with its width, so nothing is cut off on the way.
  const body = useAnimatedStyle(() => ({
    top: mix(place.value, slot.height, coverHeight),
    transform: [{ scale: whole.width > 0 ? mix(place.value, slot.width, whole.width) / whole.width : 1 }],
  }));
  const buttons = useAnimatedStyle(() => ({ opacity: fade.value }));

  const card = (isStill: boolean) => (
    <Animated.View
      style={[
        styles.card,
        { backgroundColor: paper },
        isStill ? { left: slot.x, top: slot.y, width: slot.width, height: slot.height, borderRadius: radius } : frame,
      ]}
      onAccessibilityEscape={() => onChange(false)}
    >
      <Animated.View
        style={[styles.body, { width: whole.width, height: Math.max(whole.height - coverHeight, 0) }, isStill ? styles.away : body]}
        accessibilityElementsHidden={!isOpen}
        importantForAccessibility={isOpen ? 'auto' : 'no-hide-descendants'}
      >
        {page}
      </Animated.View>
      <Animated.View style={[styles.title, isStill ? styles.away : titleOn]} accessibilityElementsHidden={!isOpen}>
        {title(false)}
      </Animated.View>
      <Animated.View style={[styles.cover, isStill ? { height: slot.height } : coverLook]} accessibilityElementsHidden>
        <View style={StyleSheet.absoluteFill}>{cover}</View>
        <Animated.View
          onLayout={(event) => setTitleHeight(event.nativeEvent.layout.height)}
          style={[styles.title, isStill ? { top: slot.height - titleHeight } : titleOn]}
        >
          {title(true)}
        </Animated.View>
      </Animated.View>
      {!isOpen && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={accessibilityLabel}
          style={StyleSheet.absoluteFill}
          onPressIn={() => {
            if (!reduceMotion) dip.value = springTo(scale.press, move);
          }}
          onPressOut={() => {
            dip.value = springTo(1, move);
          }}
          onPress={() => {
            haptics.press();
            onChange(true);
          }}
        />
      )}
      <Animated.View
        style={[styles.controls, { width: whole.width }, isStill ? styles.unseen : buttons]}
        pointerEvents={isOpen ? 'box-none' : 'none'}
        accessibilityElementsHidden={!isOpen}
        importantForAccessibility={isOpen ? 'auto' : 'no-hide-descendants'}
      >
        {controls(() => onChange(false))}
      </Animated.View>
    </Animated.View>
  );

  return (
    <View
      style={StyleSheet.absoluteFill}
      pointerEvents="box-none"
      accessibilityViewIsModal={isOpen}
      onLayout={({ nativeEvent }) => setWhole({ width: nativeEvent.layout.width, height: nativeEvent.layout.height })}
    >
      <Animated.View style={[StyleSheet.absoluteFill, styles.dim, dim]} pointerEvents="none" />
      {reduceMotion && isOut && card(true)}
      {card(false)}
    </View>
  );
}

const styles = StyleSheet.create({
  dim: { backgroundColor: '#000000' },
  card: { position: 'absolute', overflow: 'hidden', borderCurve: 'continuous' },
  cover: { position: 'absolute', left: 0, right: 0, top: 0, overflow: 'hidden' },
  title: { position: 'absolute', left: 0, padding: 20 },
  body: { position: 'absolute', left: 0, transformOrigin: I18nManager.isRTL ? 'right top' : 'left top' },
  controls: { position: 'absolute', left: 0, top: 0 },
  away: { display: 'none' },
  unseen: { opacity: 0 },
});
