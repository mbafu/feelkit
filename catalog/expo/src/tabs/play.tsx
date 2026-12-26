import { FeelButton, ProgressRing, TextSwap } from 'feelkit';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Icon } from '../icons';
import { Glass, Heading, Photo, type Place, PlaceRow, SearchButton, TabPage, Txt } from '../parts';
import { radius, text, useColours } from '../theme';

const covers: Place[] = [
  { photo: 'black-sand', name: 'Coast', detail: '14 songs, 52 min', value: '' },
  { photo: 'night-road', name: 'Night Drive', detail: '22 songs, 1 h 31 min', value: '' },
  { photo: 'forest-walk', name: 'Forest', detail: '18 songs, 1 h 4 min', value: '' },
];

const tracks: Place[] = [
  { photo: 'tide-house', name: 'Headland', detail: 'North Quartet', value: '3:12' },
  { photo: 'fern-house', name: 'Forest Road', detail: 'Field Trio', value: '4:40' },
  { photo: 'paddock-hut', name: 'Open Country', detail: 'West Ensemble', value: '2:57' },
  { photo: 'coffee', name: 'Evening', detail: 'West Ensemble', value: '3:45' },
];

export function PlayTab() {
  const colour = useColours();
  const [song, setSong] = useState<Place>({ photo: 'black-sand', name: 'Coastline', detail: 'North Quartet', value: '' });
  const [isPlaying, setIsPlaying] = useState(false);
  const [part, setPart] = useState(0.38);
  const play = (place: Place) => {
    setSong(place);
    setPart(0);
    setIsPlaying(true);
  };
  const next = () => {
    const track = tracks[(tracks.findIndex(({ name }) => name === song.name) + 1) % tracks.length];
    if (track) play(track);
  };
  // A quick song, so you see the ring close.
  useEffect(() => {
    if (!isPlaying) return;
    const timer = setTimeout(() => (part >= 1 ? next() : setPart(Math.min(part + 0.08, 1))), 1000);
    return () => clearTimeout(timer);
  }, [isPlaying, part, song]);
  return (
    <TabPage
      title="Play"
      action={
        <SearchButton
          place="Play"
          names={tracks.map(({ name }) => name)}
          found={(name) => {
            const track = tracks.find((item) => item.name === name);
            if (track) play(track);
          }}
        />
      }
      bar={<MiniPlayer song={song} part={part} isPlaying={isPlaying} onToggle={() => setIsPlaying(!isPlaying)} onNext={next} />}
    >
      <Heading isFirst>For the drive</Heading>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.covers}>
        {covers.map((cover) => (
          <FeelButton
            key={cover.name}
            accessibilityLabel={`${cover.name}, ${cover.detail}`}
            onPress={() => play(cover)}
            style={{ width: 210 }}
          >
            <Photo name={cover.photo} style={styles.cover} />
            <Txt kind="bodyStrong">{cover.name}</Txt>
            <Txt kind="small" color={colour.inkSoft}>
              {cover.detail}
            </Txt>
          </FeelButton>
        ))}
      </ScrollView>
      <Heading>Recently played</Heading>
      <View style={styles.rows}>
        {tracks.map((track) => (
          <PlaceRow key={track.name} place={track} onPress={() => play(track)} />
        ))}
      </View>
    </TabPage>
  );
}

type MiniPlayerProps = { song: Place; part: number; isPlaying: boolean; onToggle: () => void; onNext: () => void };

function MiniPlayer({ song, part, isPlaying, onToggle, onNext }: MiniPlayerProps) {
  const colour = useColours();
  return (
    <Glass kind="bar" style={styles.player}>
      <View style={styles.disc}>
        <Photo name={song.photo} style={styles.discPhoto} />
        <View style={StyleSheet.absoluteFill}>
          <ProgressRing progress={part} size={48} lineWidth={3} color={colour.ink} />
        </View>
      </View>
      <View accessible accessibilityLabel={`Now playing: ${song.name}, ${song.detail}`} style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row' }}>
          <TextSwap style={[text.bodyStrong.style, { color: colour.ink }]}>{song.name}</TextSwap>
        </View>
        {/* A bar over content cannot grow forever, so its words stop at a limit. */}
        <Txt kind="small" color={colour.inkSoft} maxFontSizeMultiplier={1.6}>
          {song.detail}
        </Txt>
      </View>
      <FeelButton accessibilityLabel={isPlaying ? 'Pause' : 'Play song'} onPress={onToggle} style={styles.control}>
        <Icon name={isPlaying ? 'pause' : 'play'} size={24} color={colour.ink} />
      </FeelButton>
      <FeelButton accessibilityLabel="Next song" onPress={onNext} style={styles.control}>
        <Icon name="next" size={24} color={colour.ink} />
      </FeelButton>
    </Glass>
  );
}

const styles = StyleSheet.create({
  covers: { paddingHorizontal: 20, gap: 12 },
  cover: { width: 210, height: 210, borderRadius: radius.card, marginBottom: 12 },
  rows: { paddingHorizontal: 20, gap: 12 },
  player: { minHeight: 64, padding: 8, paddingRight: 12, flexDirection: 'row', alignItems: 'center', gap: 8 },
  disc: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  discPhoto: { width: 38, height: 38, borderRadius: 19 },
  control: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
