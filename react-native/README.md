# Feelkit

Motion and haptics for React Native, with a twin for SwiftUI. 25 ready recipes, three feels, and every value written once.

**This is early.** The springs are tested to move the same on both platforms. How each recipe feels in the hand is still being tuned, so expect values to change.

## React Native

Needs React Native 0.86, Reanimated 4.7 and Worklets 0.13 or later. Tested on iPhone with React Native 0.88. It bundles for Android, but nobody has run it there yet.

```bash
npx expo install feelkit expo-haptics react-native-reanimated react-native-worklets react-native-gesture-handler react-native-svg
```

```tsx
import { FeelButton, FeelProvider } from 'feelkit';
import { expoHaptics } from 'feelkit/expo';
import { Text } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

export default function App() {
  return (
    <GestureHandlerRootView>
      <FeelProvider feel="snappy" haptics={expoHaptics}>
        <FeelButton onPress={save}>
          <Text>Save</Text>
        </FeelButton>
      </FeelProvider>
    </GestureHandlerRootView>
  );
}
```

`expo-haptics` is optional. Leave out `haptics` and every recipe is silent, or pass five functions of your own.

## With a coding agent

[`skills/feelkit`](https://github.com/mbafu/feelkit/blob/main/skills/feelkit/SKILL.md) teaches an agent which recipe to use and when not to use one. Ask it for `feel reveal` to see where your app would gain from it.

## Recipes

### Touch

| Recipe | What it does |
|---|---|
| [button-press](https://github.com/mbafu/feelkit/blob/main/skills/feelkit/recipes/button-press.md) | The button dips under the finger. The tap is felt when it counts. |
| [toggle](https://github.com/mbafu/feelkit/blob/main/skills/feelkit/recipes/toggle.md) | The knob stretches towards where it is going, then slides. |
| [favourite](https://github.com/mbafu/feelkit/blob/main/skills/feelkit/recipes/favourite.md) | The icon squeezes under the finger, then the filled one springs up. |
| [success-check](https://github.com/mbafu/feelkit/blob/main/skills/feelkit/recipes/success-check.md) | A waiting arc closes into a ring, a tick draws, and the check fills with a pop. |
| [error-shake](https://github.com/mbafu/feelkit/blob/main/skills/feelkit/recipes/error-shake.md) | The field that is wrong gets a push and swings home. |

### Layers

| Recipe | What it does |
|---|---|
| [sheet-drag-dismiss](https://github.com/mbafu/feelkit/blob/main/skills/feelkit/recipes/sheet-drag-dismiss.md) | A sheet that follows the finger, rests at your stops and leaves at the speed you let go. |
| [modal](https://github.com/mbafu/feelkit/blob/main/skills/feelkit/recipes/modal.md) | A small box that asks one thing. |
| [toast](https://github.com/mbafu/feelkit/blob/main/skills/feelkit/recipes/toast.md) | One short line that drops in from the top and leaves by itself. |
| [popover](https://github.com/mbafu/feelkit/blob/main/skills/feelkit/recipes/popover.md) | A small panel that grows out of the thing you tapped. |
| [menu-morph](https://github.com/mbafu/feelkit/blob/main/skills/feelkit/recipes/menu-morph.md) | The button becomes the menu. |

### Getting around

| Recipe | What it does |
|---|---|
| [card-to-detail](https://github.com/mbafu/feelkit/blob/main/skills/feelkit/recipes/card-to-detail.md) | The page is the card you tapped, opened up. Going back puts it down where it was. |
| [tab-switch](https://github.com/mbafu/feelkit/blob/main/skills/feelkit/recipes/tab-switch.md) | The new page slides in a little from the side its tab is on. |
| [segmented-slide](https://github.com/mbafu/feelkit/blob/main/skills/feelkit/recipes/segmented-slide.md) | One pill slides between the choices. |
| [carousel-snap](https://github.com/mbafu/feelkit/blob/main/skills/feelkit/recipes/carousel-snap.md) | Cards settle one at a time and each new one ticks. |

### Lists

| Recipe | What it does |
|---|---|
| [row-enter-exit](https://github.com/mbafu/feelkit/blob/main/skills/feelkit/recipes/row-enter-exit.md) | A new row makes room and fades in. A removed one goes while the rest close the gap. |
| [swipe-actions](https://github.com/mbafu/feelkit/blob/main/skills/feelkit/recipes/swipe-actions.md) | Pull a row to show its buttons. Pull past the line, feel it, and let go to run the last one. |
| [reorder](https://github.com/mbafu/feelkit/blob/main/skills/feelkit/recipes/reorder.md) | Hold a row and it lifts into your hand. The others step aside with a tick each. |
| [pull-to-refresh](https://github.com/mbafu/feelkit/blob/main/skills/feelkit/recipes/pull-to-refresh.md) | A ring draws closed as you pull and ticks when it is far enough. |
| [skeleton-to-content](https://github.com/mbafu/feelkit/blob/main/skills/feelkit/recipes/skeleton-to-content.md) | Grey shapes breathe while you wait, then the real thing rises through them. |

### Numbers and words

| Recipe | What it does |
|---|---|
| [counter-ticker](https://github.com/mbafu/feelkit/blob/main/skills/feelkit/recipes/counter-ticker.md) | Each digit rolls to its new figure. Only the digits that changed move. |
| [number-pop](https://github.com/mbafu/feelkit/blob/main/skills/feelkit/recipes/number-pop.md) | A small swell each time a number changes. |
| [text-swap](https://github.com/mbafu/feelkit/blob/main/skills/feelkit/recipes/text-swap.md) | The old words lift away and the new ones rise into their place. |
| [progress-ring](https://github.com/mbafu/feelkit/blob/main/skills/feelkit/recipes/progress-ring.md) | The ring fills to where the work is. When it closes, it swells once and lands. |

### Moments

| Recipe | What it does |
|---|---|
| [staggered-reveal](https://github.com/mbafu/feelkit/blob/main/skills/feelkit/recipes/staggered-reveal.md) | New items arrive one after another, top first. |
| [celebration](https://github.com/mbafu/feelkit/blob/main/skills/feelkit/recipes/celebration.md) | The screen dims, the prize pops in, sparks fly once and the words rise. |

## The three feels

`calm` settles, `snappy` is quick, and `playful` bounces. Set one for the whole app and every recipe follows. Large things never take the full playful bounce, because it throws them past their place.

## The springs

| Name | Response | Damping | Feels |
|---|---|---|---|
| `calm` | 0.70 s | 1.00 | Settles with no bounce |
| `snappy` | 0.32 s | 0.80 | Quick, with a slight overshoot |
| `playful` | 0.55 s | 0.38 | Bouncy |
| `lively` | 0.42 s | 0.62 | Playful, for large things |
| `return` | 0.24 s | 1.00 | Leaves fast, with no bounce |
| `shake` | 0.16 s | 0.20 | Swings, for something wrong |

For motion of your own, read the current feel:

```ts
const { move } = useFeel();
offset.value = springTo(0, move);
```

## Reduce Motion

Every recipe has its own Reduce Motion version. Things fade where they would have travelled or grown, and the haptic stays. Motion you write yourself needs its own check.

## Good to know

- The recipes say a few words to VoiceOver and TalkBack, such as "Done" and "Move up". Pass your own language as `words` on the `FeelProvider`.
- Jest skips packages in `node_modules`, and this one is published as modules. Add `feelkit` to the names in your `transformIgnorePatterns`.
- The pull to refresh ring is drawn on iPhone only. Android gets its own system refresh.
- A drag sheet moves as one piece, so do not put a scrolling list inside it.
- A simulator has no haptics. Test on a phone.

## Licence

[MIT](LICENSE)
