import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { type ReactNode, useEffect, useState } from 'react';
import {
  AccessibilityInfo,
  Image,
  Pressable,
  ScrollView,
  type StyleProp,
  StyleSheet,
  Text,
  type TextProps,
  useWindowDimensions,
  View,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import { Icon, type IconName } from './icons';
import { avatars, type Person, type PhotoName, photos } from './photos';
import { FeelSheet, useFeel } from './recipes/feel';
import { radius, text, useColours } from './theme';

// Pieces used on more than one tab. Drawn controls that do nothing yet are hidden from VoiceOver
// or read as plain text. Make each one a real button when its recipe arrives.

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

/** A ring that starts at the top. `part` is how much of it is drawn in ink, from 0 to 1. */
export function Ring({ size, width, part }: { size: number; width: number; part: number }) {
  const colour = useColours();
  const r = (size - width) / 2;
  const length = 2 * Math.PI * r;
  const shared = { cx: size / 2, cy: size / 2, r, strokeWidth: width, fill: 'none' };
  return (
    <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
      <Circle {...shared} stroke={part === 1 ? colour.ink : colour.line} />
      {part > 0 && part < 1 && (
        <Circle
          {...shared}
          stroke={colour.ink}
          strokeLinecap="round"
          strokeDasharray={[length * part, length]}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      )}
    </Svg>
  );
}

export function RoundIcon({ name }: { name: IconName }) {
  const colour = useColours();
  return (
    <Glass kind="clear" style={styles.round}>
      <Icon name={name} color={colour.ink} />
    </Glass>
  );
}

type TabPageProps = { title: string; action: IconName; bar?: ReactNode; children: ReactNode };

/** The scrolling page behind every tab. Tapping the title opens the feel switch. */
export function TabPage({ title, action, bar, children }: TabPageProps) {
  const colour = useColours();
  const { top, bottom } = useSafeAreaInsets();
  const { feel } = useFeel();
  const [isPickingFeel, setIsPickingFeel] = useState(false);
  const [barHeight, setBarHeight] = useState(0);
  const tabBarTop = Math.max(bottom - 13, 8) + 64;
  return (
    <View style={styles.fill}>
      <ScrollView
        contentContainerStyle={{ paddingTop: top, paddingBottom: tabBarTop + 24 + (bar ? barHeight + 8 : 0) }}
        scrollIndicatorInsets={{ bottom: tabBarTop - bottom }}
      >
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={title}
            accessibilityValue={{ text: `${feel.title} feel` }}
            accessibilityHint="Opens the feel switch"
            onPress={() => setIsPickingFeel(true)}
            style={styles.title}
          >
            <Txt kind="number">{title}</Txt>
          </Pressable>
          <RoundIcon name={action} />
        </View>
        {children}
      </ScrollView>
      {/* Keeps the clock readable when the page scrolls under it. */}
      <View pointerEvents="none" style={[styles.clock, { height: top, backgroundColor: colour.canvas }]} />
      {bar && (
        <View
          onLayout={(event) => setBarHeight(event.nativeEvent.layout.height)}
          style={[styles.pageBar, { bottom: tabBarTop + 8 }]}
        >
          {bar}
        </View>
      )}
      <FeelSheet isOpen={isPickingFeel} onClose={() => setIsPickingFeel(false)} />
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

export function PlaceRows({ places }: { places: Place[] }) {
  const colour = useColours();
  const isLarge = useIsLargeText();
  return (
    <View style={styles.rows}>
      {places.map(({ photo, name, detail, value }) => (
        <View
          key={name}
          accessible
          accessibilityLabel={`${name}, ${detail}, ${value}`}
          style={isLarge ? styles.rowStacked : styles.row}
        >
          <Photo name={photo} style={styles.thumb} />
          <View style={[{ gap: 4 }, !isLarge && styles.fill]}>
            <Txt kind="name">{name}</Txt>
            <Txt kind="small" color={colour.inkSoft}>
              {detail}
            </Txt>
          </View>
          <Txt kind="bodyStrong">{value}</Txt>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, width: '100%' },
  pill: { borderRadius: radius.pill, borderCurve: 'continuous' },
  edge: { borderWidth: 1 },
  shadow: { shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 8, shadowOffset: { width: 0, height: 4 } },
  photo: { overflow: 'hidden', borderCurve: 'continuous' },
  round: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  header: { minHeight: 60, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: { minHeight: 44, justifyContent: 'center', flexShrink: 1, marginRight: 'auto' },
  clock: { position: 'absolute', top: 0, left: 0, right: 0 },
  pageBar: { position: 'absolute', left: 20, right: 20 },
  heading: { paddingHorizontal: 20, paddingBottom: 12 },
  rows: { paddingHorizontal: 20, gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rowStacked: { gap: 8 },
  thumb: { width: 72, height: 72, borderRadius: radius.control },
});
