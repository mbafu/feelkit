import { FeelButton, type FeelName, FeelProvider as LibraryFeel, SegmentedSlide, springs } from 'feelkit';
import { expoHaptics } from 'feelkit/expo';
import { createContext, type ReactNode, useContext, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Glass, RoundIcon, Txt, useIsLargeText } from '../parts';
import { radius, useColours } from '../theme';

// The motion itself is in the feelkit package. gallery.tsx lists every recipe and stages.tsx plays them.
// This switch sets the feel for all of them.

const feels = [
  { name: 'calm', title: 'Calm', spring: springs.calm },
  { name: 'snappy', title: 'Snappy', spring: springs.snappy },
  { name: 'playful', title: 'Playful', spring: springs.playful },
] as const satisfies readonly { name: FeelName; title: string; spring: object }[];

type Feel = (typeof feels)[number];

const names = feels.map(({ name }) => name);
const feelNamed = (name: FeelName): Feel => feels.find((item) => item.name === name) ?? feels[1];

const FeelContext = createContext<{ feel: Feel; setFeel: (feel: Feel) => void }>({
  feel: feels[1],
  setFeel: () => {},
});

export const useFeel = () => useContext(FeelContext);

export function FeelProvider({ children }: { children: ReactNode }) {
  const [feel, setFeel] = useState<Feel>(feels[1]);
  return (
    <FeelContext value={{ feel, setFeel }}>
      <LibraryFeel feel={feel.name} haptics={expoHaptics}>
        {children}
      </LibraryFeel>
    </FeelContext>
  );
}

type FeelSheetProps = { isOpen: boolean; onClose: () => void; onShowGallery: () => void };

export function FeelSheet({ isOpen, onClose, onShowGallery }: FeelSheetProps) {
  const colour = useColours();
  const { top } = useSafeAreaInsets();
  const { feel } = useFeel();
  const { stiffness, damping, mass } = feel.spring;
  // The same spring in the words the design system uses.
  const response = (2 * Math.PI) / Math.sqrt(stiffness / mass);
  const dampingRatio = damping / (2 * Math.sqrt(stiffness * mass));
  return (
    <Modal visible={isOpen} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.page} onAccessibilityEscape={onClose} accessibilityViewIsModal>
        <Pressable accessible={false} onPress={onClose} style={[StyleSheet.absoluteFill, styles.dim]} />
        <View style={[styles.sheet, { marginTop: top + 8, backgroundColor: colour.surface, borderColor: colour.glassClearEdge }]}>
          <ScrollView contentContainerStyle={styles.content} alwaysBounceVertical={false}>
            <View style={styles.titleRow}>
              <Txt kind="title" accessibilityRole="header" style={styles.title}>
                Feel
              </Txt>
              <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose}>
                <RoundIcon name="close" />
              </Pressable>
            </View>
            <Txt kind="small" color={colour.inkSoft}>
              For the whole app
            </Txt>
            <FeelSwitch />
            <FeelButton onPress={onShowGallery}>
              <Glass kind="clear" style={styles.gallery}>
                <Txt kind="bodyStrong">Play all 25 recipes</Txt>
              </Glass>
            </FeelButton>
            <View style={[styles.card, { backgroundColor: colour.surfaceRaised }]}>
              <Figure value={`${response.toFixed(2)} s`} label="Response" />
              <Figure value={dampingRatio.toFixed(2)} label="Damping" />
              <Txt kind="label" color={colour.inkSoft} style={styles.capitals}>
                In React Native
              </Txt>
              <Txt kind="code">{`stiffness ${stiffness.toFixed(1)}, damping ${damping.toFixed(1)}, mass ${mass}`}</Txt>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

function Figure({ value, label }: { value: string; label: string }) {
  const colour = useColours();
  return (
    <View accessible style={{ gap: 4 }}>
      <Txt kind="title">{value}</Txt>
      <Txt kind="label" color={colour.inkSoft} style={styles.capitals}>
        {label}
      </Txt>
    </View>
  );
}

export function FeelSwitch() {
  const colour = useColours();
  const { feel, setFeel } = useFeel();
  // Three words do not fit side by side at the largest text sizes.
  const isStacked = useIsLargeText();
  const label = ({ title }: Feel, isPicked: boolean) => (
    <Txt kind={isPicked ? 'bodyStrong' : 'body'} color={isPicked ? colour.ink : colour.inkSoft}>
      {title}
    </Txt>
  );
  if (!isStacked) {
    return (
      <SegmentedSlide
        selection={feel.name}
        options={names}
        onChange={(name) => setFeel(feelNamed(name))}
        renderLabel={(name, isPicked) => label(feelNamed(name), isPicked)}
      />
    );
  }
  return (
    <View style={[styles.switch, { backgroundColor: colour.glassClear, borderColor: colour.glassClearEdge }]}>
      {feels.map((item) => {
        const isPicked = item.name === feel.name;
        return (
          <FeelButton
            key={item.name}
            haptic="pick"
            accessibilityLabel={item.title}
            accessibilityState={{ selected: isPicked }}
            onPress={() => setFeel(item)}
            style={[styles.segment, isPicked && { backgroundColor: colour.picked }]}
          >
            {label(item, isPicked)}
          </FeelButton>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, justifyContent: 'flex-end' },
  dim: { backgroundColor: 'rgba(11,12,12,0.5)' },
  sheet: { flexShrink: 1, margin: 8, borderRadius: radius.sheet, borderCurve: 'continuous', borderWidth: 1, overflow: 'hidden' },
  content: { padding: 20, gap: 12 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: { flex: 1 },
  card: { padding: 16, gap: 12, borderRadius: radius.card, borderCurve: 'continuous' },
  gallery: { minHeight: 52, alignItems: 'center', justifyContent: 'center' },
  capitals: { textTransform: 'uppercase' },
  switch: { padding: 3, borderWidth: 1, borderRadius: 26, borderCurve: 'continuous' },
  segment: { minHeight: 44, borderRadius: 22, borderCurve: 'continuous', alignItems: 'center', justifyContent: 'center' },
});
