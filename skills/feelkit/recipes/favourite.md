# favourite

The icon squeezes under the finger, then the filled one springs up.

**Use it for:** saving, liking and following.

| When | What moves | Values | Haptic |
|---|---|---|---|
| Finger down | Icon shrinks to 80% | `scale.squeeze`, `move` | None |
| Turned on | Filled icon grows from its centre | `pop` | `press` |
| Turned off | Filled icon shrinks away, no bounce | `leave` | `pick` |
| Tapped again part way | The same springs turn round | Same | As above |

## SwiftUI

```swift
Favourite("Tide House", isOn: $isSaved)

// Any symbol that has a filled version
Favourite("Tide House", isOn: $isSaved, symbol: "bookmark")
```

## React Native

```tsx
<Favourite name="Tide House" isOn={isSaved} onChange={setIsSaved} />
```

## Reduce Motion

The filled icon fades in and out in place. The haptics stay.

## Do not

- Celebrate turning it off.
- Wait for the server before it moves. Turn it back if the save fails.
