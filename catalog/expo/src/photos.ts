import type { ImageSourcePropType } from 'react-native';

// Metro needs each file named in full. The files are shared with the SwiftUI app.
export const photos = {
  'black-sand': require('../../shared/photos/black-sand.jpg'),
  'bunk-room': require('../../shared/photos/bunk-room.jpg'),
  campfire: require('../../shared/photos/campfire.jpg'),
  coffee: require('../../shared/photos/coffee.jpg'),
  'dog-at-dawn': require('../../shared/photos/dog-at-dawn.jpg'),
  'fern-house': require('../../shared/photos/fern-house.jpg'),
  'forest-walk': require('../../shared/photos/forest-walk.jpg'),
  'night-road': require('../../shared/photos/night-road.jpg'),
  'paddock-hut': require('../../shared/photos/paddock-hut.jpg'),
  'tide-house': require('../../shared/photos/tide-house.jpg'),
  'wood-stove': require('../../shared/photos/wood-stove.jpg'),
} satisfies Record<string, ImageSourcePropType>;

export const avatars = {
  Ines: require('../../shared/photos/avatar-ines.jpg'),
  Juno: require('../../shared/photos/avatar-juno.jpg'),
  Kofi: require('../../shared/photos/avatar-kofi.jpg'),
  Mara: require('../../shared/photos/avatar-mara.jpg'),
  Theo: require('../../shared/photos/avatar-theo.jpg'),
  Wren: require('../../shared/photos/avatar-wren.jpg'),
} satisfies Record<string, ImageSourcePropType>;

export type PhotoName = keyof typeof photos;
export type Person = keyof typeof avatars;
