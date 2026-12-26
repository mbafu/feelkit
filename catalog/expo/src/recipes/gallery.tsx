import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '../icons';
import { RoundIcon, Txt } from '../parts';
import { radius, useColours } from '../theme';
import { FeelSwitch } from './feel';
import { type RecipeName, recipes } from './stages';

const names = Object.keys(recipes) as RecipeName[];

/** Every recipe in the library, in the order of the skill's list. */
export function Gallery({ onClose }: { onClose: () => void }) {
  const colour = useColours();
  const { top, bottom } = useSafeAreaInsets();
  const [shown, setShown] = useState<RecipeName | null>(null);
  if (shown) return <RecipePage name={shown} onClose={() => setShown(null)} />;
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: colour.canvas }]}>
      <ScrollView contentContainerStyle={{ paddingTop: top + 8, paddingBottom: bottom + 20, paddingHorizontal: 20 }}>
        <View style={styles.header}>
          <Txt kind="number" accessibilityRole="header">
            Recipes
          </Txt>
          <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose}>
            <RoundIcon name="close" />
          </Pressable>
        </View>
        {names.map((name) => (
          <Pressable key={name} accessibilityRole="button" onPress={() => setShown(name)} style={[styles.row, { borderColor: colour.line }]}>
            <Txt kind="body">{name}</Txt>
            <Icon name="next" color={colour.inkSoft} />
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

function RecipePage({ name, onClose }: { name: RecipeName; onClose: () => void }) {
  const colour = useColours();
  const { top, bottom } = useSafeAreaInsets();
  const { hint, Stage } = recipes[name];
  return (
    <View style={[StyleSheet.absoluteFill, styles.page, { backgroundColor: colour.canvas, paddingTop: top + 8, paddingBottom: bottom + 8 }]}>
      <View style={[styles.header, styles.inset]}>
        <Txt kind="label" color={colour.inkSoft}>
          {name}
        </Txt>
        <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose}>
          <RoundIcon name="close" />
        </Pressable>
      </View>
      <Txt kind="small" color={colour.inkSoft} style={styles.inset}>
        {hint}
      </Txt>
      <View style={[styles.stage, { borderColor: colour.line }]}>
        <Stage />
      </View>
      <View style={styles.inset}>
        <FeelSwitch />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  row: { minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1 },
  page: { gap: 12 },
  inset: { marginHorizontal: 20 },
  stage: { flex: 1, marginHorizontal: 8, borderWidth: 1, borderRadius: radius.card, borderCurve: 'continuous', overflow: 'hidden' },
});
