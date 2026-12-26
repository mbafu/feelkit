import {
  CardToDetail,
  CarouselSnap,
  Celebration,
  CounterTicker,
  DragSheet,
  ErrorShake,
  Favourite,
  FeelButton,
  FeelModal,
  FeelPopover,
  FeelRow,
  FeelToggle,
  MenuMorph,
  NumberPop,
  ProgressRing,
  PullToRefresh,
  ReorderList,
  SegmentedSlide,
  SkeletonToContent,
  StaggeredReveal,
  SuccessCheck,
  SwipeRow,
  TabSwitch,
  TextSwap,
  Toast,
} from 'feelkit';
import { type ReactNode, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { LayoutAnimationConfig } from 'react-native-reanimated';
import { Icon } from '../icons';
import { Glass, Photo, Txt } from '../parts';
import type { PhotoName } from '../photos';
import { radius, text, useColours } from '../theme';

// Plays one recipe at a time. Each stage is also the shortest real use of its recipe.

type Hut = { photo: PhotoName; name: string };
const huts: Hut[] = [
  { photo: 'tide-house', name: 'Tide House' },
  { photo: 'fern-house', name: 'Fern House' },
  { photo: 'paddock-hut', name: 'Paddock Hut' },
  { photo: 'bunk-room', name: 'Bunk Room' },
  { photo: 'campfire', name: 'Beach Cabin' },
  { photo: 'wood-stove', name: 'Stove Room' },
];
const nameOf = (hut: Hut) => hut.name;

function PillFace({ title }: { title: string }) {
  return (
    <Glass kind="clear" style={styles.pill}>
      <Txt kind="bodyStrong">{title}</Txt>
    </Glass>
  );
}

function Pill({ title, onPress }: { title: string; onPress: () => void }) {
  return (
    <FeelButton accessibilityLabel={title} onPress={onPress}>
      <PillFace title={title} />
    </FeelButton>
  );
}

function Panel({ children }: { children: ReactNode }) {
  const colour = useColours();
  return <View style={[styles.panel, { backgroundColor: colour.surface }]}>{children}</View>;
}

function HutRow({ hut }: { hut: Hut }) {
  const colour = useColours();
  return (
    <View style={[styles.hut, { backgroundColor: colour.surface }]}>
      <Photo name={hut.photo} style={styles.thumb} />
      <Txt kind="bodyStrong">{hut.name}</Txt>
    </View>
  );
}

function ButtonStage() {
  return (
    <View style={styles.middle}>
      <Pill title="Show 3 nights" onPress={() => {}} />
    </View>
  );
}

function ToggleStage() {
  const [isQuiet, setIsQuiet] = useState(false);
  return (
    <View style={[styles.middle, styles.line]}>
      <Txt kind="body">Quiet hours</Txt>
      <FeelToggle accessibilityLabel="Quiet hours" value={isQuiet} onValueChange={setIsQuiet} />
    </View>
  );
}

function FavouriteStage() {
  const [isSaved, setIsSaved] = useState(false);
  return (
    <View style={styles.middle}>
      <Favourite name="Tide House" isOn={isSaved} onChange={setIsSaved} size={38} />
    </View>
  );
}

function SuccessStage() {
  const colour = useColours();
  const [state, setState] = useState<'ready' | 'paying' | 'paid'>('ready');
  // Stands in for the payment service saying yes.
  useEffect(() => {
    if (state !== 'paying') return;
    const timer = setTimeout(() => setState('paid'), 1200);
    return () => clearTimeout(timer);
  }, [state]);
  return (
    <View style={[styles.middle, { gap: 40 }]}>
      <View style={{ opacity: state === 'ready' ? 0 : 1 }}>
        <SuccessCheck isDone={state === 'paid'}>
          <Txt kind="title">Paid Mara</Txt>
          <Txt kind="body" color={colour.inkSoft}>
            $465 from your account
          </Txt>
        </SuccessCheck>
      </View>
      <Pill title={state === 'paid' ? 'Again' : 'Pay'} onPress={() => setState(state === 'paid' ? 'ready' : 'paying')} />
    </View>
  );
}

function ShakeStage() {
  const colour = useColours();
  const [tries, setTries] = useState(0);
  return (
    <View style={[styles.middle, { gap: 24 }]}>
      <ErrorShake trigger={tries} style={[styles.field, { backgroundColor: colour.surface }]}>
        <Txt kind="body">mara@</Txt>
      </ErrorShake>
      <Txt kind="small">{tries === 0 ? ' ' : 'That email has no ending'}</Txt>
      <Pill title="Send" onPress={() => setTries(tries + 1)} />
    </View>
  );
}

const heights = [0.6, 1];

function SheetStage() {
  const colour = useColours();
  const [isUp, setIsUp] = useState(false);
  return (
    <View style={styles.middle}>
      <Pill title="Pick dates" onPress={() => setIsUp(true)} />
      <DragSheet isOpen={isUp} onChange={setIsUp} stops={heights}>
        <View style={{ marginHorizontal: 8 }}>
          <Panel>
            <View style={[styles.handle, { backgroundColor: colour.line }]} />
            <Txt kind="title">January</Txt>
            <Txt kind="body" color={colour.inkSoft}>
              Rests at two heights. Drag it up for the rest.
            </Txt>
            <View style={{ height: 160 }} />
            <Pill title="Show 3 nights" onPress={() => setIsUp(false)} />
          </Panel>
        </View>
      </DragSheet>
    </View>
  );
}

function ModalStage() {
  const colour = useColours();
  const [isUp, setIsUp] = useState(false);
  return (
    <View style={styles.middle}>
      <Pill title="Cancel the trip" onPress={() => setIsUp(true)} />
      <FeelModal isOpen={isUp} onClose={() => setIsUp(false)}>
        <Panel>
          <Txt kind="heading">Cancel this trip?</Txt>
          <Txt kind="body" color={colour.inkSoft}>
            Mara and Theo will be told.
          </Txt>
          <Pill title="Keep it" onPress={() => setIsUp(false)} />
        </Panel>
      </FeelModal>
    </View>
  );
}

function ToastStage() {
  const [count, setCount] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  return (
    <View style={styles.middle}>
      <Pill
        title="Save"
        onPress={() => {
          setCount(count + 1);
          setMessage(`Saved to Huts, ${count + 1}`);
        }}
      />
      <Toast message={message} onHide={() => setMessage(null)} />
    </View>
  );
}

function PopoverStage() {
  const [isUp, setIsUp] = useState(false);
  return (
    <View style={styles.middle}>
      <FeelPopover style={styles.centred} isOpen={isUp} onClose={() => setIsUp(false)} anchor={<Pill title="2 guests" onPress={() => setIsUp(!isUp)} />}>
        <View style={{ width: 220 }}>
          <Panel>
            <Txt kind="body">Sleeps four at most</Txt>
          </Panel>
        </View>
      </FeelPopover>
    </View>
  );
}

function MenuStage() {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <View style={styles.middle}>
      <MenuMorph
        style={styles.centred}
        accessibilityLabel="Add"
        isOpen={isOpen}
        onChange={setIsOpen}
        label={
          <View style={styles.menuLabel}>
            <Txt kind="bodyStrong">Add</Txt>
          </View>
        }
      >
        <View style={styles.menu}>
          {['Photo', 'Place', 'Note'].map((item) => (
            <FeelButton key={item} onPress={() => setIsOpen(false)} style={styles.menuItem}>
              <Txt kind="body">{item}</Txt>
            </FeelButton>
          ))}
        </View>
      </MenuMorph>
    </View>
  );
}

function CardStage() {
  const colour = useColours();
  const { width } = useWindowDimensions();
  const [isOpen, setIsOpen] = useState(false);
  return (
    <View style={styles.fill}>
      <Txt kind="title" style={{ margin: 24 }}>
        Stay
      </Txt>
      <CardToDetail
        isOpen={isOpen}
        onChange={setIsOpen}
        slot={{ x: 24, y: 72, width: width - 66, height: 260 }}
        coverHeight={280}
        accessibilityLabel="Tide House"
        cover={<Photo name="tide-house" style={styles.fill} />}
        title={(onCover) => (
          <Txt kind="title" color={onCover ? colour.photoInk : colour.ink}>
            Tide House
          </Txt>
        )}
        page={
          <View style={styles.cardPage}>
            <Txt kind="body" color={colour.inkSoft}>
              Granite coast, sleeps 4
            </Txt>
            <Txt kind="body">A stone house above the tide line, with a stove and no signal.</Txt>
          </View>
        }
        controls={(close) => (
          <View style={{ padding: 16, alignItems: 'flex-start' }}>
            <FeelButton haptic={null} onPress={close}>
              <PillFace title="Back" />
            </FeelButton>
          </View>
        )}
      />
    </View>
  );
}

const tabs = ['Stay', 'Feed', 'Pay'] as const;

function TabStage() {
  const colour = useColours();
  const [tab, setTab] = useState<(typeof tabs)[number]>('Stay');
  return (
    <View style={[styles.fill, { padding: 8 }]}>
      <TabSwitch
        selection={tab}
        tabs={tabs}
        renderPage={(name) => (
          <View style={styles.middle}>
            <Txt kind="number">{name}</Txt>
          </View>
        )}
      />
      <View style={{ flexDirection: 'row' }}>
        {tabs.map((name) => (
          <Pressable key={name} accessibilityRole="tab" accessibilityState={{ selected: name === tab }} onPress={() => setTab(name)} style={styles.tab}>
            <Txt kind="bodyStrong" color={name === tab ? colour.ink : colour.inkSoft}>
              {name}
            </Txt>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const spans = ['Day', 'Week', 'Month'] as const;

function SegmentedStage() {
  const colour = useColours();
  const [span, setSpan] = useState<(typeof spans)[number]>('Week');
  return (
    <View style={[styles.fill, { justifyContent: 'center', padding: 24 }]}>
      <SegmentedSlide
        selection={span}
        options={spans}
        onChange={setSpan}
        renderLabel={(name, isPicked) => (
          <Txt kind={isPicked ? 'bodyStrong' : 'body'} color={isPicked ? colour.ink : colour.inkSoft}>
            {name}
          </Txt>
        )}
      />
    </View>
  );
}

function CarouselStage() {
  const colour = useColours();
  return (
    <View style={[styles.fill, { justifyContent: 'center' }]}>
      <CarouselSnap
        items={huts}
        keyFor={nameOf}
        cardWidth={260}
        renderCard={(hut) => (
          <View style={styles.slide}>
            <Photo name={hut.photo} style={StyleSheet.absoluteFill} />
            <Txt kind="name" color={colour.photoInk}>
              {hut.name}
            </Txt>
          </View>
        )}
      />
    </View>
  );
}

function RowStage() {
  const [rows, setRows] = useState(huts.slice(0, 2));
  return (
    <View style={[styles.middle, styles.list]}>
      <LayoutAnimationConfig skipEntering>
        {rows.map((hut) => (
          <FeelRow key={hut.name} style={styles.wide}>
            <HutRow hut={hut} />
          </FeelRow>
        ))}
      </LayoutAnimationConfig>
      <View style={{ flexDirection: 'row', gap: 12, marginTop: 16 }}>
        <Pill
          title="Add"
          onPress={() => {
            const next = huts.find((hut) => !rows.includes(hut));
            if (next) setRows([next, ...rows]);
          }}
        />
        <Pill title="Remove" onPress={() => setRows(rows.slice(1))} />
      </View>
    </View>
  );
}

function SwipeStage() {
  const [rows, setRows] = useState(huts);
  return (
    <ScrollView contentContainerStyle={styles.list}>
      {rows.map((hut) => (
        <FeelRow key={hut.name} style={styles.wide}>
          <View style={styles.rounded}>
            <SwipeRow
              accessibilityLabel={hut.name}
              actions={[
                { title: 'Share', color: '#666666', icon: <Icon name="share" color="#FFFFFF" />, onPress: () => {} },
                {
                  title: 'Remove',
                  color: '#D92D20',
                  icon: <Icon name="close" color="#FFFFFF" />,
                  isDestructive: true,
                  onPress: () => setRows((now) => now.filter((row) => row !== hut)),
                },
              ]}
            >
              <HutRow hut={hut} />
            </SwipeRow>
          </View>
        </FeelRow>
      ))}
      {rows.length < huts.length && <Pill title="Put them back" onPress={() => setRows(huts)} />}
    </ScrollView>
  );
}

function ReorderStage() {
  const [rows, setRows] = useState(huts);
  return (
    <ScrollView contentContainerStyle={{ padding: 20 }}>
      <ReorderList items={rows} keyFor={nameOf} labelFor={nameOf} rowHeight={64} onChange={setRows} renderRow={(hut) => <HutRow hut={hut} />} />
    </ScrollView>
  );
}

function RefreshStage() {
  const [rows, setRows] = useState(huts.slice(0, 3));
  const [fresh, setFresh] = useState<Hut[]>([]);
  const load = async () => {
    await new Promise((done) => setTimeout(done, 1400));
    const next = huts.filter((hut) => !rows.includes(hut));
    if (next.length === 0) return null;
    return () => {
      setFresh(next);
      setRows([...next, ...rows]);
    };
  };
  return (
    <PullToRefresh load={load} contentContainerStyle={styles.fillAtLeast}>
      <View style={styles.list}>
        {rows.map((hut) => (
          <StaggeredReveal key={hut.name} index={fresh.includes(hut) ? fresh.indexOf(hut) : null} style={styles.wide}>
            <HutRow hut={hut} />
          </StaggeredReveal>
        ))}
      </View>
    </PullToRefresh>
  );
}

function SkeletonStage() {
  const colour = useColours();
  const [isLoading, setIsLoading] = useState(true);
  return (
    <View style={[styles.fill, styles.list, { justifyContent: 'center', gap: 24 }]}>
      <View style={styles.wide}>
        <SkeletonToContent isLoading={isLoading} skeleton={<View style={[styles.hut, { backgroundColor: colour.surfaceRaised }]} />}>
          <HutRow hut={huts[0]!} />
        </SkeletonToContent>
      </View>
      <Pill title={isLoading ? 'Load' : 'Again'} onPress={() => setIsLoading(!isLoading)} />
    </View>
  );
}

function TickerStage() {
  const colour = useColours();
  const [total, setTotal] = useState(97);
  return (
    <View style={[styles.middle, { gap: 24 }]}>
      <CounterTicker value={total} style={{ fontFamily: text.number.style.fontFamily, fontSize: 64, color: colour.ink }} />
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Pill title="Less 1" onPress={() => setTotal(total - 1)} />
        <Pill title="Plus 1" onPress={() => setTotal(total + 1)} />
      </View>
      <Pill title="Plus 250" onPress={() => setTotal(total + 250)} />
    </View>
  );
}

function PopStage() {
  const [likes, setLikes] = useState(18);
  return (
    <View style={[styles.middle, { gap: 24 }]}>
      <NumberPop trigger={likes} haptic={null}>
        <Txt kind="number">{likes}</Txt>
      </NumberPop>
      <Pill title="Like" onPress={() => setLikes(likes + 1)} />
    </View>
  );
}

function SwapStage() {
  const colour = useColours();
  const [isCopied, setIsCopied] = useState(false);
  useEffect(() => {
    if (!isCopied) return;
    const timer = setTimeout(() => setIsCopied(false), 1600);
    return () => clearTimeout(timer);
  }, [isCopied]);
  return (
    <View style={styles.middle}>
      <FeelButton onPress={() => setIsCopied(true)}>
        <Glass kind="clear" style={[styles.pill, { width: 200 }]}>
          <TextSwap style={[text.bodyStrong.style, { color: colour.ink }]}>{isCopied ? 'Copied' : 'Copy the link'}</TextSwap>
        </Glass>
      </FeelButton>
    </View>
  );
}

function RingStage() {
  const [part, setPart] = useState(0);
  return (
    <View style={[styles.middle, { gap: 32 }]}>
      <ProgressRing progress={part} size={140} lineWidth={12} />
      <Pill title={part >= 1 ? 'Empty it' : 'Add a quarter'} onPress={() => setPart(part >= 1 ? 0 : part + 0.25)} />
    </View>
  );
}

function StaggerStage() {
  const [round, setRound] = useState(0);
  return (
    <View style={[styles.middle, styles.list]}>
      {huts.slice(0, 5).map((hut, index) => (
        <StaggeredReveal key={`${hut.name} ${round}`} index={index} style={styles.wide}>
          <HutRow hut={hut} />
        </StaggeredReveal>
      ))}
      <Pill title="Again" onPress={() => setRound(round + 1)} />
    </View>
  );
}

function CelebrationStage() {
  const colour = useColours();
  const [isUp, setIsUp] = useState(false);
  return (
    <View style={styles.middle}>
      <Pill title="Finish the trail" onPress={() => setIsUp(true)} />
      <Celebration
        isOpen={isUp}
        onClose={() => setIsUp(false)}
        colours={['#FF9500', '#FF2D55', '#32ADE6', colour.ink]}
        prize={
          <View style={[styles.prize, { backgroundColor: colour.ink }]}>
            <Icon name="heart-on" size={44} color={colour.canvas} />
          </View>
        }
        words={
          <View style={{ alignItems: 'center', gap: 8 }}>
            <Txt kind="title">Trail done</Txt>
            <Txt kind="body" color={colour.inkSoft}>
              Twelve days, start to end
            </Txt>
          </View>
        }
      />
    </View>
  );
}

/** What to do, and what to feel for. */
export const recipes = {
  'button-press': { hint: 'Press and hold, then let go. The tap comes on letting go.', Stage: ButtonStage },
  toggle: { hint: 'Hold it down and watch the knob stretch.', Stage: ToggleStage },
  favourite: { hint: 'Tap twice, fast. It should turn round and never queue.', Stage: FavouriteStage },
  'success-check': { hint: 'Pay, and wait for the check to land.', Stage: SuccessStage },
  'error-shake': { hint: 'Tap a few times quickly. Each push starts from where it is.', Stage: ShakeStage },
  'sheet-drag-dismiss': { hint: 'Drag, flick, and catch it on its way out.', Stage: SheetStage },
  modal: { hint: 'Open it, then tap outside before it settles.', Stage: ModalStage },
  toast: { hint: 'Hold it to keep it there. Flick it up to send it away.', Stage: ToastStage },
  popover: { hint: "It should grow out of the button's corner.", Stage: PopoverStage },
  'menu-morph': { hint: 'The button becomes the menu.', Stage: MenuStage },
  'card-to-detail': { hint: 'Tap the card. Go back before it has finished opening.', Stage: CardStage },
  'tab-switch': { hint: 'Pages come from the side their tab is on.', Stage: TabStage },
  'segmented-slide': { hint: 'Tap across, then change your mind part way.', Stage: SegmentedStage },
  'carousel-snap': { hint: 'One tick for each card that reaches the middle.', Stage: CarouselStage },
  'row-enter-exit': { hint: 'Add and remove quickly. The rest should make room.', Stage: RowStage },
  'swipe-actions': { hint: 'Pull past the line, feel it, then pull back.', Stage: SwipeStage },
  reorder: { hint: 'Hold a row until it lifts, then drag.', Stage: ReorderStage },
  'pull-to-refresh': { hint: 'Pull until the ring closes, then let go.', Stage: RefreshStage },
  'skeleton-to-content': { hint: 'Load it. Nothing should jump.', Stage: SkeletonStage },
  'counter-ticker': { hint: 'Watch 99 become 100.', Stage: TickerStage },
  'number-pop': { hint: 'Tap fast. Each one should land.', Stage: PopStage },
  'text-swap': { hint: 'Tap to copy, and it goes back by itself.', Stage: SwapStage },
  'progress-ring': { hint: 'Fill it. It lands when it closes.', Stage: RingStage },
  'staggered-reveal': { hint: 'Five arrive one after another.', Stage: StaggerStage },
  celebration: { hint: 'Tap anywhere to leave, even at once.', Stage: CelebrationStage },
} as const;

export type RecipeName = keyof typeof recipes;

const styles = StyleSheet.create({
  fill: { flex: 1 },
  fillAtLeast: { flexGrow: 1 },
  middle: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  centred: { alignSelf: 'center' },
  line: { flexDirection: 'row', justifyContent: 'space-between', padding: 24 },
  list: { padding: 20, gap: 8, alignItems: 'center' },
  wide: { alignSelf: 'stretch' },
  rounded: { borderRadius: 20, borderCurve: 'continuous', overflow: 'hidden' },
  pill: { minHeight: 52, paddingHorizontal: 24, alignItems: 'center', justifyContent: 'center' },
  panel: { padding: 20, gap: 16, borderRadius: radius.card, borderCurve: 'continuous', alignItems: 'flex-start' },
  hut: { height: 64, padding: 8, gap: 12, flexDirection: 'row', alignItems: 'center', borderRadius: 20, borderCurve: 'continuous' },
  thumb: { width: 48, height: 48, borderRadius: radius.control },
  field: { alignSelf: 'stretch', marginHorizontal: 24, minHeight: 52, paddingHorizontal: 16, justifyContent: 'center', borderRadius: radius.control },
  handle: { width: 40, height: 5, borderRadius: 3, alignSelf: 'center' },
  menuLabel: { minHeight: 52, paddingHorizontal: 24, justifyContent: 'center' },
  menu: { paddingHorizontal: 20, paddingVertical: 8 },
  menuItem: { width: 180, height: 52, justifyContent: 'center' },
  cardPage: { paddingHorizontal: 20, paddingTop: 72, gap: 16 },
  tab: { flex: 1, minHeight: 52, alignItems: 'center', justifyContent: 'center' },
  slide: { height: 300, padding: 16, justifyContent: 'flex-end', borderRadius: radius.card, borderCurve: 'continuous', overflow: 'hidden' },
  prize: { width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center' },
});
