import { type TextProps, type TextStyle, useColorScheme } from 'react-native';

// Colours, type and glass from the Feelkit design system. The SwiftUI app has the same values in Theme.swift.
// Springs are not here. They come from the feelkit package.

const dark = {
  canvas: '#0B0C0C',
  surface: '#161818',
  surfaceRaised: '#232626',
  line: '#373B3B',
  ink: '#F5F7F6',
  inkSoft: '#A3A9A8',
  picked: 'rgba(255,255,255,0.16)',
  photoInk: '#FFFFFF',
  photoScrim: 'rgba(11,12,12,0.72)',
  glassTint: 'rgba(20,86,10,0.72)',
  glassTintSolid: '#14560A',
  glassTintLight: 'rgba(125,255,56,0.48)',
  glassTintEdge: 'rgba(216,255,194,0.85)',
  glassTintCast: 'rgba(125,255,56,0.20)',
  glassClear: 'rgba(255,255,255,0.09)',
  glassClearEdge: 'rgba(255,255,255,0.34)',
  glassSheet: 'rgba(22,24,24,0.80)',
};

export type Colours = typeof dark;

const light: Colours = {
  canvas: '#F1F3F2',
  surface: '#FFFFFF',
  surfaceRaised: '#E4E8E6',
  line: '#D0D5D3',
  ink: '#101212',
  inkSoft: '#565C5B',
  picked: 'rgba(16,18,18,0.09)',
  photoInk: '#FFFFFF',
  photoScrim: 'rgba(11,12,12,0.72)',
  glassTint: 'rgba(18,84,2,0.88)',
  glassTintSolid: '#125402',
  glassTintLight: 'rgba(104,232,36,0.36)',
  glassTintEdge: 'rgba(196,255,163,0.95)',
  glassTintCast: 'rgba(63,168,15,0.34)',
  glassClear: 'rgba(255,255,255,0.58)',
  glassClearEdge: 'rgba(16,18,18,0.16)',
  glassSheet: 'rgba(255,255,255,0.86)',
};

export const useColours = (): Colours => (useColorScheme() === 'light' ? light : dark);

export const radius = { control: 14, card: 28, sheet: 40, pill: 999 };

const type = (
  fontFamily: string,
  fontSize: number,
  lineHeight: number,
  letterSpacing: number,
  ramp: TextProps['dynamicTypeRamp'],
  extra: TextStyle = {}
) => ({
  // Line height and letter spacing are shares of the size, as they are in the design system.
  style: { fontFamily, fontSize, lineHeight: fontSize * lineHeight, letterSpacing: fontSize * letterSpacing, ...extra },
  ramp,
});

const DISPLAY = 'SpecialGothicExpandedOne-Regular';

// The display font is 1.30 tall. React Native trims a tighter line from the top only, so the letters sit high.
// Moving them down by half of what was trimmed centres them.
const centred = (size: number, lineHeight: number): TextStyle => ({
  transform: [{ translateY: (size * (1.3 - lineHeight)) / 2 }],
});

export const text = {
  // The design's line height is 1.00, which cuts the tops off round letters here. This keeps the full line
  // and takes the extra back as margin, so it still fills 44.
  number: type(DISPLAY, 44, 1.3, -0.02, 'largeTitle', { marginVertical: -44 * 0.15 }),
  title: type(DISPLAY, 30, 1.08, -0.015, 'title1', centred(30, 1.08)),
  name: type(DISPLAY, 20, 1.15, -0.01, 'title3', centred(20, 1.15)),
  heading: type('InstrumentSans-SemiBold', 20, 1.25, -0.005, 'title3'),
  body: type('InstrumentSans-Regular', 17, 1.4, 0, 'body'),
  bodyStrong: type('InstrumentSans-SemiBold', 17, 1.3, 0, 'headline'),
  small: type('InstrumentSans-Medium', 14, 1.35, 0, 'subheadline'),
  label: type('MartianMono-Medium', 12, 1.3, 0.04, 'caption1'),
  tab: type('InstrumentSans-SemiBold', 11, 1.2, 0, 'caption2'),
  code: type('MartianMono-Regular', 12, 1.65, -0.03, 'caption1'),
};
