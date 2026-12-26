import type { ReactElement } from 'react';
import { AccessibilityInfo, BackHandler, Text, View } from 'react-native';
import { GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import * as Reanimated from 'react-native-reanimated';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import * as kit from '../src';

// Only here. The spring test runs the real thing.
jest.mock('react-native-worklets', () => require('react-native-worklets/src/mock'));

const noop = () => {};
const box = <View style={{ height: 40 }} />;

function fakeHaptics() {
  return { press: jest.fn(), land: jest.fn(), pick: jest.fn(), success: jest.fn(), error: jest.fn() };
}

let haptics = fakeHaptics();
let isStill = false;

const inApp = (recipe: ReactElement) => (
  <GestureHandlerRootView>
    <kit.FeelProvider haptics={haptics}>{recipe}</kit.FeelProvider>
  </GestureHandlerRootView>
);

async function show(recipe: ReactElement) {
  let screen!: ReactTestRenderer;
  await act(async () => {
    screen = create(inApp(recipe));
  });
  return { screen, change: (next: ReactElement) => act(async () => screen.update(inApp(next))) };
}

const later = (ms: number) => act(async () => void jest.advanceTimersByTime(ms));
// Its published type leaves out the argument.
const animatedStyle = Reanimated.getAnimatedStyle as unknown as (node: unknown) => Record<string, unknown> | undefined;
const words = (screen: ReactTestRenderer) => screen.root.findAllByType(Text).map((text) => text.props.children);

beforeEach(() => {
  jest.useFakeTimers();
  haptics = fakeHaptics();
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockImplementation(async () => isStill);
});
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

const slot = { x: 20, y: 80, width: 300, height: 200 };
const actions = [{ title: 'Delete', color: 'red', isDestructive: true, onPress: noop }];
/** Every recipe by name, before and after the thing that sets it off. */
const every: Record<string, [ReactElement, ReactElement]> = {
  'button-press': [<kit.FeelButton>{box}</kit.FeelButton>, <kit.FeelButton disabled>{box}</kit.FeelButton>],
  toggle: [
    <kit.FeelToggle accessibilityLabel="Quiet" value={false} onValueChange={noop} />,
    <kit.FeelToggle accessibilityLabel="Quiet" value onValueChange={noop} />,
  ],
  favourite: [<kit.Favourite name="Hut" isOn={false} onChange={noop} />, <kit.Favourite name="Hut" isOn onChange={noop} />],
  'success-check': [<kit.SuccessCheck isDone={false}>{box}</kit.SuccessCheck>, <kit.SuccessCheck isDone>{box}</kit.SuccessCheck>],
  'error-shake': [<kit.ErrorShake trigger={0}>{box}</kit.ErrorShake>, <kit.ErrorShake trigger={1}>{box}</kit.ErrorShake>],
  'sheet-drag-dismiss': [
    <kit.DragSheet isOpen={false} onChange={noop} stops={[0.5, 1]}>{box}</kit.DragSheet>,
    <kit.DragSheet isOpen onChange={noop} stops={[0.5, 1]}>{box}</kit.DragSheet>,
  ],
  modal: [<kit.FeelModal isOpen={false} onClose={noop}>{box}</kit.FeelModal>, <kit.FeelModal isOpen onClose={noop}>{box}</kit.FeelModal>],
  toast: [<kit.Toast message={null} onHide={noop} />, <kit.Toast message="Saved" onHide={noop} />],
  popover: [
    <kit.FeelPopover isOpen={false} onClose={noop} anchor={box}>{box}</kit.FeelPopover>,
    <kit.FeelPopover isOpen onClose={noop} anchor={box}>{box}</kit.FeelPopover>,
  ],
  'menu-morph': [
    <kit.MenuMorph accessibilityLabel="Add" isOpen={false} onChange={noop} label={box}>{box}</kit.MenuMorph>,
    <kit.MenuMorph accessibilityLabel="Add" isOpen onChange={noop} label={box}>{box}</kit.MenuMorph>,
  ],
  'card-to-detail': [false, true].map((isOpen) => (
    <kit.CardToDetail key="card" isOpen={isOpen} onChange={noop} slot={slot} accessibilityLabel="Hut" cover={box} title={() => box} page={box} controls={() => box} />
  )) as [ReactElement, ReactElement],
  'tab-switch': [
    <kit.TabSwitch selection="a" tabs={['a', 'b']} renderPage={() => box} />,
    <kit.TabSwitch selection="b" tabs={['a', 'b']} renderPage={() => box} />,
  ],
  'segmented-slide': [
    <kit.SegmentedSlide selection="a" options={['a', 'b']} onChange={noop} renderLabel={() => box} />,
    <kit.SegmentedSlide selection="b" options={['a', 'b']} onChange={noop} renderLabel={() => box} />,
  ],
  'carousel-snap': [
    <kit.CarouselSnap current={0} items={['a']} keyFor={(item) => item} cardWidth={200} renderCard={() => box} />,
    <kit.CarouselSnap current={1} items={['a', 'b']} keyFor={(item) => item} cardWidth={200} renderCard={() => box} />,
  ],
  'row-enter-exit': [<View><kit.FeelRow key="a">{box}</kit.FeelRow></View>, <View><kit.FeelRow key="b">{box}</kit.FeelRow></View>],
  'swipe-actions': [
    <kit.SwipeRow accessibilityLabel="Row" actions={actions}>{box}</kit.SwipeRow>,
    <kit.SwipeRow accessibilityLabel="Row" actions={[]}>{box}</kit.SwipeRow>,
  ],
  reorder: [['a', 'b'], ['b', 'a']].map((items) => (
    <kit.ReorderList key="list" items={items} keyFor={(item) => item} labelFor={(item) => item} rowHeight={40} onChange={noop} renderRow={() => box} />
  )) as [ReactElement, ReactElement],
  'pull-to-refresh': [
    <kit.PullToRefresh load={async () => null}>{box}</kit.PullToRefresh>,
    <kit.PullToRefresh load={async () => noop}>{box}</kit.PullToRefresh>,
  ],
  'skeleton-to-content': [
    <kit.SkeletonToContent isLoading skeleton={box}>{box}</kit.SkeletonToContent>,
    <kit.SkeletonToContent isLoading={false} skeleton={box}>{box}</kit.SkeletonToContent>,
  ],
  'counter-ticker': [<kit.CounterTicker value={99} />, <kit.CounterTicker value={1024} />],
  'number-pop': [<kit.NumberPop trigger={0}>{box}</kit.NumberPop>, <kit.NumberPop trigger={1}>{box}</kit.NumberPop>],
  'text-swap': [<kit.TextSwap>Copy</kit.TextSwap>, <kit.TextSwap>Copied</kit.TextSwap>],
  'progress-ring': [<kit.ProgressRing progress={0.4} size={60} />, <kit.ProgressRing progress={1} size={60} />],
  'staggered-reveal': [<kit.StaggeredReveal index={0}>{box}</kit.StaggeredReveal>, <kit.StaggeredReveal index={null}>{box}</kit.StaggeredReveal>],
  celebration: [
    <kit.Celebration isOpen={false} onClose={noop} prize={box} words={box} />,
    <kit.Celebration isOpen onClose={noop} prize={box} words={box} />,
  ],
};

test('there are 25 recipes', () => expect(Object.keys(every)).toHaveLength(25));

describe.each([false, true])('Reduce Motion %s', (isOn) => {
  beforeEach(() => {
    isStill = isOn;
  });

  test.each(Object.keys(every))('%s goes there, back and away', async (name) => {
    const problems = jest.spyOn(console, 'error');
    const [before, after] = every[name];
    const { screen, change } = await show(before);
    await later(100);
    await change(after);
    await later(100); // part way
    await change(before);
    await later(4000);
    await act(async () => screen.unmount());
    expect(problems.mock.calls).toEqual([]);
  });

  test('success-check lands once, and not after it has left', async () => {
    const { screen, change } = await show(<kit.SuccessCheck isDone={false} />);
    await change(<kit.SuccessCheck isDone />);
    await later(2000);
    expect(haptics.land).toHaveBeenCalledTimes(1);
    await act(async () => screen.unmount());

    haptics.land.mockClear();
    const second = await show(<kit.SuccessCheck isDone={false} />);
    await second.change(<kit.SuccessCheck isDone />);
    await act(async () => second.screen.unmount());
    await later(2000);
    expect(haptics.land).not.toHaveBeenCalled();
  });
});

describe('what the hand is told', () => {
  beforeEach(() => {
    isStill = false;
  });

  test('a button speaks when the tap counts, not on finger down', async () => {
    const onPress = jest.fn();
    const { screen } = await show(<kit.FeelButton onPress={onPress}>{box}</kit.FeelButton>);
    const button = screen.root.findAll((node) => node.props.onPressIn && node.props.onPress)[0];
    await act(async () => button.props.onPressIn({}));
    expect(haptics.press).not.toHaveBeenCalled();
    await act(async () => button.props.onPress({}));
    expect(haptics.press).toHaveBeenCalledTimes(1);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  test('a finished check shown again is silent', async () => {
    await show(<kit.SuccessCheck isDone />);
    await later(2000);
    expect(haptics.land).not.toHaveBeenCalled();
  });

  test('a favourite changed by the server is silent', async () => {
    const { change } = await show(<kit.Favourite name="Hut" isOn={false} onChange={noop} />);
    await change(<kit.Favourite name="Hut" isOn onChange={noop} />);
    expect(haptics.press).not.toHaveBeenCalled();
  });

  test('a celebration left early plays nothing late', async () => {
    const { screen } = await show(<kit.Celebration isOpen onClose={noop} prize={box} words={box} />);
    await later(50);
    await act(async () => screen.unmount());
    await later(2000);
    expect(haptics.success).not.toHaveBeenCalled();
  });

  test('a ring lands only when it closes', async () => {
    const { change } = await show(<kit.ProgressRing progress={0.2} size={60} />);
    await change(<kit.ProgressRing progress={0.9} size={60} />);
    expect(haptics.land).not.toHaveBeenCalled();
    await change(<kit.ProgressRing progress={1} size={60} />);
    expect(haptics.land).toHaveBeenCalledTimes(1);
  });
});

test('a toast leaves by itself', async () => {
  const onHide = jest.fn();
  await show(<kit.Toast message="Saved" onHide={onHide} />);
  await later(kit.duration.read - 1);
  expect(onHide).not.toHaveBeenCalled();
  await later(1);
  expect(onHide).toHaveBeenCalledTimes(1);
});

test('VoiceOver reads the number, not its digits', async () => {
  const { screen } = await show(<kit.CounterTicker value={1024} format={(n) => `$${n}`} />);
  expect(screen.root.findAll((node) => node.props.accessibilityLabel === '$1024').length).toBeGreaterThan(0);
  expect(words(screen)).toContain('$');
});

test('VoiceOver can run a swipe action and move a row', async () => {
  const onPress = jest.fn();
  const onChange = jest.fn();
  const { screen } = await show(
    <View>
      <kit.SwipeRow accessibilityLabel="Mail" actions={[{ title: 'Archive', color: 'blue', onPress }]}>{box}</kit.SwipeRow>
      <kit.ReorderList items={['a', 'b']} keyFor={(item) => item} labelFor={(item) => item} rowHeight={40} onChange={onChange} renderRow={() => box} />
    </View>
  );
  const run = (label: string, actionName: string) =>
    act(async () => {
      const node = screen.root.findAll((found) => found.props.accessibilityLabel === label && found.props.onAccessibilityAction)[0];
      node.props.onAccessibilityAction({ nativeEvent: { actionName } });
    });
  await run('Mail', 'Archive');
  expect(onPress).toHaveBeenCalledTimes(1);
  await run('a', 'down');
  expect(onChange).toHaveBeenCalledWith(['b', 'a']);
});

test('a card and everything on it opens up together, and the press lets go', async () => {
  const card = (isOpen: boolean) => (
    <kit.CardToDetail isOpen={isOpen} onChange={noop} slot={slot} coverHeight={280} accessibilityLabel="Hut" cover={<View testID="cover" />} title={() => box} page={<View testID="page" />} controls={() => box} />
  );
  const { screen, change } = await show(card(false));
  const root = screen.root.find((node) => node.props.pointerEvents === 'box-none' && node.props.onLayout && typeof node.type === 'string');
  await act(async () => root.props.onLayout({ nativeEvent: { layout: { width: 400, height: 800 } } }));
  const tap = screen.root.findAll((node) => node.props.onPressIn && node.props.accessibilityLabel === 'Hut')[0]!;
  await act(async () => tap.props.onPressIn());
  await later(100);
  // The card's button is gone once the page is open, so nothing ever tells it the finger is up.
  await change(card(true));
  await later(3000);
  // The nearest animated view above each part.
  const lookAbove = (testID: string, key: string) => {
    let node = screen.root.findAll((each) => each.props.testID === testID)[0]!.parent;
    while (node && animatedStyle(node)?.[key] === undefined) node = node.parent;
    return animatedStyle(node)!;
  };
  expect(lookAbove('cover', 'height').height).toBeCloseTo(280, 0);
  expect(lookAbove('page', 'top').top).toBeCloseTo(280, 0);
  const frame = lookAbove('page', 'borderRadius');
  expect(frame.width).toBeCloseTo(400, 0);
  expect((frame.transform as { scale: number }[])[0]!.scale).toBeCloseTo(1, 2);
});

/** The last number in a style's transform with this name, from the outermost view that has one. */
const moved = (screen: ReactTestRenderer, name: string) =>
  screen.root
    .findAll((node) => typeof node.type === 'string')
    .flatMap((node) => ((animatedStyle(node)?.transform ?? []) as Record<string, number | { current: number }>[]).flatMap((part) => {
      const value = part[name];
      // A spring started inside a style shows up as the running spring.
      return value === undefined ? [] : typeof value === 'object' ? value.current : value;
    }));
const most = (list: number[], home = 0) => Math.max(0, ...list.map((value) => Math.abs(value - home)));
type Handlers = Record<'onBegin' | 'onStart' | 'onUpdate' | 'onEnd' | 'onFinalize', ((finger: object, isDone: boolean) => void) | undefined>;
/** Plays one drag through the recipe's own handlers, in the order a real one calls them. */
const drag = async (screen: ReactTestRenderer, steps: Record<string, number>[]) => {
  await act(async () => {
    const { handlers } = screen.root.findByType(GestureDetector).props.gesture as unknown as { handlers: Handlers };
    const still = { translationX: 0, translationY: 0, velocityX: 0, velocityY: 0 };
    const last = { ...still, ...steps[steps.length - 1] };
    handlers.onBegin?.(still, true);
    handlers.onStart?.(still, true);
    for (const step of steps) handlers.onUpdate?.({ ...still, ...step }, true);
    handlers.onEnd?.(last, true);
    handlers.onFinalize?.(last, true);
  });
  await later(1);
};
const layOut = (screen: ReactTestRenderer, width: number, height: number) =>
  act(async () => {
    const nodes = screen.root.findAll((node) => typeof node.type === 'string' && typeof node.props.onLayout === 'function');
    for (const node of nodes) node.props.onLayout({ nativeEvent: { layout: { x: 0, y: 0, width, height } } });
  });

/** The furthest it got from home over the next `frames` frames. */
async function furthest(screen: ReactTestRenderer, name: string, home = 0, frames = 12) {
  let far = 0;
  for (let frame = 0; frame < frames; frame++) {
    await later(16);
    far = Math.max(far, most(moved(screen, name), home));
  }
  return far;
}

describe('things that are pushed really move', () => {
  test('error-shake, twice in a row', async () => {
    const { screen, change } = await show(<kit.ErrorShake trigger={0}>{box}</kit.ErrorShake>);
    await change(<kit.ErrorShake trigger={1}>{box}</kit.ErrorShake>);
    expect(await furthest(screen, 'translateX', 0, 4)).toBeGreaterThan(5);
    await change(<kit.ErrorShake trigger={2}>{box}</kit.ErrorShake>);
    expect(await furthest(screen, 'translateX')).toBeGreaterThan(5);
  });

  test('number-pop', async () => {
    const { screen, change } = await show(<kit.NumberPop trigger={0}>{box}</kit.NumberPop>);
    await change(<kit.NumberPop trigger={1}>{box}</kit.NumberPop>);
    expect(await furthest(screen, 'scale', 1)).toBeGreaterThan(0.05);
  });

  test('progress-ring, and when tenths add up to just under 1', async () => {
    const { screen, change } = await show(<kit.ProgressRing size={60} progress={0.9} />);
    await change(<kit.ProgressRing size={60} progress={0.9999999999999999} />);
    expect(await furthest(screen, 'scale', 1)).toBeGreaterThan(0.02);
    expect(haptics.land).toHaveBeenCalledTimes(1);
  });
});

test('a success check that has to wait again turns again, at full size', async () => {
  const at = (isDone: boolean) => <kit.SuccessCheck isDone={isDone}>{box}</kit.SuccessCheck>;
  const { screen, change } = await show(at(false));
  await later(200);
  await change(at(true));
  await later(250);
  await change(at(false));
  await later(400);
  const angle = () => (moved(screen, 'rotate') as unknown as string[]).join();
  const before = angle();
  await later(200);
  expect(angle()).not.toBe(before);
  expect(moved(screen, 'scale')).toContain(1);
  expect(moved(screen, 'scale')).not.toContain(0.8);
});

test('a celebration closed before the prize lands stays silent', async () => {
  const at = (isOpen: boolean) => <kit.Celebration isOpen={isOpen} onClose={noop} prize={box} words={box} />;
  const { change } = await show(at(false));
  await change(at(true));
  await later(80);
  await change(at(false));
  await later(1000);
  expect(haptics.success).not.toHaveBeenCalled();
});

test('a toast tells the newest listener, not the one it started with', async () => {
  const old = jest.fn();
  const now = jest.fn();
  const { change } = await show(<kit.Toast message="Saved" onHide={old} />);
  await later(1000);
  await change(<kit.Toast message="Saved" onHide={now} />);
  await later(4000);
  expect(old).not.toHaveBeenCalled();
  expect(now).toHaveBeenCalledTimes(1);
});

test('a row added to a reorder list starts in its place', async () => {
  const list = (items: string[]) => (
    <kit.ReorderList items={items} keyFor={(item) => item} labelFor={(item) => item} rowHeight={40} onChange={noop} renderRow={() => box} />
  );
  const { screen, change } = await show(list(['a', 'b', 'c']));
  await later(500);
  await change(list(['a', 'b', 'c', 'd']));
  await later(16);
  expect(moved(screen, 'translateY').at(-1)).toBeCloseTo(144, 0);
});

test('a tab opened for the first time comes from its own side', async () => {
  const at = (selection: string) => <kit.TabSwitch selection={selection} tabs={['a', 'b', 'c']} renderPage={() => box} />;
  const { screen, change } = await show(at('a'));
  await change(at('c'));
  await later(1000);
  await change(at('b'));
  await later(16);
  // Pages are drawn in tab order, so b is the middle one. It sits to the left of c.
  expect(moved(screen, 'translateX')[1]).toBeLessThan(0);
});

test('the back button closes what is on top', async () => {
  const pressed: (() => unknown)[] = [];
  jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_, listener) => {
    pressed.push(listener as () => unknown);
    return { remove: noop };
  });
  const close = jest.fn();
  await show(<kit.FeelModal isOpen onClose={close}>{box}</kit.FeelModal>);
  expect(pressed.map((listener) => listener())).toEqual([true]);
  expect(close).toHaveBeenCalledTimes(1);
});

describe('with a finger on it', () => {
  test('a sheet the app will not close comes back', async () => {
    const asked = jest.fn();
    const { screen } = await show(<kit.DragSheet isOpen onChange={asked}>{box}</kit.DragSheet>);
    await layOut(screen, 390, 400);
    await later(1500);
    expect(most(moved(screen, 'translateY'))).toBeCloseTo(0, 0);
    await drag(screen, [{ translationY: 100 }, { translationY: 380, velocityY: 900 }]);
    expect(asked).toHaveBeenCalledWith(false);
    await later(3000);
    expect(most(moved(screen, 'translateY'))).toBeCloseTo(0, 0);
  });

  test('a swiped row comes back when the action did not take it away', async () => {
    const remove = jest.fn();
    const { screen } = await show(
      <kit.SwipeRow accessibilityLabel="Row" actions={[{ title: 'Delete', color: 'red', isDestructive: true, onPress: remove }]}>{box}</kit.SwipeRow>
    );
    await layOut(screen, 300, 60);
    await drag(screen, [{ translationX: -100 }, { translationX: -260 }]);
    expect(remove).toHaveBeenCalledTimes(1);
    await later(400);
    expect(most(moved(screen, 'translateX'))).toBeGreaterThan(290);
    await later(2500);
    expect(most(moved(screen, 'translateX'))).toBeCloseTo(0, 0);
  });
});
