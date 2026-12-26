# toggle

The knob stretches towards where it is going, then slides.

**Use it for:** a setting that takes effect at once.

| When | What moves | Values | Haptic |
|---|---|---|---|
| Finger down | Knob grows 6 pt wider | `move` | None |
| Tap counts | Knob slides, colour fades | `move`, `duration.fade` | `pick` |
| Changed by code | Knob slides | `move` | None |

## SwiftUI

```swift
Toggle("Quiet hours", isOn: $isQuiet)
    .toggleStyle(.feel)
```

## React Native

```tsx
<FeelToggle accessibilityLabel="Quiet hours" value={isQuiet} onValueChange={setIsQuiet} />
```

## Reduce Motion

The knob changes sides at once and the colour fades. The haptic stays.

## Do not

- Leave a white knob on a tint that is close to white. Set it: `.feel(knob:)` in SwiftUI, `colours={{ knob }}` on the `FeelProvider` in React Native.
- Put it on the bouncy `pop` spring. The knob would leave its track.
- Use it where a Save button is still needed.
