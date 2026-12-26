import { TabSwitch } from 'feelkit';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { DemoLayer } from './src/demo';
import { Icon } from './src/icons';
import { GalleryContext, Glass, Txt } from './src/parts';
import { FeelProvider } from './src/recipes/feel';
import { Gallery } from './src/recipes/gallery';
import { ChatTab } from './src/tabs/chat';
import { FeedTab } from './src/tabs/feed';
import { PayTab } from './src/tabs/pay';
import { PlayTab } from './src/tabs/play';
import { StayTab } from './src/tabs/stay';
import { useColours } from './src/theme';

const pages = [
  { name: 'stay', title: 'Stay' },
  { name: 'feed', title: 'Feed' },
  { name: 'pay', title: 'Pay' },
  { name: 'play', title: 'Play' },
  { name: 'chat', title: 'Chat' },
] as const;

type PageName = (typeof pages)[number]['name'];
const names = pages.map(({ name }) => name);

const pageNamed = { stay: <StayTab />, feed: <FeedTab />, pay: <PayTab />, play: <PlayTab />, chat: <ChatTab /> };

export function App() {
  return (
    <GestureHandlerRootView>
      <SafeAreaProvider>
        <FeelProvider>
          <Tabs />
        </FeelProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

function Tabs() {
  const colour = useColours();
  const [shown, setShown] = useState<PageName>('stay');
  const [isGalleryOpen, setIsGalleryOpen] = useState(false);
  return (
    <GalleryContext value={() => setIsGalleryOpen(true)}>
      <View style={{ flex: 1, backgroundColor: colour.canvas }}>
        <View style={StyleSheet.absoluteFill} accessibilityElementsHidden={isGalleryOpen}>
          <DemoLayer>
            {/* Every tab stays alive once opened, so each one keeps its place when you come back. */}
            <TabSwitch selection={shown} tabs={names} renderPage={(name) => pageNamed[name]} />
            <TabBar shown={shown} onPick={setShown} />
          </DemoLayer>
        </View>
        {isGalleryOpen && <Gallery onClose={() => setIsGalleryOpen(false)} />}
      </View>
    </GalleryContext>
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
