# button-press

The button dips under the finger. The tap is felt when it counts.

**Use it for:** any button that does something. Leave plain text links alone.

| When | What moves | Values | Haptic |
|---|---|---|---|
| Finger down | Shrinks to 97% | `scale.press`, `move` | None |
| Finger up on it | Springs back | `move` | `press` |
| Finger slides off | Springs back | `move` | None |

## SwiftUI

```swift
Button("Show 3 nights") { search() }
    .buttonStyle(.feel)

// A button that should be silent
Button("Close") { close() }
    .buttonStyle(.feel(haptic: nil))
```

## React Native

```tsx
<FeelButton onPress={search}>
  <Text>Show 3 nights</Text>
</FeelButton>

// A button that should be silent
<FeelButton haptic={null} onPress={close}>
  <Text>Close</Text>
</FeelButton>
```

## Reduce Motion

It fades to 70% while held and does not shrink. The haptic stays.

## Do not

- Play the haptic on finger down. Scrolling past a button would buzz.
- Add a second haptic in the action. Whatever the button opens stays silent.
