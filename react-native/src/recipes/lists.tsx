import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { type AccessibilityActionEvent, Platform, Pressable, RefreshControl, type ScrollViewProps, type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { cancelAnimation, LinearTransition, ReduceMotion, type SharedValue, useAnimatedProps, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';
import { useFeel, useFeelColours, useFeelWords } from '../feel';
import { flow, useOnChange } from '../hooks';
import { after, breathing, fadeTo, type SpringValues, springTo, turning } from '../motion';
import { clamp, projected, resisted, slot, waitFor } from '../rules';
import { distance, drag, duration, scale } from '../tokens';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const makeRoom = ({ stiffness, damping, mass }: SpringValues) =>
  LinearTransition.springify().stiffness(stiffness).damping(damping).mass(mass).reduceMotion(ReduceMotion.Never);

/**
 * Recipe: row-enter-exit. A new row makes room and fades in. A removed one fades out faster while the
 * rest close the gap. Wrap each row in one, with a stable `key`.
 *
 * To keep the first screen of rows still, wrap the list in Reanimated's `LayoutAnimationConfig skipEntering`.
 */
export function FeelRow({ style, children }: { style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const { move, leave, reduceMotion } = useFeel();
  const motion = useMemo(() => {
    const small = reduceMotion ? 1 : scale.enter;
    return {
      entering: () => {
        'worklet';
        return {
          initialValues: { opacity: 0, transform: [{ scale: small }] },
          animations: { opacity: fadeTo(1), transform: [{ scale: springTo(1, move) }] },
        };
      },
      exiting: () => {
        'worklet';
        return {
          initialValues: { opacity: 1, transform: [{ scale: 1 }] },
          animations: { opacity: fadeTo(0), transform: [{ scale: springTo(small, leave) }] },
        };
      },
      layout: reduceMotion ? undefined : makeRoom(move),
    };
  }, [move, leave, reduceMotion]);
  return (
    <Animated.View entering={motion.entering} exiting={motion.exiting} layout={motion.layout} style={style}>
      {children}
    </Animated.View>
  );
}

export type SwipeAction = {
  title: string;
  color: string;
  icon?: ReactNode;
  /** The row slides right off when a full swipe runs this. Remove it from your list in `onPress`. */
  isDestructive?: boolean;
  onPress: () => void;
};

type SwipeRowProps = {
  /** The last action sits at the edge, and it is the one a full swipe runs. */
  actions: readonly SwipeAction[];
  /** What VoiceOver says for the row. */
  accessibilityLabel: string;
  children: ReactNode;
};

const ACTION = 76;

/**
 * Recipe: swipe-actions. The row follows the finger and shows its buttons. Pull past the line, feel it, and
 * letting go runs the last one. Pull back before letting go and nothing happens.
 *
 * A destructive one leaves with the row. If the row is still there afterwards, because you asked first or it
 * failed, the row comes back.
 *
 * VoiceOver gets every action by name, with no swiping.
 */
export function SwipeRow({ actions, accessibilityLabel, children }: SwipeRowProps) {
  const { move, leave, haptics, reduceMotion } = useFeel();
  const [width, setWidth] = useState(0);
  const openAt = actions.length * ACTION;
  const line = Math.max(width * 0.6, openAt + 40);
  /** How far the row has been pulled to the left. 0 is closed. */
  const pull = useSharedValue(0);
  const grabbedAt = useSharedValue(0);
  const isPast = useSharedValue(false);
  const isGrabbed = useSharedValue(false);
  const way = flow();
  /** 0 shares the space between the buttons. 1 gives it all to the last. */
  const takeover = useSharedValue(0);

  const goTo = (place: number, spring: SpringValues, speed?: number) => {
    'worklet';
    pull.value = reduceMotion ? place : springTo(place, spring, speed);
  };
  const returning = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(returning.current), []);
  const comeBack = () => {
    // Zero or less means someone has already pulled it shut.
    if (isGrabbed.value || pull.value <= 0) return;
    takeover.value = 0;
    goTo(0, move);
  };
  const runLast = () => {
    const last = actions[actions.length - 1];
    if (last?.isDestructive) returning.current = setTimeout(comeBack, duration.turn);
    last?.onPress();
  };
  const isLastDestructive = actions[actions.length - 1]?.isDestructive ?? false;

  const pan = Gesture.Pan()
    .enabled(actions.length > 0)
    .activeOffsetX([-drag.start * 2, drag.start * 2])
    // Mostly up or down means the person is scrolling.
    .failOffsetY([-drag.start * 1.5, drag.start * 1.5])
    .onStart((finger) => {
      'worklet';
      cancelAnimation(pull);
      isGrabbed.value = true;
      grabbedAt.value = pull.value + way * finger.translationX;
    })
    .onUpdate((finger) => {
      'worklet';
      const next = grabbedAt.value - way * finger.translationX;
      pull.value = next < 0 ? resisted(next, ACTION) : Math.min(next, width);
      const isNowPast = next >= line;
      if (isNowPast !== isPast.value) {
        isPast.value = isNowPast;
        takeover.value = reduceMotion ? (isNowPast ? 1 : 0) : springTo(isNowPast ? 1 : 0, move);
        if (isNowPast) scheduleOnRN(haptics.press);
      }
    })
    .onEnd((finger, isDone) => {
      'worklet';
      isGrabbed.value = false;
      const speed = isDone ? -way * finger.velocityX : 0;
      const runs = isPast.value && isDone;
      isPast.value = false;
      if (runs) {
        goTo(isLastDestructive ? width : 0, leave, speed);
        if (!isLastDestructive) takeover.value = 0;
        scheduleOnRN(runLast);
        return;
      }
      takeover.value = 0;
      const isOpening = projected(pull.value, speed) >= openAt / 2;
      goTo(isOpening ? openAt : 0, isOpening ? move : leave, speed);
    });

  const place = useAnimatedStyle(() => ({ transform: [{ translateX: -way * pull.value }] }));
  const behind = useAnimatedStyle(() => ({ width: Math.max(pull.value, 0) }));
  return (
    <GestureDetector gesture={pan}>
      <View
        style={styles.clip}
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
        accessible
        accessibilityLabel={accessibilityLabel}
        accessibilityActions={actions.map(({ title }) => ({ name: title, label: title }))}
        onAccessibilityAction={({ nativeEvent }: AccessibilityActionEvent) =>
          actions.find(({ title }) => title === nativeEvent.actionName)?.onPress()
        }
      >
        <Animated.View style={[styles.behind, behind]}>
          {actions.map((action, index) => (
            <Behind key={action.title} pull={pull} takeover={takeover} count={actions.length} isLast={index === actions.length - 1} color={action.color}>
              <Pressable
                style={styles.action}
                onPress={() => {
                  goTo(0, leave);
                  action.onPress();
                }}
              >
                {action.icon}
                <Text numberOfLines={1} style={styles.actionText}>
                  {action.title}
                </Text>
              </Pressable>
            </Behind>
          ))}
        </Animated.View>
        <Animated.View style={place}>{children}</Animated.View>
      </View>
    </GestureDetector>
  );
}

type BehindProps = { pull: SharedValue<number>; takeover: SharedValue<number>; count: number; isLast: boolean; color: string; children: ReactNode };

function Behind({ pull, takeover, count, isLast, color, children }: BehindProps) {
  const look = useAnimatedStyle(() => {
    const all = Math.max(pull.value, 0);
    const share = all / count;
    const t = clamp(takeover.value, 0, 1);
    return { width: isLast ? share + (all - share) * t : share * (1 - t) };
  });
  return <Animated.View style={[styles.actionBox, { backgroundColor: color }, look]}>{children}</Animated.View>;
}

type ReorderListProps<Item> = {
  items: readonly Item[];
  keyFor: (item: Item) => string;
  /** Called once, when the row is let go. */
  onChange: (items: Item[]) => void;
  /** Rows share one height. */
  rowHeight: number;
  spacing?: number;
  /** What VoiceOver says for the row. */
  labelFor: (item: Item) => string;
  renderRow: (item: Item) => ReactNode;
};

/**
 * Recipe: reorder. Hold a row and it lifts into your hand. The others step aside with a tick each, and it
 * lands where you let go.
 *
 * VoiceOver moves a row with "Move up" and "Move down".
 */
export function ReorderList<Item>({ items, keyFor, onChange, rowHeight, spacing = 8, labelFor, renderRow }: ReorderListProps<Item>) {
  const step = rowHeight + spacing;
  const keys = items.map(keyFor);
  /** The order on screen while a row is in the hand. It becomes the real order on letting go. */
  const order = useSharedValue<string[]>(keys);
  const held = useSharedValue<string | null>(null);
  const joined = keys.join('\n');
  /** Counts the drops, so a drop the app turned down goes back to the real order. */
  const [drops, setDrops] = useState(0);
  useEffect(() => {
    order.value = keys;
    // The row in the hand was taken away by someone else.
    if (held.value !== null && !keys.includes(held.value)) held.value = null;
  }, [joined, drops]);

  const commit = (next: string[]) => {
    if (next.join('\n') === joined) return;
    const byKey = new Map(items.map((item) => [keyFor(item), item]));
    onChange(next.flatMap((key) => byKey.get(key) ?? []));
    setDrops((count) => count + 1);
  };
  const nudge = (index: number, by: number) => {
    const next = [...keys];
    const [key] = next.splice(index, 1);
    if (key === undefined || index + by < 0 || index + by > next.length) return;
    next.splice(index + by, 0, key);
    commit(next);
  };
  return (
    <View style={{ height: Math.max(items.length * step - spacing, 0) }}>
      {items.map((item, index) => (
        <ReorderRow
          key={keyFor(item)}
          id={keyFor(item)}
          index={index}
          count={items.length}
          step={step}
          height={rowHeight}
          order={order}
          held={held}
          label={labelFor(item)}
          onDrop={commit}
          onNudge={(by) => nudge(index, by)}
        >
          {renderRow(item)}
        </ReorderRow>
      ))}
    </View>
  );
}

type ReorderRowProps = {
  id: string;
  index: number;
  count: number;
  step: number;
  height: number;
  order: SharedValue<string[]>;
  held: SharedValue<string | null>;
  label: string;
  onDrop: (order: string[]) => void;
  onNudge: (by: number) => void;
  children: ReactNode;
};

function ReorderRow({ id, index, count, step, height, order, held, label, onDrop, onNudge, children }: ReorderRowProps) {
  const { move, settle, haptics, reduceMotion } = useFeel();
  const say = useFeelWords();
  const y = useSharedValue(index * step);
  const startY = useSharedValue(0);
  const lift = useSharedValue(0);
  /** Keeps the row on top until it has landed. */
  const isTop = useSharedValue(false);

  const pan = Gesture.Pan()
    .activateAfterLongPress(duration.hold)
    .onStart(() => {
      'worklet';
      if (held.value !== null) return;
      cancelAnimation(y);
      held.value = id;
      startY.value = y.value;
      isTop.value = true;
      lift.value = springTo(1, move);
      scheduleOnRN(haptics.press);
    })
    .onUpdate((finger) => {
      'worklet';
      if (held.value !== id) return;
      y.value = startY.value + finger.translationY;
      const from = order.value.indexOf(id);
      const to = slot(y.value, step, count);
      if (from === to || from < 0) return;
      const next = [...order.value];
      next.splice(from, 1);
      next.splice(to, 0, id);
      order.value = next;
      scheduleOnRN(haptics.pick);
    })
    .onFinalize(() => {
      'worklet';
      if (held.value !== id) return;
      held.value = null;
      const home = order.value.indexOf(id) * step;
      y.value = reduceMotion
        ? home
        : springTo(home, settle, undefined, (finished) => {
            'worklet';
            if (finished) isTop.value = false;
          });
      if (reduceMotion) isTop.value = false;
      lift.value = springTo(0, move);
      scheduleOnRN(haptics.land);
      scheduleOnRN(onDrop, order.value);
    });

  // Everyone but the held row springs to its place whenever the order changes.
  const place = useAnimatedStyle(() => {
    const isHeld = held.value === id;
    // A new row is drawn once before the shared order knows about it.
    const known = order.value.indexOf(id);
    const home = (known < 0 ? index : known) * step;
    const top = isHeld || isTop.value ? y.value : reduceMotion ? home : springTo(home, move);
    return {
      zIndex: isTop.value ? 1 : 0,
      shadowOpacity: lift.value * 0.22,
      transform: [{ translateY: top }, { scale: reduceMotion ? 1 : 1 + (scale.lift - 1) * lift.value }],
    };
  });
  // Where the row rests, ready for the next time it is picked up.
  useEffect(() => {
    if (held.value !== id && !isTop.value) y.value = index * step;
  }, [index, step]);

  return (
    <GestureDetector gesture={pan}>
      <Animated.View
        style={[styles.reorderRow, { height }, place]}
        accessible
        accessibilityLabel={label}
        accessibilityActions={[
          ...(index > 0 ? [{ name: 'up', label: say.moveUp }] : []),
          ...(index < count - 1 ? [{ name: 'down', label: say.moveDown }] : []),
        ]}
        onAccessibilityAction={({ nativeEvent }: AccessibilityActionEvent) => {
          haptics.pick();
          onNudge(nativeEvent.actionName === 'up' ? -1 : 1);
        }}
      >
        {children}
      </Animated.View>
    </GestureDetector>
  );
}

type PullToRefreshProps = Omit<
  ScrollViewProps,
  'onScroll' | 'refreshControl' | 'contentInset' | 'contentInsetAdjustmentBehavior' | 'automaticallyAdjustContentInsets'
> & {
  /**
   * Fetch, then hand back the change to make once the page is home. Hand back null when there is nothing
   * new, or when it failed. Show your own message for a failure.
   */
  load: () => Promise<(() => void) | null>;
  /** Space above the ring. Pass the safe area's top inset when the page runs under the status bar. */
  top?: number;
};

/**
 * Recipe: pull-to-refresh. A ring draws closed as you pull and ticks when it is far enough. Let go and the
 * page rests while the ring turns, then goes home, and only then does anything new arrive.
 *
 * Put it below your header, not under a see-through one. It measures the pull from the top of its own frame.
 * iOS only, because it reads the system's own stretch. Android gets its own refresh control.
 */
export function PullToRefresh(props: PullToRefreshProps) {
  return Platform.OS === 'ios' ? <RingRefresh {...props} /> : <SystemRefresh {...props} />;
}

function SystemRefresh({ load, top = 0, ...rest }: PullToRefreshProps) {
  const [isLoading, setIsLoading] = useState(false);
  const refresh = async () => {
    setIsLoading(true);
    const arrive = await load().catch(() => null);
    setIsLoading(false);
    arrive?.();
  };
  return <Animated.ScrollView {...rest} refreshControl={<RefreshControl refreshing={isLoading} onRefresh={refresh} progressViewOffset={top} />} />;
}

function RingRefresh({ load, top = 0, children, ...rest }: PullToRefreshProps) {
  const { move, pop, leave, haptics, reduceMotion } = useFeel();
  /** How far the system has stretched the page. Its own resistance is already in it. */
  const native = useSharedValue(0);
  /** True while this view, not the system, decides where a stretched page sits. */
  const isTaken = useSharedValue(false);
  const isTouching = useSharedValue(false);
  const grab = useSharedValue(0);
  /** The page sits at `page + finger`. The finger's part is never animated while it is down. */
  const finger = useSharedValue(0);
  const page = useSharedValue(0);
  const isLoading = useSharedValue(false);
  const hasLanded = useSharedValue(false);
  const head = useSharedValue(0);
  const tail = useSharedValue(0);
  const spin = useSharedValue(0);
  const ringOpacity = useSharedValue(1);
  const pageOpacity = useSharedValue(1);

  /** Stops the ring once it is out of sight, unless a new pull has begun. */
  const stopRing = () => {
    'worklet';
    if (isTouching.value || isLoading.value) return;
    cancelAnimation(spin);
    spin.value = 0;
    head.value = 0;
    tail.value = 0;
  };

  /** The same for news, no news and a failure. `arrive` still runs if the page is caught on its way. */
  const goHome = (wasLoading: boolean, arrived?: () => void) => {
    'worklet';
    if (!wasLoading) {
      // Nothing was loaded: the ring draws back as the page closes the gap.
      if (reduceMotion) {
        finger.value = 0;
        stopRing();
        return;
      }
      if (!isTouching.value) finger.value = springTo(0, leave);
      head.value = springTo(0, leave, undefined, stopRing);
      return;
    }
    if (reduceMotion) {
      ringOpacity.value = fadeTo(0);
      pageOpacity.value = fadeTo(0, () => {
        'worklet';
        page.value = 0;
        if (!isTouching.value) finger.value = 0;
        stopRing();
        if (arrived) scheduleOnRN(arrived);
        pageOpacity.value = fadeTo(1);
      });
      return;
    }
    ringOpacity.value = fadeTo(0);
    if (!isTouching.value) finger.value = springTo(0, leave);
    page.value = springTo(0, leave, undefined, () => {
      'worklet';
      stopRing();
      if (arrived) scheduleOnRN(arrived);
    });
  };

  const say = useFeelWords();
  const isBusy = useRef(false);
  const fetchNow = async () => {
    if (isBusy.current) return;
    isBusy.current = true;
    // The ring shows for one full turn at least, so a quick load does not flash.
    const least = new Promise<void>((done) => setTimeout(done, duration.turn));
    const arrive = await load().catch(() => null);
    await least;
    isBusy.current = false;
    isLoading.value = false;
    goHome(true, () => arrive?.());
  };

  const startLoading = () => {
    'worklet';
    if (isLoading.value) return;
    isLoading.value = true;
    ringOpacity.value = 1;
    head.value = 1;
    if (reduceMotion) {
      page.value = distance.pull;
      finger.value = 0;
      ringOpacity.value = breathing(0.35, duration.turn / 2);
    } else {
      // A small thing in a short drop, so it can take the bigger bounce.
      page.value = springTo(distance.pull, pop);
      finger.value = springTo(0, pop);
      tail.value = springTo(0.35, move);
      spin.value = 0;
      spin.value = turning(360, duration.turn);
    }
    scheduleOnRN(fetchNow);
  };

  const follow = () => {
    'worklet';
    finger.value = Math.max(0, native.value - grab.value);
    if (isLoading.value) return;
    // The ring waits for the first third, until there is room to draw it.
    const start = distance.pull / 3;
    head.value = clamp((finger.value - start) / (distance.pull - start), 0, 1);
    if (head.value === 1 && !hasLanded.value) {
      hasLanded.value = true;
      scheduleOnRN(haptics.land);
    }
  };

  const scroll = useAnimatedScrollHandler({
    onBeginDrag: () => {
      'worklet';
      isTouching.value = true;
      hasLanded.value = false;
      // Caught while the system is still settling: count from here, so nothing jumps.
      grab.value = isTaken.value ? native.value : 0;
      isTaken.value = true;
      if (!isLoading.value) {
        cancelAnimation(spin);
        spin.value = 0;
        ringOpacity.value = 1;
        tail.value = 0;
      }
      follow();
    },
    onScroll: (event) => {
      'worklet';
      native.value = Math.max(0, -event.contentOffset.y);
      if (isTouching.value) follow();
      else if (native.value === 0) isTaken.value = false;
    },
    onEndDrag: () => {
      'worklet';
      isTouching.value = false;
      // A normal scroll: leave the system's own bounce alone.
      if (native.value === 0) isTaken.value = false;
      if (finger.value <= 0) return;
      if (isLoading.value) finger.value = reduceMotion ? 0 : springTo(0, leave);
      else if (finger.value >= distance.pull) startLoading();
      else goHome(false);
    },
  });

  const content = useAnimatedStyle(() => ({
    opacity: pageOpacity.value,
    transform: [{ translateY: page.value + finger.value - (isTaken.value ? native.value : 0) }],
  }));
  const ring = useAnimatedStyle(() => ({
    opacity: Math.min(1, head.value * 3) * ringOpacity.value,
    // Half way down the gap the pull has opened.
    transform: [{ translateY: (page.value + finger.value) / 2 - 16 }, { rotate: `${spin.value - 90}deg` }],
  }));
  return (
    <View
      style={styles.fill}
      accessibilityActions={[{ name: 'refresh', label: say.refresh }]}
      onAccessibilityAction={() => startLoading()}
    >
      <Animated.ScrollView {...rest} onScroll={scroll} scrollEventThrottle={1} contentInsetAdjustmentBehavior="never">
        <Animated.View style={content}>{children}</Animated.View>
      </Animated.ScrollView>
      <Animated.View pointerEvents="none" style={[styles.ring, { top }, ring]}>
        <Arc head={head} tail={tail} />
      </Animated.View>
    </View>
  );
}

const ROUND = 2 * Math.PI * 14;

function Arc({ head, tail }: { head: SharedValue<number>; tail: SharedValue<number> }) {
  const { ink, faint } = useFeelColours();
  const arc = useAnimatedProps(() => {
    const length = Math.max(head.value - tail.value, 0) * ROUND;
    return { strokeDasharray: [length, ROUND], strokeDashoffset: -tail.value * ROUND };
  });
  return (
    <Svg width={32} height={32}>
      <Circle cx={16} cy={16} r={14} stroke={faint} strokeWidth={3} fill="none" />
      <AnimatedCircle cx={16} cy={16} r={14} stroke={ink} strokeWidth={3} strokeLinecap="round" fill="none" animatedProps={arc} />
    </Svg>
  );
}

type SkeletonToContentProps = { isLoading: boolean; skeleton: ReactNode; children: ReactNode };

/**
 * Recipe: skeleton-to-content. Grey shapes breathe while you wait, then the real thing rises through them.
 * Give both the same size, so nothing jumps.
 */
export function SkeletonToContent({ isLoading, skeleton, children }: SkeletonToContentProps) {
  const { move, reduceMotion } = useFeel();
  const say = useFeelWords();
  const [showsSkeleton, setShowsSkeleton] = useState(isLoading);
  if (isLoading && !showsSkeleton) setShowsSkeleton(true);
  const breath = useSharedValue(1);
  const wait = useSharedValue(isLoading ? 1 : 0);
  const rise = useSharedValue(isLoading ? 0 : 1);
  const opacity = useSharedValue(isLoading ? 0 : 1);
  useEffect(() => {
    if (isLoading) {
      // Slow and only in opacity, so it is safe with Reduce Motion on.
      breath.value = 1;
      breath.value = breathing(0.45, duration.turn);
    } else {
      cancelAnimation(breath);
    }
  }, [isLoading]);
  useOnChange(isLoading, (isWaiting) => {
    if (isWaiting) {
      wait.value = 1;
      opacity.value = 0;
      rise.value = 0;
      return;
    }
    const gone = () => setShowsSkeleton(false);
    wait.value = fadeTo(0, (finished) => {
      'worklet';
      if (finished) scheduleOnRN(gone);
    });
    opacity.value = fadeTo(1);
    rise.value = reduceMotion ? 1 : springTo(1, move);
  });
  const waiting = useAnimatedStyle(() => ({ opacity: wait.value * breath.value }));
  const loaded = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: (1 - rise.value) * distance.riseSmall }],
  }));
  return (
    <View>
      {!isLoading && <Animated.View style={loaded}>{children}</Animated.View>}
      {showsSkeleton && (
        <Animated.View
          accessible={isLoading}
          accessibilityLabel={say.loading}
          pointerEvents="none"
          style={[!isLoading && StyleSheet.absoluteFill, waiting]}
        >
          {skeleton}
        </Animated.View>
      )}
    </View>
  );
}

type StaggeredRevealProps = {
  /** This item's place among the new ones. Null means it is not new, so it does not move. */
  index: number | null;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
};

/**
 * Recipe: staggered-reveal. New items arrive one after another, top first. Items past the fifth arrive with
 * the fifth, so a long list is never slow. In a list that builds its rows as you scroll, pass null past the
 * first screenful, or later rows arrive late.
 */
export function StaggeredReveal({ index, style, children }: StaggeredRevealProps) {
  const { move, reduceMotion } = useFeel();
  const isNew = index !== null;
  const rise = useSharedValue(isNew && !reduceMotion ? 0 : 1);
  const opacity = useSharedValue(isNew ? 0 : 1);
  useEffect(() => {
    if (index === null) return;
    const wait = reduceMotion ? 0 : waitFor(index);
    opacity.value = after(wait, fadeTo(1));
    if (!reduceMotion) rise.value = after(wait, springTo(1, move));
  }, []);
  const look = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: (1 - rise.value) * distance.rise }],
  }));
  return <Animated.View style={[style, look]}>{children}</Animated.View>;
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  clip: { overflow: 'hidden' },
  behind: { position: 'absolute', right: 0, top: 0, bottom: 0, flexDirection: 'row' },
  actionBox: { overflow: 'hidden' },
  action: { flex: 1, minWidth: ACTION, alignItems: 'center', justifyContent: 'center', gap: 4 },
  actionText: { color: '#FFFFFF', fontSize: 12, fontWeight: '600' },
  reorderRow: {
    position: 'absolute',
    left: 0,
    right: 0,
    shadowColor: '#000',
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
  },
  ring: { position: 'absolute', alignSelf: 'center' },
});
