import { Favourite, FeelButton, NumberPop, ProgressRing, StaggeredReveal } from 'feelkit';
import { useEffect, useRef, useState } from 'react';
import { type HostInstance, ScrollView, StyleSheet, View } from 'react-native';
import { type Comment, Opens, useDemo } from '../demo';
import { Icon } from '../icons';
import { AddMenu, Avatar, Photo, TabPage, Txt } from '../parts';
import { avatars, type Person, type PhotoName } from '../photos';
import { radius, useColours } from '../theme';

const stories: { name: Person; detail: string; isNew: boolean }[] = [
  { name: 'Kofi', detail: 'North beach at sunrise', isNew: true },
  { name: 'Ines', detail: 'First swim of the year', isNew: true },
  { name: 'Mara', detail: 'Tide House, day one', isNew: true },
  { name: 'Juno', detail: 'The long way round', isNew: false },
  { name: 'Wren', detail: 'Nothing but wheat', isNew: false },
];

export function FeedTab() {
  const { say } = useDemo();
  const [hasNew, setHasNew] = useState(false);
  const load = async () => {
    await new Promise((done) => setTimeout(done, 1200));
    return hasNew ? null : () => setHasNew(true);
  };
  return (
    <TabPage
      title="Feed"
      load={load}
      action={<AddMenu choices={['Photo', 'Place', 'Note']} onAdd={(choice) => say(`${choice} added to your story`)} />}
    >
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.stories}>
        {stories.map((story) => (
          <StoryRing key={story.name} {...story} />
        ))}
      </ScrollView>
      <View style={styles.posts}>
        {hasNew && (
          <StaggeredReveal index={0}>
            <Post
              name="Juno"
              detail="Forest walk, just now"
              photo="forest-walk"
              likes={4}
              comments={[{ name: 'Wren', words: 'Take me next time.' }]}
            />
          </StaggeredReveal>
        )}
        <Post
          name="Theo"
          detail="Tide House, 2 hours ago"
          photo="dog-at-dawn"
          likes={24}
          comments={[
            { name: 'Mara', words: 'He has found his rock.' },
            { name: 'Kofi', words: 'What a morning.' },
            { name: 'Ines', words: 'Bring him to ours.' },
          ]}
        />
        <Post
          name="Kofi"
          detail="North beach, yesterday"
          photo="campfire"
          likes={18}
          comments={[
            { name: 'Juno', words: 'I can smell the smoke.' },
            { name: 'Theo', words: 'Save me a seat.' },
          ]}
        />
      </View>
    </TabPage>
  );
}

/** Tap it and the ring draws round while the story loads. It opens when the ring closes. */
function StoryRing({ name, detail, isNew }: { name: Person; detail: string; isNew: boolean }) {
  const colour = useColours();
  const { open, openedId } = useDemo();
  const face = useRef<HostInstance>(null);
  const [isSeen, setIsSeen] = useState(!isNew);
  const [part, setPart] = useState(isNew ? 1 : 0);
  const [isLoading, setIsLoading] = useState(false);
  const id = `story ${name}`;
  useEffect(() => {
    if (!isLoading) return;
    setPart(0);
    const steps = [0.35, 0.7, 1].map((next, index) => setTimeout(() => setPart(next), 200 * (index + 1)));
    const end = setTimeout(() => {
      face.current?.measureInWindow((x, y, width, height) =>
        open({
          id,
          place: { source: avatars[name], name, detail, value: '' },
          slot: { x, y, width, height },
          radius: 32,
          hasWords: false,
        })
      );
      setIsSeen(true);
      setPart(0);
      setIsLoading(false);
    }, 950);
    return () => [...steps, end].forEach(clearTimeout);
  }, [isLoading]);
  return (
    <FeelButton
      accessibilityLabel={`${name}, ${isSeen ? 'story seen' : 'new story'}`}
      onPress={() => setIsLoading(true)}
      style={styles.story}
    >
      <View style={styles.ring}>
        <View ref={face} collapsable={false} style={{ opacity: openedId === id ? 0 : 1 }}>
          <Avatar name={name} size={64} />
        </View>
        <View style={StyleSheet.absoluteFill}>
          <ProgressRing progress={part} size={76} lineWidth={2.5} color={colour.ink} />
        </View>
      </View>
      <Txt kind="small" color={isSeen ? colour.inkSoft : colour.ink}>
        {name}
      </Txt>
    </FeelButton>
  );
}

type PostProps = { name: Person; detail: string; photo: PhotoName; likes: number; comments: Comment[] };

function Post({ name, detail, photo, likes, comments }: PostProps) {
  const colour = useColours();
  const { read, say } = useDemo();
  const [isLiked, setIsLiked] = useState(false);
  const count = likes + (isLiked ? 1 : 0);
  return (
    <View style={{ gap: 12 }}>
      <View accessible accessibilityLabel={`${name}, ${detail}`} style={styles.author}>
        <Avatar name={name} />
        <View style={{ flex: 1 }}>
          <Txt kind="bodyStrong">{name}</Txt>
          <Txt kind="small" color={colour.inkSoft}>
            {detail}
          </Txt>
        </View>
      </View>
      <Opens id={`post ${photo}`} place={{ photo, name, detail, value: '' }}>
        <Photo name={photo} style={styles.photo} />
      </Opens>
      <View style={styles.actions}>
        <View style={styles.likes}>
          <Favourite name={`${name}'s photo`} isOn={isLiked} onChange={setIsLiked} size={24} />
          {/* The heart has already spoken. */}
          <NumberPop trigger={count} haptic={null}>
            <Txt kind="bodyStrong" accessibilityLabel={`${count} likes`}>
              {count}
            </Txt>
          </NumberPop>
        </View>
        <FeelButton accessibilityLabel={`${comments.length} comments`} onPress={() => read(comments)} style={styles.action}>
          <Icon name="chat" size={24} color={colour.ink} />
          <Txt kind="bodyStrong">{comments.length}</Txt>
        </FeelButton>
        <FeelButton accessibilityLabel="Share" onPress={() => say('Link copied')} style={[styles.action, styles.share]}>
          <Icon name="share" size={24} color={colour.ink} />
        </FeelButton>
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
  actions: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 12 },
  // Lines the heart up with the photo's edge. Its 44 pt target reaches further.
  likes: { flexDirection: 'row', alignItems: 'center', marginLeft: -10 },
  action: { minWidth: 44, minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8 },
  share: { marginLeft: 'auto', justifyContent: 'flex-end' },
});
