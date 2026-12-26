import { createContext, type ReactNode, useContext, useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo, useColorScheme } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import type { SpringValues } from './motion';
import { springs } from './tokens';

export type FeelName = 'calm' | 'snappy' | 'playful';

export type Feel = {
  name: FeelName;
  /** For things that travel, such as a card, a sheet or a row. */
  move: SpringValues;
  /** For small things that say "that worked", such as a heart or a tick. */
  pop: SpringValues;
  /** For something let go that should settle back quietly. */
  settle: SpringValues;
  /** For anything leaving or going home. Out is faster than in, with no bounce. */
  leave: SpringValues;
};

export const feels: Record<FeelName, Feel> = {
  calm: { name: 'calm', move: springs.calm, pop: springs.calm, settle: springs.calm, leave: springs.return },
  snappy: { name: 'snappy', move: springs.snappy, pop: springs.playful, settle: springs.calm, leave: springs.return },
  // The full playful bounce throws anything large past its place, so large things get a smaller one.
  playful: { name: 'playful', move: springs.lively, pop: springs.playful, settle: springs.lively, leave: springs.return },
};

/** The five things a hand can be told. `feelkit/expo` has a ready set for expo-haptics. */
export type Haptics = {
  /** A small push. Something was pressed and it counted. */
  press: () => void;
  /** A soft arrival. Something reached its place. */
  land: () => void;
  /** A light tick. A choice changed. */
  pick: () => void;
  /** It worked, and it mattered. Keep it for big moments. */
  success: () => void;
  /** It did not work. */
  error: () => void;
};

export type HapticName = keyof Haptics;

/** The few colours the recipes draw with. Each follows light and dark mode until you set it. */
export type FeelColours = {
  ink: string;
  paper: string;
  faint: string;
  tint: string;
  /** A toggle's knob while it is on. It has to show up on the tint. */
  knob: string;
};

/** What the recipes say to VoiceOver and TalkBack by themselves. Pass your own for another language. */
export type FeelWords = {
  close: string;
  done: string;
  loading: string;
  moveDown: string;
  moveUp: string;
  progress: string;
  refresh: string;
  waiting: string;
  favourite: (name: string) => string;
};

const english: FeelWords = {
  close: 'Close',
  done: 'Done',
  loading: 'Loading',
  moveDown: 'Move down',
  moveUp: 'Move up',
  progress: 'Progress',
  refresh: 'Refresh',
  waiting: 'Waiting',
  favourite: (name) => `Favourite, ${name}`,
};

const nothing = () => {};
const silent: Haptics = { press: nothing, land: nothing, pick: nothing, success: nothing, error: nothing };

type Setting = { feel: Feel; haptics: Haptics; reduceMotion: boolean | null; colours?: Partial<FeelColours>; words?: Partial<FeelWords> };

const FeelContext = createContext<Setting>({ feel: feels.snappy, haptics: silent, reduceMotion: null });

type FeelProviderProps = {
  feel?: FeelName;
  /** Leave it out and every recipe is silent. */
  haptics?: Haptics;
  colours?: Partial<FeelColours>;
  words?: Partial<FeelWords>;
  children: ReactNode;
};

/** Put this once near the top of the app. */
export function FeelProvider({ feel = 'snappy', haptics = silent, colours, words, children }: FeelProviderProps) {
  const atLaunch = useReducedMotion();
  const [reduceMotion, setReduceMotion] = useState(atLaunch);
  // Reanimated only reads the setting when the app starts. People change it while the app is open.
  useEffect(() => {
    let isCurrent = true;
    AccessibilityInfo.isReduceMotionEnabled().then((isOn) => isCurrent && setReduceMotion(isOn));
    const listener = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => {
      isCurrent = false;
      listener.remove();
    };
  }, []);
  const setting = useMemo(
    () => ({ feel: feels[feel], haptics, reduceMotion, colours, words }),
    [feel, haptics, reduceMotion, colours, words]
  );
  return <FeelContext value={setting}>{children}</FeelContext>;
}

/** The current springs, haptics and Reduce Motion setting, for motion of your own. */
export function useFeel(): Feel & { haptics: Haptics; reduceMotion: boolean } {
  const { feel, haptics, reduceMotion } = useContext(FeelContext);
  const atLaunch = useReducedMotion();
  return useMemo(
    () => ({ ...feel, haptics, reduceMotion: reduceMotion ?? atLaunch }),
    [feel, haptics, reduceMotion, atLaunch]
  );
}

export function useFeelWords(): FeelWords {
  return { ...english, ...useContext(FeelContext).words };
}

export function useFeelColours(): FeelColours {
  const { colours } = useContext(FeelContext);
  const isLight = useColorScheme() === 'light';
  return {
    ink: isLight ? '#101212' : '#F5F7F6',
    paper: isLight ? '#FFFFFF' : '#161818',
    faint: isLight ? 'rgba(16,18,18,0.14)' : 'rgba(255,255,255,0.2)',
    tint: isLight ? '#101212' : '#F5F7F6',
    // White suits any tint of your own. The one here is close to white in dark mode.
    knob: isLight || colours?.tint ? '#FFFFFF' : '#161818',
    ...colours,
  };
}
