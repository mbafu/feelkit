import { CarouselSnap, CounterTicker, Favourite, FeelButton, FeelPopover } from 'feelkit';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { CardWords, Opens, OpensRow, useDemo } from '../demo';
import { Icon, type IconName } from '../icons';
import { Glass, Heading, Photo, type Place, SearchButton, TabPage, Txt, useIsLargeText } from '../parts';
import { radius, text, useColours } from '../theme';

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

const nameOf = (place: Place) => place.name;

export function StayTab() {
  const isLarge = useIsLargeText();
  const { dates, pickDates, say } = useDemo();
  const [shown, setShown] = useState(0);
  const [saved, setSaved] = useState(['Tide House']);
  const [guests, setGuests] = useState(2);
  const [isPickingGuests, setIsPickingGuests] = useState(false);
  return (
    <TabPage
      title="Stay"
      action={<SearchButton place="Stay" names={huts.map(nameOf)} found={(name) => setShown(huts.findIndex((hut) => hut.name === name))} />}
    >
      {/* The guests panel hangs over the cards. */}
      <View style={[styles.filters, !isLarge && { flexDirection: 'row' }]}>
        <FeelButton accessibilityLabel={dates} onPress={pickDates} style={!isLarge && { flex: 1 }}>
          <Filter icon="dates" label={dates} />
        </FeelButton>
        <FeelPopover
          isOpen={isPickingGuests}
          onClose={() => setIsPickingGuests(false)}
          align="right"
          anchor={
            <FeelButton onPress={() => setIsPickingGuests(!isPickingGuests)}>
              <Filter icon="guests" label={guests === 1 ? '1 guest' : `${guests} guests`} />
            </FeelButton>
          }
        >
          <GuestPicker guests={guests} onChange={setGuests} />
        </FeelPopover>
      </View>
      <CarouselSnap
        items={huts}
        keyFor={nameOf}
        cardWidth={313}
        current={shown}
        onChange={setShown}
        renderCard={(hut, index) => (
          <PhotoCard
            hut={hut}
            isReady={() => {
              // A card at the side comes to the middle first.
              setShown(index);
              return index === shown;
            }}
            isSaved={saved.includes(hut.name)}
            onSave={(isOn) => {
              setSaved(isOn ? [...saved, hut.name] : saved.filter((name) => name !== hut.name));
              say(isOn ? `${hut.name} saved` : `${hut.name} removed`);
            }}
          />
        )}
      />
      <Dots shown={shown} />
      <Heading>Close by</Heading>
      <View style={styles.rows}>
        {closeBy.map((place) => (
          <OpensRow key={place.name} id={`close ${place.name}`} place={place} />
        ))}
      </View>
    </TabPage>
  );
}

function Filter({ icon, label }: { icon: IconName; label: string }) {
  const colour = useColours();
  return (
    <Glass kind="clear" style={styles.filter}>
      <Icon name={icon} size={20} color={colour.ink} />
      <Txt kind="small" style={{ flexShrink: 1 }}>
        {label}
      </Txt>
    </Glass>
  );
}

function GuestPicker({ guests, onChange }: { guests: number; onChange: (guests: number) => void }) {
  const colour = useColours();
  const step = (label: string, sign: string, next: number) => (
    <FeelButton
      haptic="pick"
      accessibilityLabel={label}
      disabled={next < 1 || next > 4}
      onPress={() => onChange(next)}
      style={[styles.step, { backgroundColor: colour.surfaceRaised }]}
    >
      <Txt kind="heading">{sign}</Txt>
    </FeelButton>
  );
  return (
    <View style={[styles.guests, { backgroundColor: colour.surface }]}>
      {step('Fewer guests', '−', guests - 1)}
      <View style={{ width: 32, alignItems: 'center' }}>
        <CounterTicker value={guests} style={{ fontFamily: text.title.style.fontFamily, fontSize: 30, color: colour.ink }} />
      </View>
      {step('More guests', '+', guests + 1)}
    </View>
  );
}

type PhotoCardProps = { hut: Place; isReady: () => boolean; isSaved: boolean; onSave: (isOn: boolean) => void };

function PhotoCard({ hut, isReady, isSaved, onSave }: PhotoCardProps) {
  const colour = useColours();
  const { openedId } = useDemo();
  const id = `card ${hut.name}`;
  return (
    <View>
      <Opens id={id} place={hut} isReady={isReady} hasWords>
        <View style={styles.card}>
          <Photo name={hut.photo} style={StyleSheet.absoluteFill} />
          <View style={styles.words}>
            <CardWords {...hut} />
          </View>
        </View>
      </Opens>
      {/* Beside the card and not in it, so a tap on the heart never opens the card. */}
      <View
        style={[
          styles.heart,
          { backgroundColor: colour.photoScrim, borderColor: colour.glassClearEdge, opacity: openedId === id ? 0 : 1 },
        ]}
      >
        <Favourite name={hut.name} isOn={isSaved} onChange={onSave} color={colour.photoInk} />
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
  filters: { gap: 8, paddingTop: 4, paddingHorizontal: 20, paddingBottom: 16, zIndex: 1 },
  filter: { minHeight: 44, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  guests: {
    padding: 16,
    gap: 16,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.card,
    borderCurve: 'continuous',
    boxShadow: '0 8px 32px rgba(0,0,0,0.2)',
  },
  step: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  card: { minHeight: 352, justifyContent: 'flex-end', overflow: 'hidden', borderRadius: radius.card, borderCurve: 'continuous' },
  words: {
    padding: 20,
    paddingTop: 64,
    backgroundImage: 'linear-gradient(to top, rgba(11,12,12,0.88) 0%, rgba(11,12,12,0.66) 62%, rgba(11,12,12,0) 100%)',
  },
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
  rows: { paddingHorizontal: 20, gap: 12 },
});
