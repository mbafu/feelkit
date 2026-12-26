import { CounterTicker, FeelButton, FeelRow, SuccessCheck, SwipeRow } from 'feelkit';
import { useEffect, useId, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { LayoutAnimationConfig } from 'react-native-reanimated';
import Svg, { Defs, Ellipse, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';
import { useDemo, WidePill } from '../demo';
import { Icon } from '../icons';
import { AddMenu, Avatar, Heading, type Place, PlaceRow, TabPage, Txt, useIsSolid } from '../parts';
import { radius, text, useColours } from '../theme';

const firstPaid: Place[] = [
  { photo: 'black-sand', name: 'Ferry', detail: 'You paid, split with Theo', value: '$38' },
  { photo: 'campfire', name: 'Firewood', detail: 'Theo paid', value: '$12' },
  { photo: 'night-road', name: 'Petrol', detail: 'You paid, split with Theo', value: '$64' },
  { photo: 'coffee', name: 'Coffee', detail: 'Theo paid', value: '$11' },
];

const extras: Place[] = [
  { photo: 'forest-walk', name: 'Park pass', detail: 'You paid, split with Theo', value: '$27' },
  { photo: 'wood-stove', name: 'Groceries', detail: 'You paid, split with Theo', value: '$52' },
  { photo: 'tide-house', name: 'Late checkout', detail: 'Theo paid', value: '$30' },
];

export function PayTab() {
  const { say, show } = useDemo();
  const [paid, setPaid] = useState(firstPaid);
  /** The last one taken away, and where it was. */
  const [removed, setRemoved] = useState<{ place: Place; index: number } | null>(null);
  const remove = (place: Place) => {
    setRemoved({ place, index: paid.indexOf(place) });
    setPaid(paid.filter((row) => row !== place));
  };
  const putBack = (place: Place, index: number) => {
    setPaid([...paid.slice(0, index), place, ...paid.slice(index)]);
    setRemoved(null);
  };
  const add = (name: string) => {
    const extra = extras.find((item) => item.name === name);
    if (!extra) return;
    if (paid.includes(extra)) {
      say(`${name} is already there`);
      return;
    }
    setPaid([extra, ...paid]);
    if (removed?.place === extra) setRemoved(null);
  };
  return (
    <TabPage title="Pay" action={<AddMenu choices={extras.map(({ name }) => name)} onAdd={add} />}>
      <OweCard />
      <Heading>Paid this trip</Heading>
      <View style={styles.rows}>
        <LayoutAnimationConfig skipEntering>
          {paid.map((place) => (
            <FeelRow key={place.name}>
              <View style={styles.rounded}>
                <SwipeRow
                  accessibilityLabel={`${place.name}, ${place.detail}, ${place.value}`}
                  actions={[
                    {
                      title: 'Remove',
                      color: '#D92D20',
                      icon: <Icon name="close" color="#FFFFFF" />,
                      isDestructive: true,
                      onPress: () => remove(place),
                    },
                  ]}
                >
                  <PlaceRow place={place} onPress={() => show(place)} />
                </SwipeRow>
              </View>
            </FeelRow>
          ))}
          {removed && (
            <FeelRow key="put back">
              <WidePill title={`Put ${removed.place.name} back`} onPress={() => putBack(removed.place, removed.index)} />
            </FeelRow>
          )}
        </LayoutAnimationConfig>
      </View>
    </TabPage>
  );
}

function OweCard() {
  const colour = useColours();
  const [stage, setStage] = useState<'owing' | 'paying' | 'paid' | 'settled'>('owing');
  const isChecking = stage === 'paying' || stage === 'paid';
  const isSettled = stage === 'settled';
  // Stands in for the payment service saying yes, and then for you putting the phone down.
  useEffect(() => {
    if (!isChecking) return;
    const timer = setTimeout(() => setStage(stage === 'paying' ? 'paid' : 'settled'), stage === 'paying' ? 1200 : 2400);
    return () => clearTimeout(timer);
  }, [stage]);
  return (
    <View style={[styles.card, { backgroundColor: colour.surface }]}>
      <View
        pointerEvents={isChecking ? 'none' : 'auto'}
        accessibilityElementsHidden={isChecking}
        style={{ gap: 20, opacity: isChecking ? 0 : 1 }}
      >
        <View style={styles.owed}>
          <View style={{ flex: 1 }}>
            <Txt kind="bodyStrong">{isSettled ? 'All square with Mara' : 'You owe Mara'}</Txt>
            <Txt kind="small" color={colour.inkSoft}>
              Tide House, 3 nights, split two ways
            </Txt>
          </View>
          <Avatar name="Mara" />
        </View>
        <CounterTicker
          value={isSettled ? 0 : 465}
          format={(value) => `$${value}`}
          style={{ fontFamily: text.number.style.fontFamily, fontSize: 44, color: colour.ink }}
        />
        <FeelButton
          accessibilityLabel={isSettled ? 'Owe Mara again' : 'Pay Mara'}
          onPress={() => setStage(isSettled ? 'owing' : 'paying')}
        >
          <GreenGlass label={isSettled ? 'Owe Mara again' : 'Pay Mara'} />
        </FeelButton>
      </View>
      {isChecking && (
        <View style={[StyleSheet.absoluteFill, styles.check]}>
          <SuccessCheck isDone={stage === 'paid'}>
            <Txt kind="heading">Paid Mara $465</Txt>
          </SuccessCheck>
        </View>
      )}
    </View>
  );
}

/** The main button's look. One on a screen, never on anything else. It sits on a flat card, so there is nothing to blur. */
function GreenGlass({ label }: { label: string }) {
  const colour = useColours();
  const isSolid = useIsSolid();
  const id = useId();
  const [{ width, height }, setSize] = useState({ width: 0, height: 0 });
  return (
    <View
      onLayout={({ nativeEvent }) => setSize(nativeEvent.layout)}
      style={[
        styles.button,
        isSolid
          ? { backgroundColor: colour.glassTintSolid, borderWidth: 1.25, borderColor: colour.glassTintEdge }
          : {
              backgroundColor: colour.glassTint,
              boxShadow: `0 8px 18px ${colour.glassTintCast}, inset 0 -3px 9px ${colour.glassTintLight}`,
            },
      ]}
    >
      {!isSolid && width > 0 && (
        <View style={[StyleSheet.absoluteFill, styles.layers]}>
          <Svg width={width} height={height}>
            <Defs>
              <RadialGradient id={`${id}glow`}>
                <Stop offset={0} stopColor={colour.glassTintLight} />
                <Stop offset={1} stopColor="#7DFF38" stopOpacity={0} />
              </RadialGradient>
              <RadialGradient id={`${id}shine`}>
                <Stop offset={0} stopColor="#E6FFD6" stopOpacity={0.26} />
                <Stop offset={1} stopColor="#E6FFD6" stopOpacity={0} />
              </RadialGradient>
              <LinearGradient id={`${id}edge`} x1={0} y1={0} x2={1} y2={1}>
                <Stop offset={0} stopColor={colour.glassTintEdge} />
                <Stop offset={0.4} stopColor="#D8FFC2" stopOpacity={0.12} />
                <Stop offset={0.62} stopColor="#D8FFC2" stopOpacity={0.12} />
                <Stop offset={1} stopColor="#D8FFC2" stopOpacity={0.6} />
              </LinearGradient>
            </Defs>
            <Ellipse cx={width / 2} cy={height * 1.15} rx={width * 0.81} ry={height * 0.625} fill={`url(#${id}glow)`} />
            <Ellipse cx={width * 0.18} cy={0} rx={width * 0.49} ry={height * 0.79} fill={`url(#${id}shine)`} />
            <Rect
              x={0.625}
              y={0.625}
              width={width - 1.25}
              height={height - 1.25}
              rx={(height - 1.25) / 2}
              fill="none"
              stroke={`url(#${id}edge)`}
              strokeWidth={1.25}
            />
          </Svg>
        </View>
      )}
      <Txt kind="bodyStrong" color={colour.photoInk}>
        {label}
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { marginTop: 4, marginHorizontal: 20, padding: 20, borderRadius: radius.card, borderCurve: 'continuous' },
  check: { alignItems: 'center', justifyContent: 'center' },
  owed: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  button: { minHeight: 52, paddingHorizontal: 24, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  layers: { borderRadius: radius.pill, overflow: 'hidden' },
  rows: { paddingHorizontal: 20, gap: 12 },
  rounded: { borderRadius: radius.control, borderCurve: 'continuous', overflow: 'hidden' },
});
