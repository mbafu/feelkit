import { type ComponentRef, type ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { type NativeScrollEvent, type NativeSyntheticEvent, Pressable, StyleSheet, View } from 'react-native';
import Animated, { type SharedValue, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useFeel, useFeelColours } from '../feel';
import { flow, useOnChange } from '../hooks';
import { fadeTo, springTo } from '../motion';
import { clamp } from '../rules';
import { distance, scale } from '../tokens';

type TabSwitchProps<Tab extends string> = {
  selection: Tab;
  /** In the order the bar shows them. */
  tabs: readonly Tab[];
  renderPage: (tab: Tab) => ReactNode;
};

/**
 * Recipe: tab-switch. The new page slides in a little from the side its tab is on, and the old one leaves
 * the other way. Pages stay alive once opened, so each keeps its scroll position.
 *
 * Call it with whatever tab bar you have. The haptic comes with it, so do not add one to the bar.
 */
export function TabSwitch<Tab extends string>({ selection, tabs, renderPage }: TabSwitchProps<Tab>) {
  const { haptics } = useFeel();
  const first = useRef(selection).current;
  const opened = useRef(new Set<Tab>());
  opened.current.add(selection);
  // The tab before this one, known on the same render, so a new page starts from the right side.
  const [tabNow, setTabNow] = useState({ now: selection, before: selection });
  if (tabNow.now !== selection) setTabNow({ now: selection, before: tabNow.now });
  useOnChange(selection, haptics.pick);
  const current = tabs.indexOf(selection);
  return (
    <View style={styles.fill}>
      {tabs.map((tab, index) =>
        opened.current.has(tab) ? (
          <TabPage
            key={tab}
            isShown={tab === selection}
            isFirst={tab === first}
            // The shown page comes from its own side of the one before it.
            side={index < (tab === selection ? tabs.indexOf(tabNow.before) : current) ? -1 : 1}
          >
            {renderPage(tab)}
          </TabPage>
        ) : null
      )}
    </View>
  );
}

type TabPageProps = { isShown: boolean; isFirst: boolean; side: number; children: ReactNode };

function TabPage({ isShown, isFirst, side, children }: TabPageProps) {
  const { move, leave, reduceMotion } = useFeel();
  // The page the app opens on is simply there. One opened later starts off to its side.
  const away = flow() * side * distance.rise;
  const x = useSharedValue(isFirst || reduceMotion ? 0 : away);
  const opacity = useSharedValue(isFirst ? 1 : 0);
  useEffect(() => {
    // Fully out of sight, so it can change sides before it comes back.
    if (isShown && !reduceMotion && opacity.value === 0) x.value = away;
    opacity.value = fadeTo(isShown ? 1 : 0);
    x.value = reduceMotion ? 0 : springTo(isShown ? 0 : away, isShown ? move : leave);
  }, [isShown]);
  const look = useAnimatedStyle(() => ({ opacity: opacity.value, transform: [{ translateX: x.value }] }));
  return (
    <Animated.View
      style={[StyleSheet.absoluteFill, look]}
      pointerEvents={isShown ? 'auto' : 'none'}
      accessibilityElementsHidden={!isShown}
      importantForAccessibility={isShown ? 'auto' : 'no-hide-descendants'}
    >
      {children}
    </Animated.View>
  );
}

type SegmentedSlideProps<Option extends string> = {
  selection: Option;
  options: readonly Option[];
  onChange: (option: Option) => void;
  /** Told whether its option is the picked one. */
  renderLabel: (option: Option, isPicked: boolean) => ReactNode;
};

/** Recipe: segmented-slide. One pill slides between the choices. */
export function SegmentedSlide<Option extends string>({ selection, options, onChange, renderLabel }: SegmentedSlideProps<Option>) {
  const { move, haptics, reduceMotion } = useFeel();
  const { faint } = useFeelColours();
  const [width, setWidth] = useState(0);
  const index = Math.max(options.indexOf(selection), 0);
  const place = useSharedValue(index);
  useOnChange(index, (next) => {
    place.value = reduceMotion ? next : springTo(next, move);
  });
  const segment = width / Math.max(options.length, 1);
  const way = flow();
  const pill = useAnimatedStyle(() => ({ width: segment, transform: [{ translateX: way * place.value * segment }] }));
  return (
    <View style={[styles.switch, { borderColor: faint }]}>
      <View style={styles.row} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
        <Animated.View style={[styles.pill, { backgroundColor: faint }, pill]} />
        {options.map((option) => {
          const isPicked = option === selection;
          return (
            <Pressable
              key={option}
              accessibilityRole="button"
              accessibilityState={{ selected: isPicked }}
              onPress={() => {
                if (isPicked) return;
                haptics.pick();
                onChange(option);
              }}
              style={styles.segment}
            >
              {renderLabel(option, isPicked)}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

type CarouselSnapProps<Item> = {
  items: readonly Item[];
  keyFor: (item: Item) => string;
  cardWidth: number;
  spacing?: number;
  /** Set it to bring a card to the middle yourself. Keep it up to date from `onChange`. */
  current?: number;
  /** Called with the card in the middle, each time it changes. */
  onChange?: (index: number) => void;
  renderCard: (item: Item, index: number) => ReactNode;
};

/**
 * Recipe: carousel-snap. Cards settle one at a time, the ones beside sit slightly back, and each new card
 * ticks. The scrolling is the system's own, so it already feels right under a finger.
 */
export function CarouselSnap<Item>({ items, keyFor, cardWidth, spacing = 12, current: wanted, onChange, renderCard }: CarouselSnapProps<Item>) {
  const { haptics, reduceMotion } = useFeel();
  const [width, setWidth] = useState(0);
  const step = cardWidth + spacing;
  const start = useRef(wanted ?? 0).current;
  const x = useSharedValue(start * step);
  const current = useSharedValue(start);
  /** The card it was sent to, or -1. The ones it passes on the way are not reported. */
  const headedTo = useSharedValue(-1);
  const scroller = useRef<ComponentRef<typeof Animated.ScrollView>>(null);
  const reported = useRef(start);
  const last = Math.max(items.length - 1, 0);
  const moved = (index: number) => {
    reported.current = index;
    haptics.pick();
    onChange?.(index);
  };
  // Before anything else can move it, so a card that has just been reported is never asked for again.
  useLayoutEffect(() => {
    if (wanted === undefined || wanted === reported.current) return;
    const place = clamp(wanted, 0, last);
    headedTo.value = place;
    scroller.current?.scrollTo({ x: place * step, animated: !reduceMotion });
  }, [wanted]);
  const scroll = useAnimatedScrollHandler({
    onBeginDrag: () => {
      headedTo.value = -1;
    },
    onScroll: (event) => {
      x.value = event.contentOffset.x;
      const nearest = clamp(Math.round(event.contentOffset.x / step), 0, last);
      if (headedTo.value >= 0 && nearest !== headedTo.value) return;
      headedTo.value = -1;
      if (nearest !== current.value) {
        current.value = nearest;
        scheduleOnRN(moved, nearest);
      }
    },
  });
  // Room at both ends, so the first and last cards can reach the middle too.
  const margin = Math.max((width - cardWidth) / 2, 0);
  return (
    <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
      <Animated.ScrollView
        ref={scroller}
        horizontal
        contentOffset={{ x: start * step, y: 0 }}
        showsHorizontalScrollIndicator={false}
        snapToInterval={step}
        decelerationRate="fast"
        scrollEventThrottle={16}
        onScroll={scroll as unknown as (event: NativeSyntheticEvent<NativeScrollEvent>) => void}
        contentContainerStyle={{ paddingHorizontal: margin, gap: spacing }}
      >
        {items.map((item, index) => (
          <CarouselCard key={keyFor(item)} index={index} step={step} width={cardWidth} x={x} isStill={reduceMotion}>
            {renderCard(item, index)}
          </CarouselCard>
        ))}
      </Animated.ScrollView>
    </View>
  );
}

type CarouselCardProps = { index: number; step: number; width: number; x: SharedValue<number>; isStill: boolean; children: ReactNode };

function CarouselCard({ index, step, width, x, isStill, children }: CarouselCardProps) {
  const look = useAnimatedStyle(() => {
    const away = isStill ? 0 : clamp(Math.abs(x.value / step - index), 0, 1);
    return { transform: [{ scale: 1 - (1 - scale.aside) * away }] };
  });
  return <Animated.View style={[{ width }, look]}>{children}</Animated.View>;
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  switch: { padding: 4, borderRadius: 28, borderWidth: 1 },
  row: { flexDirection: 'row' },
  pill: { position: 'absolute', left: 0, top: 0, bottom: 0, borderRadius: 24 },
  segment: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
});
