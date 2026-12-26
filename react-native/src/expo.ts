import * as Expo from 'expo-haptics';
import type { Haptics } from './feel';

// A phone with no haptics, or one in Low Power Mode, turns these down. That is not an error.
const quietly = (played: Promise<void>) => void played.catch(() => {});

/** `<FeelProvider haptics={expoHaptics}>` */
export const expoHaptics: Haptics = {
  press: () => quietly(Expo.impactAsync(Expo.ImpactFeedbackStyle.Light)),
  land: () => quietly(Expo.impactAsync(Expo.ImpactFeedbackStyle.Soft)),
  pick: () => quietly(Expo.selectionAsync()),
  success: () => quietly(Expo.notificationAsync(Expo.NotificationFeedbackType.Success)),
  error: () => quietly(Expo.notificationAsync(Expo.NotificationFeedbackType.Error)),
};
