import { ScrollView, StyleSheet, View } from 'react-native';
import { Icon } from '../icons';
import { Glass, Heading, Photo, type Place, PlaceRows, Ring, TabPage, Txt } from '../parts';
import type { PhotoName } from '../photos';
import { radius, useColours } from '../theme';

const covers: { photo: PhotoName; name: string; detail: string }[] = [
  { photo: 'black-sand', name: 'Coast', detail: '14 songs, 52 min' },
  { photo: 'night-road', name: 'Night Drive', detail: '22 songs, 1 h 31 min' },
  { photo: 'forest-walk', name: 'Forest', detail: '18 songs, 1 h 4 min' },
];

const tracks: Place[] = [
  { photo: 'tide-house', name: 'Headland', detail: 'North Quartet', value: '3:12' },
  { photo: 'fern-house', name: 'Forest Road', detail: 'Field Trio', value: '4:40' },
  { photo: 'paddock-hut', name: 'Open Country', detail: 'West Ensemble', value: '2:57' },
  { photo: 'coffee', name: 'Evening', detail: 'West Ensemble', value: '3:45' },
];

export function PlayTab() {
  const colour = useColours();
  return (
    <TabPage title="Play" action="search" bar={<MiniPlayer />}>
      <Heading isFirst>For the drive</Heading>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.covers}>
        {covers.map(({ photo, name, detail }) => (
          <View key={name} accessible accessibilityLabel={`${name}, ${detail}`} style={{ width: 210 }}>
            <Photo name={photo} style={styles.cover} />
            <Txt kind="bodyStrong">{name}</Txt>
            <Txt kind="small" color={colour.inkSoft}>
              {detail}
            </Txt>
          </View>
        ))}
      </ScrollView>
      <Heading>Recently played</Heading>
      <PlaceRows places={tracks} />
    </TabPage>
  );
}

function MiniPlayer() {
  const colour = useColours();
  return (
    <Glass kind="bar" style={styles.player}>
      <View style={styles.disc}>
        <Photo name="black-sand" style={styles.discPhoto} />
        <Ring size={48} width={3} part={0.38} />
      </View>
      {/* A bar over content cannot grow forever, so its words stop at a limit. */}
      <View accessible accessibilityLabel="Now playing: Coastline, North Quartet" style={{ flex: 1 }}>
        <Txt kind="bodyStrong" maxFontSizeMultiplier={1.6}>
          Coastline
        </Txt>
        <Txt kind="small" color={colour.inkSoft} maxFontSizeMultiplier={1.6}>
          North Quartet
        </Txt>
      </View>
      <View style={styles.control}>
        <Icon name="pause" size={24} color={colour.ink} />
      </View>
      <View style={styles.control}>
        <Icon name="next" size={24} color={colour.ink} />
      </View>
    </Glass>
  );
}

const styles = StyleSheet.create({
  covers: { paddingHorizontal: 20, gap: 12 },
  cover: { width: 210, height: 210, borderRadius: radius.card, marginBottom: 12 },
  player: { minHeight: 64, padding: 8, paddingRight: 12, flexDirection: 'row', alignItems: 'center', gap: 8 },
  disc: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  discPhoto: { width: 38, height: 38, borderRadius: 19 },
  control: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
