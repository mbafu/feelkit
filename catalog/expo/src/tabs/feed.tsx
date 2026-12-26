import { ScrollView, StyleSheet, View } from 'react-native';
import { Icon } from '../icons';
import { Avatar, Photo, Ring, TabPage, Txt } from '../parts';
import type { Person, PhotoName } from '../photos';
import { radius, useColours } from '../theme';

// How much of each ring is drawn: 1 is new, 0.35 is loading, 0 is seen.
const stories: { name: Person; ring: number }[] = [
  { name: 'Kofi', ring: 1 },
  { name: 'Ines', ring: 0.35 },
  { name: 'Mara', ring: 1 },
  { name: 'Juno', ring: 0 },
  { name: 'Wren', ring: 0 },
];

export function FeedTab() {
  const colour = useColours();
  return (
    <TabPage title="Feed" action="add">
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.stories}>
        {stories.map(({ name, ring }) => (
          <View key={name} accessible accessibilityLabel={`${name}, ${ring === 0 ? 'story seen' : 'new story'}`} style={styles.story}>
            <View style={styles.ring}>
              <Avatar name={name} size={64} />
              <Ring size={76} width={2.5} part={ring} />
            </View>
            <Txt kind="small" color={ring === 0 ? colour.inkSoft : colour.ink}>
              {name}
            </Txt>
          </View>
        ))}
      </ScrollView>
      <View style={styles.posts}>
        <Post name="Theo" detail="Tide House, 2 hours ago" photo="dog-at-dawn" likes={24} comments={3} />
        <Post name="Kofi" detail="North beach, yesterday" photo="campfire" likes={18} comments={2} />
      </View>
    </TabPage>
  );
}

type PostProps = { name: Person; detail: string; photo: PhotoName; likes: number; comments: number };

function Post({ name, detail, photo, likes, comments }: PostProps) {
  const colour = useColours();
  return (
    <View accessible accessibilityLabel={`${name}, ${detail}, ${likes} likes, ${comments} comments`} style={{ gap: 12 }}>
      <View style={styles.author}>
        <Avatar name={name} />
        <View style={{ flex: 1 }}>
          <Txt kind="bodyStrong">{name}</Txt>
          <Txt kind="small" color={colour.inkSoft}>
            {detail}
          </Txt>
        </View>
      </View>
      <Photo name={photo} style={styles.photo} />
      <View style={styles.actions}>
        <View style={styles.count}>
          <Icon name="heart" size={24} color={colour.ink} />
          <Txt kind="bodyStrong">{likes}</Txt>
        </View>
        <View style={styles.count}>
          <Icon name="chat" size={24} color={colour.ink} />
          <Txt kind="bodyStrong">{comments}</Txt>
        </View>
        <View style={{ marginLeft: 'auto' }}>
          <Icon name="share" size={24} color={colour.ink} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stories: { paddingTop: 4, paddingHorizontal: 20, paddingBottom: 20, gap: 12 },
  story: { alignItems: 'center', gap: 4 },
  ring: { width: 76, height: 76, alignItems: 'center', justifyContent: 'center' },
  posts: { paddingHorizontal: 20, gap: 24 },
  author: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  photo: { height: 360, borderRadius: radius.card },
  actions: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 20 },
  count: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
