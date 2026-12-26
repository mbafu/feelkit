import { useId, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, Ellipse, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';
import { Avatar, Heading, type Place, PlaceRows, TabPage, Txt, useIsSolid } from '../parts';
import { radius, useColours } from '../theme';

const paid: Place[] = [
  { photo: 'black-sand', name: 'Ferry', detail: 'You paid, split with Theo', value: '$38' },
  { photo: 'campfire', name: 'Firewood', detail: 'Theo paid', value: '$12' },
  { photo: 'night-road', name: 'Petrol', detail: 'You paid, split with Theo', value: '$64' },
  { photo: 'coffee', name: 'Coffee', detail: 'Theo paid', value: '$11' },
];

export function PayTab() {
  const colour = useColours();
  return (
    <TabPage title="Pay" action="add">
      <View style={[styles.card, { backgroundColor: colour.surface }]}>
        <View style={styles.owed}>
          <View style={{ flex: 1 }}>
            <Txt kind="bodyStrong">You owe Mara</Txt>
            <Txt kind="small" color={colour.inkSoft}>
              Tide House, 3 nights, split two ways
            </Txt>
          </View>
          <Avatar name="Mara" />
        </View>
        <Txt kind="number">$465</Txt>
        <GreenGlass label="Pay Mara" />
      </View>
      <Heading>Paid this trip</Heading>
      <PlaceRows places={paid} />
    </TabPage>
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
  card: { marginTop: 4, marginHorizontal: 20, padding: 20, gap: 20, borderRadius: radius.card, borderCurve: 'continuous' },
  owed: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  button: { minHeight: 52, paddingHorizontal: 24, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  layers: { borderRadius: radius.pill, overflow: 'hidden' },
});
