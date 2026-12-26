# modal

A small box that asks one thing.

**Use it for:** a question that must be answered before going on.

| When | What moves | Values | Haptic |
|---|---|---|---|
| Opens | Grows from 92%, screen dims | `scale.enter`, `move` | None. The button spoke. |
| Closes | Shrinks a little and fades, faster | `leave` | None |

## SwiftUI

```swift
Trip()
    .feelModal(isPresented: $isAsking, closesOutside: false) {
        CancelQuestion()
    }
```

## React Native

```tsx
// Last inside the screen's outermost view
<FeelModal isOpen={isAsking} onClose={() => setIsAsking(false)} closesOutside={false}>
  <CancelQuestion />
</FeelModal>
```

## Reduce Motion

It fades in and out in place.

## Do not

- Use it for news. Use `toast`.
- Leave `closesOutside` on when a stray tap would lose something.
