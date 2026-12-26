import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { FeelButton, MenuMorph, PullToRefresh } from 'feelkit';
import { createContext, type ReactNode, useContext, useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Image,
  ScrollView,
  type ScrollViewInstance,
  type StyleProp,
  StyleSheet,
  Text,
  type TextProps,
  useWindowDimensions,
  View,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDemo, useKeyboard } from './demo';
import { Icon, type IconName } from './icons';
import { avatars, type Person, type PhotoName, photos } from './photos';
import { FeelSheet, useFeel } from './recipes/feel';
import { radius, text, useColours } from './theme';

// Pieces used on more than one tab.

type TxtProps = TextProps & { kind: keyof typeof text; color?: string };

export function Txt({ kind, color, style, ...rest }: TxtProps) {
  const colour = useColours();
  return (
    <Text {...rest} dynamicTypeRamp={text[kind].ramp} style={[text[kind].style, { color: color ?? colour.ink }, style]} />
  );
}

/** True at Apple's five accessibility text sizes, where side by side layouts stop fitting. */
export const useIsLargeText = () => useWindowDimensions().fontScale > 1.4;

export function useIsSolid() {
  const [isSolid, setIsSolid] = useState(false);
  useEffect(() => {
    let isCurrent = true;
    AccessibilityInfo.isReduceTransparencyEnabled().then((value) => isCurrent && setIsSolid(value));
    const listener = AccessibilityInfo.addEventListener('reduceTransparencyChanged', setIsSolid);
    return () => {
      isCurrent = false;
      listener.remove();
    };
  }, []);
  return isSolid;
}

type GlassProps = { kind: 'clear' | 'bar'; style?: StyleProp<ViewStyle>; children: ReactNode };

/** Apple's glass with the design system's fill and edge. Solid with Reduce Transparency on, or before iOS 26. */
export function Glass({ kind, style, children }: GlassProps) {
  const colour = useColours();
  const isSolid = useIsSolid() || !isLiquidGlassAvailable();
  const solid = kind === 'clear' ? colour.surfaceRaised : colour.surface;
  const fill = kind === 'clear' ? colour.glassClear : colour.glassSheet;
  return (
    <View style={[styles.pill, !isSolid && styles.shadow, style]}>
      {!isSolid && <GlassView glassEffectStyle="regular" style={[StyleSheet.absoluteFill, styles.pill]} />}
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          styles.pill,
          styles.edge,
          { backgroundColor: isSolid ? solid : fill, borderColor: isSolid ? colour.inkSoft : colour.glassClearEdge },
        ]}
      />
      {children}
    </View>
  );
}

export function Photo({ name, style }: { name: PhotoName; style: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.photo, style]}>
      <Image source={photos[name]} accessible={false} resizeMode="cover" style={styles.fill} />
    </View>
  );
}

export function Avatar({ name, size = 44 }: { name: Person; size?: number }) {
  return <Image source={avatars[name]} accessible={false} style={{ width: size, height: size, borderRadius: size / 2 }} />;
}

export function RoundIcon({ name }: { name: IconName }) {
  const colour = useColours();
  return (
    <Glass kind="clear" style={styles.round}>
      <Icon name={name} color={colour.ink} />
    </Glass>
  );
}

/** Opens the list of recipes over the whole app. */
export const GalleryContext = createContext<() => void>(() => {});

/** The search button and the names it can find. */
export function SearchButton(search: { place: string; names: string[]; found: (name: string) => void }) {
  const { find } = useDemo();
  return (
    <FeelButton accessibilityLabel="Search" onPress={() => find(search)}>
      <RoundIcon name="search" />
    </FeelButton>
  );
}

/** The add button, which becomes a menu. */
export function AddMenu({ choices, onAdd }: { choices: string[]; onAdd: (choice: string) => void }) {
  const colour = useColours();
  const [isOpen, setIsOpen] = useState(false);
  return (
    <MenuMorph
      isOpen={isOpen}
      onChange={setIsOpen}
      accessibilityLabel="Add"
      align="right"
      style={{ alignSelf: 'center' }}
      label={
        <View style={styles.round}>
          <Icon name="add" color={colour.ink} />
        </View>
      }
    >
      <View style={styles.menu}>
        {choices.map((choice) => (
          <FeelButton
            key={choice}
            style={styles.menuItem}
            onPress={() => {
              setIsOpen(false);
              onAdd(choice);
            }}
          >
            <Txt kind="body">{choice}</Txt>
          </FeelButton>
        ))}
      </View>
    </MenuMorph>
  );
}

type TabPageProps = {
  title: string;
  action: ReactNode;
  bar?: ReactNode;
  /** Set it for pull to refresh. */
  load?: () => Promise<(() => void) | null>;
  /** The page goes to its end each time this changes. */
  newest?: number;
  children: ReactNode;
};

/** The scrolling page behind every tab. Tapping the title opens the feel switch. */
export function TabPage({ title, action, bar, load, newest = 0, children }: TabPageProps) {
  const colour = useColours();
  const { top, bottom } = useSafeAreaInsets();
  const { feel } = useFeel();
  const showGallery = useContext(GalleryContext);
  const [isPickingFeel, setIsPickingFeel] = useState(false);
  const [barHeight, setBarHeight] = useState(0);
  const keyboard = useKeyboard();
  const scroll = useRef<ScrollViewInstance>(null);
  const seen = useRef(newest);
  const tabBarTop = Math.max(bottom - 13, 8) + 64;
  const barBottom = Math.max(tabBarTop, bar ? keyboard : 0) + 8;
  const shared = {
    contentContainerStyle: { paddingTop: top, paddingBottom: bar ? barBottom + barHeight + 24 : tabBarTop + 24 },
    scrollIndicatorInsets: { bottom: tabBarTop - bottom },
    keyboardShouldPersistTaps: 'handled',
  } as const;
  const page = (
    <>
      <View style={styles.header}>
        <FeelButton
          accessibilityLabel={title}
          accessibilityValue={{ text: `${feel.title} feel` }}
          accessibilityHint="Opens the feel switch"
          onPress={() => setIsPickingFeel(true)}
          style={styles.title}
        >
          <Txt kind="number">{title}</Txt>
        </FeelButton>
        {action}
      </View>
      {children}
    </>
  );
  return (
    <View style={styles.fill}>
      {load ? (
        <PullToRefresh load={load} top={top} {...shared}>
          {page}
        </PullToRefresh>
      ) : (
        <ScrollView
          ref={scroll}
          {...shared}
          keyboardDismissMode="on-drag"
          onContentSizeChange={() => {
            if (seen.current === newest) return;
            seen.current = newest;
            scroll.current?.scrollToEnd();
          }}
        >
          {page}
        </ScrollView>
      )}
      {/* Keeps the clock readable when the page scrolls under it. */}
      <View pointerEvents="none" style={[styles.clock, { height: top, backgroundColor: colour.canvas }]} />
      {bar && (
        <View onLayout={(event) => setBarHeight(event.nativeEvent.layout.height)} style={[styles.pageBar, { bottom: barBottom }]}>
          {bar}
        </View>
      )}
      <FeelSheet
        isOpen={isPickingFeel}
        onClose={() => setIsPickingFeel(false)}
        onShowGallery={() => {
          setIsPickingFeel(false);
          showGallery();
        }}
      />
    </View>
  );
}

export function Heading({ children, isFirst = false }: { children: string; isFirst?: boolean }) {
  return (
    <Txt kind="heading" accessibilityRole="header" style={[styles.heading, { paddingTop: isFirst ? 4 : 24 }]}>
      {children}
    </Txt>
  );
}

export type Place = { photo: PhotoName; name: string; detail: string; value: string };

/** The words in a row, to the right of its photo. */
export function PlaceWords({ name, detail, value }: Place) {
  const colour = useColours();
  const isLarge = useIsLargeText();
  return (
    <>
      <View style={[{ gap: 4 }, !isLarge && { flex: 1 }]}>
        <Txt kind="name">{name}</Txt>
        <Txt kind="small" color={colour.inkSoft}>
          {detail}
        </Txt>
      </View>
      <Txt kind="bodyStrong">{value}</Txt>
    </>
  );
}

export function PlaceRow({ place, onPress }: { place: Place; onPress: () => void }) {
  const colour = useColours();
  const isLarge = useIsLargeText();
  return (
    <FeelButton
      accessibilityLabel={`${place.name}, ${place.detail}, ${place.value}`}
      onPress={onPress}
      style={[isLarge ? { gap: 8 } : styles.row, { backgroundColor: colour.canvas }]}
    >
      <Photo name={place.photo} style={styles.thumb} />
      <PlaceWords {...place} />
    </FeelButton>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, width: '100%' },
  pill: { borderRadius: radius.pill, borderCurve: 'continuous' },
  edge: { borderWidth: 1 },
  shadow: { shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 8, shadowOffset: { width: 0, height: 4 } },
  photo: { overflow: 'hidden', borderCurve: 'continuous' },
  round: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  header: { minHeight: 60, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', gap: 12, zIndex: 1 },
  title: { minHeight: 44, justifyContent: 'center', flexShrink: 1, marginRight: 'auto' },
  menu: { paddingHorizontal: 20, paddingVertical: 8 },
  menuItem: { width: 160, height: 52, justifyContent: 'center' },
  clock: { position: 'absolute', top: 0, left: 0, right: 0 },
  pageBar: { position: 'absolute', left: 20, right: 20 },
  heading: { paddingHorizontal: 20, paddingBottom: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  thumb: { width: 72, height: 72, borderRadius: radius.control },
});
