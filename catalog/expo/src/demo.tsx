import { CardToDetail, DragSheet, ErrorShake, FeelButton, FeelModal, FeelToggle, StaggeredReveal, TextSwap, Toast } from 'feelkit';
import { createContext, type ReactNode, useContext, useEffect, useRef, useState } from 'react';
import {
  type HostInstance,
  type ImageSourcePropType,
  Image,
  Keyboard,
  Platform,
  type StyleProp,
  StyleSheet,
  TextInput,
  useWindowDimensions,
  View,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar, Glass, Photo, type Place, PlaceWords, RoundIcon, Txt, useIsLargeText } from './parts';
import { avatars, type Person, photos } from './photos';
import { radius, text, useColours } from './theme';

// Everything that lies over the tabs: sheets, search, receipts, messages and an opened photo.
// One layer for the whole app, so a sheet covers the tab bar too.

export type Comment = { name: Person; words: string };
type Slot = { x: number; y: number; width: number; height: number };
/** A photo opened up into a page, and where it came from. A big card has its words on the photo. */
type Opened = { id: string; place: Opening; slot: Slot; radius: number; hasWords: boolean };
type Opening = { source: ImageSourcePropType; name: string; detail: string; value: string };
type Search = { place: string; names: string[]; found: (name: string) => void };

type Demo = {
  say: (message: string) => void;
  dates: string;
  pickDates: () => void;
  read: (comments: Comment[]) => void;
  find: (search: Search) => void;
  show: (receipt: Place) => void;
  open: (opened: Opened) => void;
  openedId: string | null;
};

const DemoContext = createContext<Demo | null>(null);

export function useDemo() {
  const demo = useContext(DemoContext);
  if (!demo) throw new Error('useDemo needs a DemoLayer above it');
  return demo;
}

/** How much of the screen the keyboard covers. Views that use it move with the keyboard. */
export function useKeyboard() {
  const { height } = useWindowDimensions();
  const [covered, setCovered] = useState(0);
  useEffect(() => {
    // Android moves the window itself.
    if (Platform.OS !== 'ios') return;
    const listener = Keyboard.addListener('keyboardWillChangeFrame', (event) => {
      Keyboard.scheduleLayoutAnimation(event);
      setCovered(Math.max(height - event.endCoordinates.screenY, 0));
    });
    return () => listener.remove();
  }, [height]);
  return covered;
}

/** 1 January 2027 is a Friday. */
const dayName = (date: number) => ['Fri', 'Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu'][(date - 1) % 7];

export function DemoLayer({ children }: { children: ReactNode }) {
  const { top } = useSafeAreaInsets();
  const [message, setMessage] = useState<string | null>(null);
  const [isPickingDates, setIsPickingDates] = useState(false);
  const [stay, setStay] = useState({ arrive: 15, leave: 18 });
  const [comments, setComments] = useState<Comment[]>([]);
  const [isReading, setIsReading] = useState(false);
  const [search, setSearch] = useState<Search | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [receipt, setReceipt] = useState<Place | null>(null);
  const [isReceiptUp, setIsReceiptUp] = useState(false);
  const [opened, setOpened] = useState<Opened | null>(null);
  const keyboard = useKeyboard();
  const dates = `${dayName(stay.arrive)} ${stay.arrive} to ${dayName(stay.leave)} ${stay.leave} Jan`;
  const stopSearching = () => {
    Keyboard.dismiss();
    setIsSearching(false);
  };
  return (
    <DemoContext
      value={{
        say: setMessage,
        dates,
        pickDates: () => setIsPickingDates(true),
        read: (next) => {
          setComments(next);
          setIsReading(true);
        },
        find: (next) => {
          setSearch(next);
          setIsSearching(true);
        },
        show: (next) => {
          setReceipt(next);
          setIsReceiptUp(true);
        },
        open: setOpened,
        openedId: opened?.id ?? null,
      }}
    >
      {children}
      {opened && <OpenedPage key={opened.id} {...opened} onGone={() => setOpened(null)} />}
      <DragSheet isOpen={isPickingDates} onChange={setIsPickingDates}>
        <DatesSheet stay={stay} label={dates} onPick={setStay} onDone={() => setIsPickingDates(false)} />
      </DragSheet>
      <DragSheet isOpen={isReading} onChange={setIsReading}>
        <CommentsSheet comments={comments} />
      </DragSheet>
      <FeelModal isOpen={isSearching} onClose={stopSearching}>
        {/* Room under it for the keyboard. */}
        <View style={{ width: 320, marginBottom: keyboard }}>{search && <SearchBox {...search} onDone={stopSearching} />}</View>
      </FeelModal>
      <FeelModal isOpen={isReceiptUp} onClose={() => setIsReceiptUp(false)}>
        <View style={{ width: 320 }}>{receipt && <ReceiptBox receipt={receipt} onDone={() => setIsReceiptUp(false)} />}</View>
      </FeelModal>
      <Toast message={message} onHide={() => setMessage(null)} top={top + 8} />
    </DemoContext>
  );
}

function Panel({ children }: { children: ReactNode }) {
  const colour = useColours();
  return <View style={[styles.panel, { backgroundColor: colour.surface }]}>{children}</View>;
}

type WidePillProps = { title: string; haptic?: 'press' | null; onPress: () => void };

export function WidePill({ title, haptic = 'press', onPress }: WidePillProps) {
  return (
    <FeelButton haptic={haptic} accessibilityLabel={title} onPress={onPress}>
      <Glass kind="clear" style={styles.pill}>
        <Txt kind="bodyStrong">{title}</Txt>
      </Glass>
    </FeelButton>
  );
}

type OpensProps = {
  id: string;
  /** Leave out the photo to open a person's picture. */
  place: Omit<Place, 'photo'> & { photo?: Place['photo']; person?: Person };
  corner?: number;
  hasWords?: boolean;
  /** Runs before it opens. Return false to stop it. */
  isReady?: () => boolean;
  style?: StyleProp<ViewStyle>;
  /** The photo itself. The page grows out of it and goes back into it. */
  children: ReactNode;
  /** The rest of the row, which opens the photo too. */
  beside?: ReactNode;
};

/** A photo you can tap open. */
export function Opens({ id, place, corner = radius.card, hasWords = false, isReady, style, children, beside }: OpensProps) {
  const { open, openedId } = useDemo();
  const spot = useRef<HostInstance>(null);
  const source = place.photo ? photos[place.photo] : avatars[place.person ?? 'Mara'];
  return (
    <FeelButton
      accessibilityLabel={[place.name, place.detail, place.value].filter(Boolean).join(', ')}
      style={style}
      onPress={() => {
        if (isReady && !isReady()) return;
        spot.current?.measureInWindow((x, y, width, height) =>
          open({ id, place: { ...place, source }, slot: { x, y, width, height }, radius: corner, hasWords })
        );
      }}
    >
      {/* The open page is this very photo, so its place stays empty until it is back. */}
      <View ref={spot} collapsable={false} style={{ opacity: openedId === id ? 0 : 1 }}>
        {children}
      </View>
      {beside}
    </FeelButton>
  );
}

function OpenedPage({ place, slot, radius: corner, hasWords, onGone }: Opened & { onGone: () => void }) {
  const colour = useColours();
  const { top } = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [isOpen, setIsOpen] = useState(false);
  const [isWatching, setIsWatching] = useState(false);
  const [isKept, setIsKept] = useState(false);
  useEffect(() => setIsOpen(true), []);
  const hasOpened = useRef(false);
  useEffect(() => {
    if (isOpen) hasOpened.current = true;
    if (isOpen || !hasOpened.current) return;
    // Give it time to land before the photo underneath takes over.
    const timer = setTimeout(onGone, 700);
    return () => clearTimeout(timer);
  }, [isOpen]);
  return (
    <CardToDetail
      isOpen={isOpen}
      onChange={setIsOpen}
      slot={slot}
      coverHeight={420}
      radius={corner}
      accessibilityLabel={place.name}
      cover={<Image source={place.source} accessible={false} resizeMode="cover" style={styles.cover} />}
      title={(onCover) => {
        if (onCover) {
          return hasWords ? (
            <View style={{ width: slot.width - 40 }}>
              <View style={[styles.scrim, styles.scrimBehind]} />
              <CardWords {...place} />
            </View>
          ) : null;
        }
        return (
          <View style={{ width: width - 40, gap: 4 }}>
            <Txt kind="title">{place.name}</Txt>
            <Txt kind="small" color={colour.inkSoft}>
              {place.detail}
            </Txt>
          </View>
        );
      }}
      page={
        <View style={styles.page}>
          <View style={styles.setting}>
            <Txt kind="body" style={{ flex: 1 }}>
              Tell me if anything changes
            </Txt>
            <FeelToggle accessibilityLabel="Tell me if anything changes" value={isWatching} onValueChange={setIsWatching} />
          </View>
          <FeelButton onPress={() => setIsKept(!isKept)}>
            <Glass kind="clear" style={styles.pill}>
              <TextSwap style={[text.bodyStrong.style, { color: colour.ink }]}>{isKept ? 'Kept for later' : 'Keep this for later'}</TextSwap>
            </Glass>
          </FeelButton>
        </View>
      }
      controls={(close) => (
        <View style={{ paddingTop: top + 8, paddingLeft: 20, alignItems: 'flex-start' }}>
          <FeelButton haptic={null} accessibilityLabel="Back" onPress={close}>
            <RoundIcon name="close" />
          </FeelButton>
        </View>
      )}
    />
  );
}

/** The words on a big photo card. */
export function CardWords({ name, detail, value }: { name: string; detail: string; value: string }) {
  const { photoInk } = useColours();
  const isLarge = useIsLargeText();
  return (
    <View style={[{ gap: 12 }, !isLarge && styles.wordsInRow]}>
      <View style={[{ gap: 4 }, !isLarge && { flex: 1 }]}>
        <Txt kind="title" color={photoInk}>
          {name}
        </Txt>
        <Txt kind="small" color={photoInk}>
          {detail}
        </Txt>
      </View>
      <View style={{ gap: 4, alignItems: isLarge ? 'flex-start' : 'flex-end' }}>
        <Txt kind="name" color={photoInk}>
          {value}
        </Txt>
        <Txt kind="small" color={photoInk}>
          a night
        </Txt>
      </View>
    </View>
  );
}

function Handle() {
  const colour = useColours();
  return <View style={[styles.handle, { backgroundColor: colour.line }]} />;
}

type Stay = { arrive: number; leave: number };
// The 1st is a Friday, so four empty places come first.
const january = Array.from({ length: 35 }, (_, index) => index - 3);

type DatesProps = { stay: Stay; label: string; onPick: (stay: Stay) => void; onDone: () => void };

function DatesSheet({ stay, label, onPick, onDone }: DatesProps) {
  const colour = useColours();
  const [misses, setMisses] = useState(0);
  const { arrive, leave } = stay;
  const nights = leave - arrive;
  return (
    <View style={{ marginHorizontal: 8 }}>
      <Panel>
        <Handle />
        <Txt kind="title">January</Txt>
        <ErrorShake trigger={misses} style={styles.month}>
          {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((letter, index) => (
            <View key={index} style={[styles.day, { height: 24 }]}>
              <Txt kind="label" color={colour.inkSoft}>
                {letter}
              </Txt>
            </View>
          ))}
          {january.map((date) => {
            if (date < 1) return <View key={date} style={styles.day} />;
            const isEnd = date === arrive || date === leave;
            const isInside = date >= arrive && date <= leave;
            return (
              <FeelButton
                key={date}
                haptic="pick"
                accessibilityLabel={`${date} January`}
                accessibilityState={{ selected: isInside }}
                onPress={() => onPick(nights === 0 && date > arrive ? { arrive, leave: date } : { arrive: date, leave: date })}
                style={[styles.day, isInside && !isEnd && { backgroundColor: colour.picked }]}
              >
                <View style={[styles.date, isEnd && { backgroundColor: colour.ink }]}>
                  <Txt kind={isEnd ? 'bodyStrong' : 'body'} color={isEnd ? colour.canvas : colour.ink}>
                    {date}
                  </Txt>
                </View>
              </FeelButton>
            );
          })}
        </ErrorShake>
        <Txt kind="small" color={colour.inkSoft}>
          {nights === 0 ? 'Pick the day you leave' : label}
        </Txt>
        <WidePill
          title={nights === 0 ? 'Show the nights' : `Show ${nights} ${nights === 1 ? 'night' : 'nights'}`}
          haptic={nights === 0 ? null : 'press'}
          onPress={() => (nights === 0 ? setMisses(misses + 1) : onDone())}
        />
      </Panel>
    </View>
  );
}

function CommentsSheet({ comments }: { comments: Comment[] }) {
  return (
    <View style={{ marginHorizontal: 8 }}>
      <Panel>
        <Handle />
        <Txt kind="title">Comments</Txt>
        {comments.map(({ name, words }, index) => (
          <StaggeredReveal key={name + words} index={index}>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <Avatar name={name} />
              <View style={{ flex: 1 }}>
                <Txt kind="bodyStrong">{name}</Txt>
                <Txt kind="body">{words}</Txt>
              </View>
            </View>
          </StaggeredReveal>
        ))}
      </Panel>
    </View>
  );
}

function SearchBox({ place, names, found, onDone }: Search & { onDone: () => void }) {
  const colour = useColours();
  const [words, setWords] = useState('');
  const [misses, setMisses] = useState(0);
  const [problem, setProblem] = useState(' ');
  // Return can arrive before the last letter has reached `words`, so it brings its own text.
  const look = (typed: string) => {
    const wanted = typed.trim();
    const name = names.find((item) => item.toLowerCase().includes(wanted.toLowerCase()));
    if (name && wanted) {
      onDone();
      found(name);
    } else {
      setMisses(misses + 1);
      setProblem(wanted ? `Nothing called ${wanted}` : 'Type a name first');
    }
  };
  return (
    <Panel>
      <Txt kind="heading">{`Search ${place}`}</Txt>
      <ErrorShake trigger={misses}>
        <TextInput
          autoFocus
          value={words}
          onChangeText={setWords}
          onSubmitEditing={({ nativeEvent }) => look(nativeEvent.text)}
          submitBehavior="submit"
          returnKeyType="search"
          placeholder={`Try ${names[0]}`}
          placeholderTextColor={colour.inkSoft}
          style={[styles.input, { color: colour.ink, backgroundColor: colour.surfaceRaised }]}
        />
      </ErrorShake>
      <Txt kind="small" color={colour.inkSoft}>
        {problem}
      </Txt>
      <WidePill title="Search" haptic={null} onPress={() => look(words)} />
    </Panel>
  );
}

function ReceiptBox({ receipt, onDone }: { receipt: Place; onDone: () => void }) {
  const colour = useColours();
  return (
    <Panel>
      <Txt kind="heading">{receipt.name}</Txt>
      <Txt kind="number">{receipt.value}</Txt>
      <Txt kind="body" color={colour.inkSoft}>
        {receipt.detail}
      </Txt>
      <WidePill title="Done" onPress={onDone} />
    </Panel>
  );
}

/** A row that opens from its own small photo, wherever on the row you tap. */
export function OpensRow({ id, place }: { id: string; place: Place }) {
  const isLarge = useIsLargeText();
  return (
    <Opens id={id} place={place} corner={radius.control} style={isLarge ? { gap: 8 } : styles.row} beside={<PlaceWords {...place} />}>
      <Photo name={place.photo} style={styles.thumb} />
    </Opens>
  );
}

const styles = StyleSheet.create({
  panel: { padding: 20, gap: 16, borderRadius: radius.card, borderCurve: 'continuous' },
  pill: { minHeight: 52, paddingHorizontal: 24, alignItems: 'center', justifyContent: 'center' },
  cover: { width: '100%', height: '100%' },
  page: { paddingHorizontal: 20, paddingTop: 92, gap: 20 },
  setting: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  scrim: {
    backgroundImage: 'linear-gradient(to top, rgba(11,12,12,0.88) 0%, rgba(11,12,12,0.66) 62%, rgba(11,12,12,0) 100%)',
  },
  scrimBehind: { position: 'absolute', top: -44, bottom: -20, left: -20, right: -20 },
  wordsInRow: { flexDirection: 'row', alignItems: 'flex-end' },
  handle: { width: 40, height: 5, borderRadius: 3, alignSelf: 'center' },
  month: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 4 },
  day: { width: `${100 / 7}%`, height: 44, alignItems: 'center', justifyContent: 'center' },
  date: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  input: { ...text.body.style, lineHeight: undefined, minHeight: 52, paddingHorizontal: 16, borderRadius: radius.control, borderCurve: 'continuous' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  thumb: { width: 72, height: 72, borderRadius: radius.control },
});
