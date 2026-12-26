---
name: feelkit
description: Motion and haptics for SwiftUI and React Native apps. Use when adding, reviewing or fixing how something in a phone app moves or feels, such as a button press, toggle, sheet, modal, toast, menu, card opening, tab change, swipe, reorder, pull to refresh, loading state, counter, progress or celebration, or when asked for "feel reveal", "feel review", "feel apply", "feel tokens" or "feel preset".
---

# Feelkit

25 ready recipes for how a phone app moves and feels. Each one has its springs, its haptic and its Reduce Motion version built in, and the same name and values in SwiftUI and React Native.

Do not write motion from scratch when a recipe covers it. Open the one recipe file you need, not all of them.

## Commands

The person may type these or say the same thing in their own words.

- **feel reveal**: look through the app and list the places where a recipe would help. One line each: the file, what happens now, the recipe. Start with the ones people touch most. Change nothing.
- **feel review**: check the motion that is already there against the rules below. Report the file and line, what is wrong and the fix. Change nothing.
- **feel apply <recipe or place>**: add a recipe. Read its file first. Say which files will change, then make the smallest change that does it.
- **feel tokens**: list the values from the installed package. Never copy them into the app.
- **feel preset <calm, snappy or playful>**: set the feel for the whole app.

After `feel reveal` or `feel review`, ask which ones to do. Install the package only once the person has said yes to the first change.

## Set up

First check whether it is there: look for `Feelkit` in the Xcode project or `Package.swift`, or `feelkit` in `package.json`.

**SwiftUI**, iOS 17 or later, Xcode 16 or later. Add the package `https://github.com/mbafu/feelkit`, then set the feel once near the top:

```swift
import Feelkit

RootView().feel(.snappy)
```

**React Native**, with Reanimated 4.7 or later, Gesture Handler and react-native-svg. First run `npm view feelkit version`. If it says 0.0.1, that is an empty placeholder: do not install it. Tell the person the React Native package is not on npm yet, and stop there.

```bash
npx expo install feelkit expo-haptics react-native-reanimated react-native-worklets react-native-gesture-handler react-native-svg
```

```tsx
import { FeelProvider } from 'feelkit';
import { expoHaptics } from 'feelkit/expo';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

export default function App() {
  return (
    <GestureHandlerRootView>
      <FeelProvider feel="snappy" haptics={expoHaptics}>
        <Root />
      </FeelProvider>
    </GestureHandlerRootView>
  );
}
```

The recipes say a few words to VoiceOver and TalkBack, such as "Done" and "Move up". In React Native, pass your own language as `words` on the `FeelProvider`. In SwiftUI, add the same English words to the app's own string catalog.

Without `haptics` every recipe is silent. An app without Expo passes its own five functions: `press`, `land`, `pick`, `success` and `error`.

## The three feels

| Feel | Pick it when |
|---|---|
| `calm` | People come to rest or concentrate. No bounce. |
| `snappy` | People come to get something done. The default. |
| `playful` | People come to have fun. Bouncy, but big things still land. |

Each feel answers the same four questions, so a recipe never names a spring itself:

- `move`: how things that travel move, such as a card or a sheet
- `pop`: how small things say "that worked"
- `settle`: how something let go comes to rest
- `leave`: how things go away. The same in every feel: faster than they came, with no bounce.

For motion of your own, read them from `@Environment(\.feel)` in SwiftUI or `useFeel()` in React Native.

## Recipes

### Touch

| Recipe | What it does |
|---|---|
| [button-press](recipes/button-press.md) | The button dips under the finger. The tap is felt when it counts. |
| [toggle](recipes/toggle.md) | The knob stretches towards where it is going, then slides. |
| [favourite](recipes/favourite.md) | The icon squeezes under the finger, then the filled one springs up. |
| [success-check](recipes/success-check.md) | A waiting arc closes into a ring, a tick draws, and the check fills with a pop. |
| [error-shake](recipes/error-shake.md) | The field that is wrong gets a push and swings home. |

### Layers

| Recipe | What it does |
|---|---|
| [sheet-drag-dismiss](recipes/sheet-drag-dismiss.md) | A sheet that follows the finger, rests at your stops and leaves at the speed you let go. |
| [modal](recipes/modal.md) | A small box that asks one thing. |
| [toast](recipes/toast.md) | One short line that drops in from the top and leaves by itself. |
| [popover](recipes/popover.md) | A small panel that grows out of the thing you tapped. |
| [menu-morph](recipes/menu-morph.md) | The button becomes the menu. |

### Getting around

| Recipe | What it does |
|---|---|
| [card-to-detail](recipes/card-to-detail.md) | The page is the card you tapped, opened up. Going back puts it down where it was. |
| [tab-switch](recipes/tab-switch.md) | The new page slides in a little from the side its tab is on. |
| [segmented-slide](recipes/segmented-slide.md) | One pill slides between the choices. |
| [carousel-snap](recipes/carousel-snap.md) | Cards settle one at a time and each new one ticks. |

### Lists

| Recipe | What it does |
|---|---|
| [row-enter-exit](recipes/row-enter-exit.md) | A new row makes room and fades in. A removed one goes while the rest close the gap. |
| [swipe-actions](recipes/swipe-actions.md) | Pull a row to show its buttons. Pull past the line, feel it, and let go to run the last one. |
| [reorder](recipes/reorder.md) | Hold a row and it lifts into your hand. The others step aside with a tick each. |
| [pull-to-refresh](recipes/pull-to-refresh.md) | A ring draws closed as you pull and ticks when it is far enough. |
| [skeleton-to-content](recipes/skeleton-to-content.md) | Grey shapes breathe while you wait, then the real thing rises through them. |

### Numbers and words

| Recipe | What it does |
|---|---|
| [counter-ticker](recipes/counter-ticker.md) | Each digit rolls to its new figure. Only the digits that changed move. |
| [number-pop](recipes/number-pop.md) | A small swell each time a number changes. |
| [text-swap](recipes/text-swap.md) | The old words lift away and the new ones rise into their place. |
| [progress-ring](recipes/progress-ring.md) | The ring fills to where the work is. When it closes, it swells once and lands. |

### Moments

| Recipe | What it does |
|---|---|
| [staggered-reveal](recipes/staggered-reveal.md) | New items arrive one after another, top first. |
| [celebration](recipes/celebration.md) | The screen dims, the prize pops in, sparks fly once and the words rise. |

## Which one

- News that can be missed is a `toast`. A question that needs an answer is a `modal`. A short task is a `sheet-drag-dismiss`.
- A few choices on a button is a `menu-morph`. A little more about one thing is a `popover`.
- A small save is a `text-swap` or a `toast`. A payment is a `success-check`. Finishing something hard is a `celebration`.
- A changing total is a `counter-ticker`. A count that went up by one is a `number-pop`.
- A list loading for the first time is `skeleton-to-content`. New things joining it are `staggered-reveal`. One row coming or going is `row-enter-exit`.

## Rules

1. **One haptic for one action.** If a button opens something, the button speaks and the thing it opened is silent.
2. **Feel it when it counts.** A haptic plays when the tap or the drag has taken effect, not on finger down.
3. **Out is faster than in.** Leaving never bounces.
4. **Anything can be interrupted.** A second tap or a new drag starts from where the thing is now, never from the start and never after a queue.
5. **Success waits for the truth.** Show it when the work has finished, never from the tap or a timer.
6. **Reduce Motion is not "off".** Things stop travelling and growing, and fade. The meaning and the haptic stay.
7. **VoiceOver gets there too.** Anything you can swipe, drag or hold also has a named action. The recipes bring theirs. Keep them.
8. **Never write a spring value in the app.** Use the feel. If a value is missing, say so.
9. **Test on a real phone.** A simulator has no haptics.

## What a finished change looks like

- It builds, and you ran it.
- You tried it four ways: normally, twice very fast, backwards part way, and with Reduce Motion on.
- No action plays two haptics.
- You told the person which of these you could not check. You cannot feel a haptic. Ask them to.
