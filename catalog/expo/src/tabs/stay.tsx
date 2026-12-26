import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Icon, type IconName } from '../icons';
import { Glass, Heading, Photo, type Place, PlaceRows, TabPage, Txt, useIsLargeText } from '../parts';
import { radius, useColours } from '../theme';

const CARD = 313;
const GAP = 12;

const huts: Place[] = [
  { photo: 'tide-house', name: 'Tide House', detail: 'Granite coast, sleeps 4', value: '$310' },
  { photo: 'fern-house', name: 'Fern House', detail: 'Mountain forest, sleeps 4', value: '$280' },
  { photo: 'paddock-hut', name: 'Paddock Hut', detail: 'Wheat country, sleeps 2', value: '$190' },
  { photo: 'bunk-room', name: 'Bunk Room', detail: 'By the sea, sleeps 2', value: '$140' },
];

const closeBy: Place[] = [
  { photo: 'bunk-room', name: 'Bunk Room', detail: 'By the sea, sleeps 2', value: '$140' },
  { photo: 'paddock-hut', name: 'Paddock Hut', detail: 'Wheat country, sleeps 2', value: '$190' },
  { photo: 'campfire', name: 'Beach Cabin', detail: 'Pebble beach, sleeps 2', value: '$165' },
];

export function StayTab() {
  const isLarge = useIsLargeText();
  const [shown, setShown] = useState(0);
  return (
    <TabPage title="Stay" action="search">
      <View style={[styles.filters, !isLarge && { flexDirection: 'row' }]}>
        <Filter icon="dates" label="Fri 15 to Mon 18 Jan" fills={!isLarge} />
        <Filter icon="guests" label="2 guests" />
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={CARD + GAP}
        decelerationRate="fast"
        onScroll={({ nativeEvent }) => {
          const { contentOffset, contentSize, layoutMeasurement } = nativeEvent;
          // The last card stops at the right edge, short of its own snap point.
          const isAtEnd = contentOffset.x + layoutMeasurement.width >= contentSize.width - 1;
          const nearest = Math.round(contentOffset.x / (CARD + GAP));
          setShown(isAtEnd ? huts.length - 1 : Math.min(Math.max(nearest, 0), huts.length - 1));
        }}
        contentContainerStyle={styles.carousel}
      >
        {huts.map((hut) => (
          <PhotoCard key={hut.name} {...hut} isSaved={hut.name === 'Tide House'} />
        ))}
      </ScrollView>
      <Dots shown={shown} />
      <Heading>Close by</Heading>
      <PlaceRows places={closeBy} />
    </TabPage>
  );
}

function Filter({ icon, label, fills = false }: { icon: IconName; label: string; fills?: boolean }) {
  const colour = useColours();
  return (
    <Glass kind="clear" style={[styles.filter, fills && { flex: 1 }]}>
      <Icon name={icon} size={20} color={colour.ink} />
      <Txt kind="small" style={{ flexShrink: 1 }}>
        {label}
      </Txt>
    </Glass>
  );
}

function PhotoCard({ photo, name, detail, value, isSaved }: Place & { isSaved: boolean }) {
  const colour = useColours();
  const isLarge = useIsLargeText();
  const white = colour.photoInk;
  return (
    <View accessible accessibilityLabel={`${name}, ${detail}, ${value} a night`} style={styles.card}>
      <Photo name={photo} style={StyleSheet.absoluteFill} />
      <View style={[styles.words, !isLarge && styles.wordsInRow]}>
        <View style={[{ gap: 4 }, !isLarge && { flex: 1 }]}>
          <Txt kind="title" color={white}>
            {name}
          </Txt>
          <Txt kind="small" color={white}>
            {detail}
          </Txt>
        </View>
        <View style={{ gap: 4, alignItems: isLarge ? 'flex-start' : 'flex-end' }}>
          <Txt kind="name" color={white}>
            {value}
          </Txt>
          <Txt kind="small" color={white}>
            a night
          </Txt>
        </View>
      </View>
      <View style={[styles.heart, { backgroundColor: colour.photoScrim, borderColor: colour.glassClearEdge }]}>
        <Icon name={isSaved ? 'heart-on' : 'heart'} color={white} />
      </View>
    </View>
  );
}

function Dots({ shown }: { shown: number }) {
  const colour = useColours();
  return (
    <View accessibilityElementsHidden style={styles.dots}>
      {huts.map(({ name }, i) => (
        <View
          key={name}
          style={[styles.dot, { width: i === shown ? 24 : 8, backgroundColor: i === shown ? colour.ink : colour.inkSoft }]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  filters: { gap: 8, paddingTop: 4, paddingHorizontal: 20, paddingBottom: 16 },
  filter: { minHeight: 44, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  carousel: { paddingHorizontal: 20, gap: GAP },
  card: {
    width: CARD,
    minHeight: 352,
    justifyContent: 'flex-end',
    overflow: 'hidden',
    borderRadius: radius.card,
    borderCurve: 'continuous',
  },
  words: {
    gap: 12,
    padding: 20,
    paddingTop: 64,
    backgroundImage: 'linear-gradient(to top, rgba(11,12,12,0.88) 0%, rgba(11,12,12,0.66) 62%, rgba(11,12,12,0) 100%)',
  },
  wordsInRow: { flexDirection: 'row', alignItems: 'flex-end' },
  heart: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 44,
    height: 44,
    borderWidth: 1,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 8, paddingTop: 16 },
  dot: { height: 8, borderRadius: 4 },
});
