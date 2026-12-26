import { ErrorShake, FeelButton, FeelRow, NumberPop } from 'feelkit';
import { useEffect, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { LayoutAnimationConfig } from 'react-native-reanimated';
import { Opens, useDemo } from '../demo';
import { Icon } from '../icons';
import { Avatar, Glass, Photo, SearchButton, TabPage, Txt } from '../parts';
import type { Person } from '../photos';
import { radius, text, useColours } from '../theme';

/** With no `from`, it is yours. */
type Message = { id: number; from?: Person; words: string; emoji?: string; count?: number; isMineToo?: boolean; hasPhoto?: boolean };

const first: Message[] = [
  { id: 0, from: 'Mara', words: 'The key is in the lockbox by the front door.', emoji: '❤️', count: 2 },
  { id: 1, words: 'Thanks, got it.' },
  { id: 2, from: 'Theo', words: 'We should arrive by 4 pm.', emoji: '👍', count: 1 },
  { id: 3, words: 'Check-in opens at 3 pm.' },
  { id: 4, from: 'Mara', words: 'The wood stove is ready.', hasPhoto: true },
];

export function ChatTab() {
  const colour = useColours();
  const { say } = useDemo();
  const [messages, setMessages] = useState(first);
  // Theo answers once, then stays quiet.
  const [isTheoTyping, setIsTheoTyping] = useState(true);
  const isYours = messages[messages.length - 1]?.from === undefined;
  useEffect(() => {
    if (!isTheoTyping || !isYours) return;
    const timer = setTimeout(() => {
      setIsTheoTyping(false);
      setMessages((now) => [...now, { id: now.length, from: 'Theo', words: 'See you there.', emoji: '👋', count: 1 }]);
    }, 1600);
    return () => clearTimeout(timer);
  }, [isTheoTyping, isYours, messages.length]);
  const react = (id: number) =>
    setMessages((now) =>
      now.map((message) =>
        message.id === id
          ? { ...message, isMineToo: !message.isMineToo, count: (message.count ?? 0) + (message.isMineToo ? -1 : 1) }
          : message
      )
    );
  return (
    <TabPage
      title="Chat"
      newest={messages.length}
      action={<SearchButton place="Chat" names={messages.map(({ words }) => words)} found={(words) => say(`Found: ${words}`)} />}
      bar={<MessageField onSend={(words) => setMessages((now) => [...now, { id: now.length, words }])} />}
    >
      <View style={styles.messages}>
        <Txt kind="small" color={colour.inkSoft} style={{ textAlign: 'center' }}>
          Today, 9:32
        </Txt>
        <LayoutAnimationConfig skipEntering>
          {messages.map((message) => (
            <FeelRow key={message.id}>
              {message.from ? (
                <Received message={message} from={message.from} onReact={() => react(message.id)} />
              ) : (
                <View accessible accessibilityLabel={`You: ${message.words}`} style={styles.sent}>
                  <Bubble isMine>{message.words}</Bubble>
                </View>
              )}
            </FeelRow>
          ))}
          {isTheoTyping && (
            <FeelRow key="typing">
              <View accessible accessibilityLabel="Theo is typing" style={styles.received}>
                <Avatar name="Theo" size={32} />
                <View style={[styles.typing, { backgroundColor: colour.surfaceRaised }]}>
                  {[1, 0.75, 0.5].map((opacity) => (
                    <View key={opacity} style={[styles.ball, { opacity, backgroundColor: colour.ink }]} />
                  ))}
                </View>
              </View>
            </FeelRow>
          )}
        </LayoutAnimationConfig>
      </View>
    </TabPage>
  );
}

function Received({ message, from, onReact }: { message: Message; from: Person; onReact: () => void }) {
  const colour = useColours();
  const { words, emoji, count, isMineToo, hasPhoto } = message;
  return (
    <View style={styles.received}>
      <Avatar name={from} size={32} />
      <View style={styles.content}>
        {hasPhoto && (
          <Opens id="chat stove" place={{ photo: 'wood-stove', name: 'Wood stove', detail: 'From Mara, today', value: '' }}>
            <Photo name="wood-stove" style={styles.photo} />
            <View style={[StyleSheet.absoluteFill, styles.photoEdge, { borderColor: colour.line }]} />
          </Opens>
        )}
        <View accessible accessibilityLabel={`${from}: ${words}`}>
          <Bubble>{words}</Bubble>
        </View>
        {emoji && (
          // Small to look at, 44 to hit.
          <FeelButton
            haptic={isMineToo ? 'pick' : 'press'}
            hitSlop={10}
            accessibilityLabel={`${emoji} ${count}`}
            onPress={onReact}
            style={[
              styles.reaction,
              {
                backgroundColor: isMineToo ? colour.surfaceRaised : colour.surface,
                borderColor: isMineToo ? colour.ink : colour.line,
              },
            ]}
          >
            <NumberPop trigger={count} haptic={null}>
              <Txt kind="small">{`${emoji} ${count}`}</Txt>
            </NumberPop>
          </FeelButton>
        )}
      </View>
    </View>
  );
}

function Bubble({ children, isMine = false }: { children: string; isMine?: boolean }) {
  const colour = useColours();
  return (
    <View style={[styles.bubble, { backgroundColor: isMine ? colour.ink : colour.surfaceRaised }]}>
      <Txt kind="body" color={isMine ? colour.canvas : colour.ink}>
        {children}
      </Txt>
    </View>
  );
}

function MessageField({ onSend }: { onSend: (words: string) => void }) {
  const colour = useColours();
  const [draft, setDraft] = useState('');
  const [misses, setMisses] = useState(0);
  // Return can arrive before the last letter has reached `draft`, so it brings its own text.
  const send = (typed: string) => {
    const words = typed.trim();
    if (!words) {
      setMisses(misses + 1);
      return;
    }
    setDraft('');
    onSend(words);
  };
  return (
    <ErrorShake trigger={misses}>
      <Glass kind="bar" style={styles.field}>
        <TextInput
          value={draft}
          onChangeText={setDraft}
          onSubmitEditing={({ nativeEvent }) => send(nativeEvent.text)}
          submitBehavior="submit"
          returnKeyType="send"
          placeholder="Message Mara and Theo"
          placeholderTextColor={colour.inkSoft}
          maxFontSizeMultiplier={1.6}
          style={[styles.input, { color: colour.ink }]}
        />
        {/* An empty message shakes, and the shake has its own haptic. */}
        <FeelButton
          haptic={draft.trim() ? 'press' : null}
          accessibilityLabel="Send"
          onPress={() => send(draft)}
          style={[styles.send, { backgroundColor: colour.picked }]}
        >
          <Icon name="send" color={colour.ink} />
        </FeelButton>
      </Glass>
    </ErrorShake>
  );
}

const styles = StyleSheet.create({
  messages: { paddingHorizontal: 20, gap: 12 },
  received: { flexDirection: 'row', gap: 8, paddingRight: 40 },
  content: { flexShrink: 1, alignItems: 'flex-start', gap: 4 },
  sent: { alignItems: 'flex-end', paddingLeft: 40 },
  bubble: { paddingHorizontal: 16, paddingVertical: 12, borderRadius: radius.card, borderCurve: 'continuous' },
  // Overlaps the foot of the message by 8, after the gap of 4.
  reaction: { marginTop: -12, paddingHorizontal: 8, paddingVertical: 4, borderWidth: 1, borderRadius: radius.pill },
  photo: { width: 240, height: 124, borderRadius: radius.card },
  photoEdge: { borderWidth: 1, borderRadius: radius.card, borderCurve: 'continuous' },
  typing: { width: 72, height: 46, borderRadius: radius.card, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  ball: { width: 8, height: 8, borderRadius: 4 },
  field: { minHeight: 52, padding: 4, paddingLeft: 20, flexDirection: 'row', alignItems: 'center', gap: 12 },
  input: { ...text.body.style, lineHeight: undefined, flex: 1, minHeight: 44 },
  send: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});
