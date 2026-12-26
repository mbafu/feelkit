import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from './src/icons';
import { Glass, Txt } from './src/parts';
import { FeelProvider } from './src/recipes/feel';
import { ChatTab } from './src/tabs/chat';
import { FeedTab } from './src/tabs/feed';
import { PayTab } from './src/tabs/pay';
import { PlayTab } from './src/tabs/play';
import { StayTab } from './src/tabs/stay';
import { useColours } from './src/theme';

const pages = [
  { name: 'stay', title: 'Stay', Page: StayTab },
  { name: 'feed', title: 'Feed', Page: FeedTab },
  { name: 'pay', title: 'Pay', Page: PayTab },
  { name: 'play', title: 'Play', Page: PlayTab },
  { name: 'chat', title: 'Chat', Page: ChatTab },
] as const;

type PageName = (typeof pages)[number]['name'];

export function App() {
  return (
    <SafeAreaProvider>
      <FeelProvider>
        <Tabs />
      </FeelProvider>
    </SafeAreaProvider>
  );
}

function Tabs() {
  const colour = useColours();
  const [shown, setShown] = useState<PageName>('stay');
  return (
    <View style={{ flex: 1, backgroundColor: colour.canvas }}>
      {/* Every tab stays mounted, so each one keeps its place when you come back. */}
      {pages.map(({ name, Page }) => (
        <View key={name} style={[StyleSheet.absoluteFill, name !== shown && { display: 'none' }]}>
          <Page />
        </View>
      ))}
      <TabBar shown={shown} onPick={setShown} />
    </View>
  );
}

/** Drawn here, not Apple's, because Apple's bar would bring in San Francisco. */
function TabBar({ shown, onPick }: { shown: PageName; onPick: (name: PageName) => void }) {
  const colour = useColours();
  const { bottom } = useSafeAreaInsets();
  return (
    <Glass kind="bar" style={[styles.bar, { bottom: Math.max(bottom - 13, 8) }]}>
      {pages.map(({ name, title }) => {
        const isPicked = name === shown;
        const ink = isPicked ? colour.ink : colour.inkSoft;
        return (
          <Pressable
            key={name}
            testID="tab"
            accessibilityRole="tab"
            accessibilityLabel={title}
            accessibilityState={{ selected: isPicked }}
            onPress={() => onPick(name)}
            style={[styles.tab, isPicked && { backgroundColor: colour.picked }]}
          >
            <Icon name={isPicked ? `${name}-on` : name} color={ink} />
            {/* Apple's own tab labels do not grow with the text size either. */}
            <Txt kind="tab" color={ink} allowFontScaling={false}>
              {title}
            </Txt>
          </Pressable>
        );
      })}
    </Glass>
  );
}

const styles = StyleSheet.create({
  bar: { position: 'absolute', left: 20, right: 20, height: 64, padding: 4, flexDirection: 'row' },
  tab: { flex: 1, borderRadius: 28, alignItems: 'center', justifyContent: 'center', gap: 4 },
});
