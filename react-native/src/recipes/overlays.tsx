import { type ReactNode, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, type LayoutChangeEvent, Pressable, type StyleProp, StyleSheet, Text, useWindowDimensions, View, type ViewStyle } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useFeel, useFeelColours } from '../feel';
import { flow, useBackButton, useLatest, useOnChange, usePresence } from '../hooks';
import { fadeTo, mix, springTo } from '../motion';
import { projected, resisted } from '../rules';
import { distance, duration, scale } from '../tokens';

type FeelModalProps = {
  isOpen: boolean;
  onClose: () => void;
  /** Whether a tap outside closes it. Turn it off when there is something to lose. */
  closesOutside?: boolean;
  children: ReactNode;
};

/**
 * Recipe: modal. A small box that asks one thing. It grows the last bit into place as the screen dims,
 * and leaves faster than it came. It is silent, because the button that opened it has already spoken.
 *
 * Put it last inside the view it should cover.
 */
export function FeelModal({ isOpen, onClose, closesOutside = true, children }: FeelModalProps) {
  const { isMounted, place, opacity } = usePresence(isOpen);
  useBackButton(isOpen, onClose);
  const fade = useAnimatedStyle(() => ({ opacity: opacity.value }));
  const grow = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.enter + (1 - scale.enter) * place.value }],
  }));
  if (!isMounted) return null;
  return (
    <View style={[StyleSheet.absoluteFill, styles.middle]} pointerEvents={isOpen ? 'box-none' : 'none'} accessibilityViewIsModal={isOpen}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.dim, fade]}>
        <Pressable accessible={false} style={StyleSheet.absoluteFill} onPress={closesOutside ? onClose : undefined} />
      </Animated.View>
      <Animated.View onAccessibilityEscape={onClose} style={[styles.box, grow]}>
        {children}
      </Animated.View>
    </View>
  );
}

type ToastProps = {
  /** The line to show, or null for none. */
  message: string | null;
  onHide: () => void;
  /** Space above it. Pass the safe area's top inset. */
  top?: number;
};

const TOAST_AWAY = 96;

/**
 * Recipe: toast. One short line that drops in from the top, lands softly and leaves by itself. A finger
 * can hold it there or flick it away. VoiceOver reads it out.
 *
 * Only for news that can be missed. An error that needs an answer belongs in a modal.
 */
export function Toast({ message, onHide, top = 8 }: ToastProps) {
  const { settle, haptics, reduceMotion } = useFeel();
  const { ink, paper, faint } = useFeelColours();
  const { isMounted, place, opacity } = usePresence(message !== null);
  // The words stay up while the toast leaves, after `message` has gone back to null.
  const shown = useRef('');
  if (message !== null) shown.current = message;
  const [isHeld, setIsHeld] = useState(false);
  const pull = useSharedValue(0);
  const hide = useLatest(onHide);
  const hideNow = () => hide.current();

  // Gone with a finger still on it: the finger is never heard to lift.
  useEffect(() => {
    if (!isMounted) setIsHeld(false);
  }, [isMounted]);

  useEffect(() => {
    if (message === null) return;
    pull.value = 0;
    haptics.land();
    AccessibilityInfo.announceForAccessibility(message);
  }, [message]);

  // A new message, or a finger, starts the wait again.
  useEffect(() => {
    if (message === null || isHeld) return;
    const timer = setTimeout(hideNow, duration.read);
    return () => clearTimeout(timer);
  }, [message, isHeld]);

  const hold = Gesture.Pan()
    .minDistance(0)
    .onBegin(() => {
      'worklet';
      scheduleOnRN(setIsHeld, true);
    })
    .onUpdate((finger) => {
      'worklet';
      pull.value = finger.translationY < 0 ? finger.translationY : resisted(finger.translationY, 48);
    })
    .onFinalize((finger) => {
      'worklet';
      scheduleOnRN(setIsHeld, false);
      if (projected(pull.value, finger.velocityY) < -distance.rise) scheduleOnRN(hideNow);
      else pull.value = reduceMotion ? 0 : springTo(0, settle);
    });

  const look = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: pull.value - (1 - place.value) * TOAST_AWAY }],
  }));
  if (!isMounted) return null;
  return (
    <View style={[styles.toastPlace, { top }]} pointerEvents="box-none">
      <GestureDetector gesture={hold}>
        <Animated.View style={[styles.toast, { backgroundColor: paper, borderColor: faint }, look]}>
          <Text style={[styles.toastText, { color: ink }]}>{shown.current}</Text>
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

/** An absolute view is never wider than its parent, which here is a small button. This is the room it gets. */
const useRoom = () => Math.min(useWindowDimensions().width - 32, 360);
type Side = 'left' | 'right';
const from = (side: Side): ViewStyle => (side === 'left' ? { left: 0, alignItems: 'flex-start' } : { right: 0, alignItems: 'flex-end' });
/** `left` in a style is mirrored in a right to left layout, and `left` in a transform is not. */
const corner = (side: Side): Side => ((side === 'left') === (flow() === 1) ? 'left' : 'right');

type FeelPopoverProps = {
  isOpen: boolean;
  onClose: () => void;
  /** The thing it grows out of. */
  anchor: ReactNode;
  /** Which side of the anchor it hangs from. */
  edge?: 'top' | 'bottom';
  align?: 'left' | 'right';
  /** For its place in your layout. It sits at the start of its parent unless you give it an `alignSelf`. */
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
};

/**
 * Recipe: popover. A small panel that grows out of the thing you tapped, from the corner nearest to it.
 *
 * It lies over whatever comes after it. If a parent draws later views on top, raise that parent's `zIndex`.
 */
export function FeelPopover({ isOpen, onClose, anchor, edge = 'bottom', align = 'left', style, children }: FeelPopoverProps) {
  const { isMounted, place, opacity } = usePresence(isOpen);
  const room = useRoom();
  useBackButton(isOpen, onClose);
  const grow = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: 0.6 + 0.4 * place.value }],
  }));
  return (
    <View style={[styles.anchor, style, isMounted && styles.raised]}>
      {anchor}
      {isMounted && (
        <>
          {isOpen && <Pressable accessible={false} style={styles.outside} onPress={onClose} />}
          <View
            pointerEvents={isOpen ? 'box-none' : 'none'}
            style={[styles.panel, edge === 'bottom' ? styles.below : styles.above, from(align), { width: room }]}
          >
            <Animated.View
              onAccessibilityEscape={onClose}
              style={[{ transformOrigin: `${corner(align)} ${edge === 'bottom' ? 'top' : 'bottom'}` }, grow]}
            >
              {children}
            </Animated.View>
          </View>
        </>
      )}
    </View>
  );
}

type MenuMorphProps = {
  isOpen: boolean;
  onChange: (isOpen: boolean) => void;
  /** What the closed button says to VoiceOver. */
  accessibilityLabel: string;
  /** The side of the button that stays still while the menu grows. */
  align?: 'left' | 'right';
  label: ReactNode;
  /** For its place in your layout. It sits at the start of its parent unless you give it an `alignSelf`. */
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
};

type Size = { width: number; height: number };
const sizeOf = ({ nativeEvent }: LayoutChangeEvent): Size => ({
  width: nativeEvent.layout.width,
  height: nativeEvent.layout.height,
});

/**
 * Recipe: menu-morph. The button becomes the menu: one shape grows, its label fades out and the choices
 * fade in. Closing runs it back, faster.
 */
export function MenuMorph({ isOpen, onChange, accessibilityLabel, align = 'left', label, style, children }: MenuMorphProps) {
  const { move, leave, haptics, reduceMotion } = useFeel();
  const { paper, faint } = useFeelColours();
  const [closed, setClosed] = useState<Size | null>(null);
  const [open, setOpen] = useState<Size | null>(null);
  const place = useSharedValue(isOpen ? 1 : 0);
  const swap = useSharedValue(isOpen ? 1 : 0);
  const room = useRoom();
  useBackButton(isOpen, () => onChange(false));
  useOnChange(isOpen, (isUp) => {
    swap.value = fadeTo(isUp ? 1 : 0);
    place.value = reduceMotion ? (isUp ? 1 : 0) : springTo(isUp ? 1 : 0, isUp ? move : leave);
  });
  const shape = useAnimatedStyle(() => {
    if (!closed || !open) return {};
    const part = place.value;
    return {
      width: Math.max(mix(part, closed.width, open.width), 0),
      height: Math.max(mix(part, closed.height, open.height), 0),
      borderRadius: Math.max(mix(part, closed.height / 2, 24), 0),
    };
  });
  const labelLook = useAnimatedStyle(() => ({ opacity: 1 - swap.value }));
  const menuLook = useAnimatedStyle(() => ({ opacity: swap.value }));
  const side = align === 'left' ? { left: 0 } : { right: 0 };
  return (
    <View style={[styles.anchor, style, isOpen && styles.raised]}>
      {/* Holds the button's place in the layout. */}
      <View style={styles.hidden} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" onLayout={(e) => setClosed(sizeOf(e))}>
        {label}
      </View>
      {isOpen && <Pressable accessible={false} style={styles.outside} onPress={() => onChange(false)} />}
      <Animated.View style={[styles.shape, side, { backgroundColor: paper, borderColor: faint }, shape]}>
        <Animated.View
          onAccessibilityEscape={() => onChange(false)}
          accessibilityElementsHidden={!isOpen}
          importantForAccessibility={isOpen ? 'auto' : 'no-hide-descendants'}
          pointerEvents={isOpen ? 'box-none' : 'none'}
          style={[styles.menu, from(align), { width: room }, menuLook]}
        >
          <View onLayout={(e) => setOpen(sizeOf(e))}>{children}</View>
        </Animated.View>
        <Animated.View style={[styles.menu, from(align), { width: room }, labelLook]} pointerEvents={isOpen ? 'none' : 'box-none'}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel}
            accessibilityState={{ expanded: isOpen }}
            accessibilityElementsHidden={isOpen}
            onPress={() => {
              haptics.press();
              onChange(true);
            }}
          >
            {label}
          </Pressable>
        </Animated.View>
      </Animated.View>
    </View>
  );
}

const FAR = -3000;

const styles = StyleSheet.create({
  middle: { alignItems: 'center', justifyContent: 'center' },
  dim: { backgroundColor: 'rgba(0,0,0,0.46)' },
  box: { margin: 24 },
  toastPlace: { position: 'absolute', left: 20, right: 20, alignItems: 'center', zIndex: 10 },
  toast: {
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 24,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  toastText: { fontSize: 15, fontWeight: '600', textAlign: 'center' },
  anchor: { alignSelf: 'flex-start' },
  raised: { zIndex: 10 },
  outside: { position: 'absolute', top: FAR, left: FAR, right: FAR, bottom: FAR },
  panel: { position: 'absolute' },
  below: { top: '100%', marginTop: 8 },
  above: { bottom: '100%', marginBottom: 8 },
  hidden: { opacity: 0 },
  shape: { position: 'absolute', top: 0, overflow: 'hidden', borderWidth: 1 },
  // Off by the width of the shape's border, so the label sits exactly over its hidden twin.
  menu: { position: 'absolute', top: -1, margin: 0 },
});
