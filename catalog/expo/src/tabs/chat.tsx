import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Icon } from '../icons';
import { Avatar, Glass, Photo, TabPage, Txt } from '../parts';
import type { Person } from '../photos';
import { radius, useColours } from '../theme';

export function ChatTab() {
  const colour = useColours();
  return (
    <TabPage title="Chat" action="search" bar={<MessageField />}>
      <View style={styles.messages}>
        <Txt kind="small" color={colour.inkSoft} style={{ textAlign: 'center' }}>
          Today, 9:32
        </Txt>
        <Received from="Mara" label="The key is in the lockbox by the front door. ❤️ 2" reaction="❤️ 2">
          <Bubble>The key is in the lockbox by the front door.</Bubble>
        </Received>
        <Sent>Thanks, got it.</Sent>
        <Received from="Theo" label="We should arrive by 4 pm. 👍 1" reaction="👍 1">
          <Bubble>We should arrive by 4 pm.</Bubble>
        </Received>
        <Sent>Check-in opens at 3 pm.</Sent>
        <Received from="Mara" label="The wood stove is ready.">
          <View>
            <Photo name="wood-stove" style={styles.photo} />
            <View style={[StyleSheet.absoluteFill, styles.photoEdge, { borderColor: colour.line }]} />
          </View>
          <Bubble>The wood stove is ready.</Bubble>
        </Received>
        <Received from="Theo" label="is typing">
          <View style={[styles.typing, { backgroundColor: colour.surfaceRaised }]}>
            {[1, 0.75, 0.5].map((opacity) => (
              <View key={opacity} style={[styles.ball, { opacity, backgroundColor: colour.ink }]} />
            ))}
          </View>
        </Received>
      </View>
    </TabPage>
  );
}

type ReceivedProps = { from: Person; label: string; reaction?: string; children: ReactNode };

function Received({ from, label, reaction, children }: ReceivedProps) {
  const colour = useColours();
  return (
    <View accessible accessibilityLabel={`${from}, ${label}`} style={styles.received}>
      <Avatar name={from} size={32} />
      <View style={styles.content}>
        {children}
        {reaction && (
          <View style={[styles.reaction, { backgroundColor: colour.surface, borderColor: colour.line }]}>
            <Txt kind="small">{reaction}</Txt>
          </View>
        )}
      </View>
    </View>
  );
}

function Sent({ children }: { children: string }) {
  return (
    <View accessible accessibilityLabel={`You: ${children}`} style={styles.sent}>
      <Bubble isMine>{children}</Bubble>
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

function MessageField() {
  const colour = useColours();
  return (
    <View accessibilityElementsHidden>
      <Glass kind="bar" style={styles.field}>
        <Txt kind="body" color={colour.inkSoft} maxFontSizeMultiplier={1.6} style={{ flex: 1 }}>
          Message Mara and Theo
        </Txt>
        <View style={[styles.send, { backgroundColor: colour.picked }]}>
          <Icon name="send" color={colour.ink} />
        </View>
      </Glass>
    </View>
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
  send: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});
