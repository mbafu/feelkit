# toast

One short line that drops in from the top and leaves by itself.

**Use it for:** news that can be missed, such as "Saved".

| When | What moves | Values | Haptic |
|---|---|---|---|
| Appears | Drops in from above | `move` | `land` |
| Rests | Stays 3 seconds | `duration.read` | None |
| Held | Stays as long as the finger does | None | None |
| Flicked up | Leaves upwards | `leave` | None |
| New words while up | The words change and the time starts again | `duration.read` | `land` |

## SwiftUI

```swift
Huts()
    .toast($message)

// Later
message = "Saved to Huts"
```

## React Native

```tsx
const { top } = useSafeAreaInsets();

// Last inside the screen's outermost view
<Toast message={message} onHide={() => setMessage(null)} top={top} />
```

## Reduce Motion

It fades in and out in place. VoiceOver reads the line out either way.

## Do not

- Put an error that needs an answer in it. Use `modal`.
- Expect the same words twice in a row to count as news. Set it to nil or null first.
- Put a button in it. It may be gone before someone reaches it.
