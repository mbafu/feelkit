# pull-to-refresh

A ring draws closed as you pull and ticks when it is far enough.

**Use it for:** a feed that gets new things.

| When | What moves | Values | Haptic |
|---|---|---|---|
| Pulled | The ring draws with the finger | `distance.pull` | None |
| Far enough | The ring closes | `distance.pull` | `land` |
| Let go | The page rests 72 pt down, the ring turns | `pop`, `duration.turn` | None |
| Loaded | The page goes home, and only then does the new thing arrive | `leave` | None |

## SwiftUI

```swift
PullToRefresh {
    guard let new = try? await fetchHuts(), !new.isEmpty else { return nil }
    return { huts = new + huts }
} content: {
    HutList()
}
```

## React Native

```tsx
<PullToRefresh
  load={async () => {
    const next = await fetchHuts();
    return next.length === 0 ? null : () => setHuts((now) => [...next, ...now]);
  }}
>
  <HutList />
</PullToRefresh>
```

If the page runs under the status bar, pass the safe area's `top` so the ring sits below it.

## Reduce Motion

The ring pulses in opacity and does not turn. The page fades out, goes home and fades back in with the new things.

## Where it works

SwiftUI needs iOS 18. On iOS 17 you get Apple's own `refreshable`. In React Native this look is on iPhone only. Android gets its own system refresh.

## Do not

- Put it under a see-through header. It measures the pull from the top of its own frame.
- Fetch inside the function you hand back. Fetch first, hand back only the change.
- Say nothing when it fails. Show your own message.
