# row-enter-exit

A new row makes room and fades in. A removed one goes while the rest close the gap.

**Use it for:** lists that change while someone is looking.

| When | What moves | Values | Haptic |
|---|---|---|---|
| Added | Grows from 92% and fades in, the rest move down | `scale.enter`, `move` | None |
| Removed | Fades out faster, the rest close up | `leave` | None |

## SwiftUI

```swift
ForEach(huts) { hut in
    HutCard(hut: hut).transition(.feelRow)
}

// Add
withAnimation(.spring(feel.move)) { huts.insert(new, at: 0) }
// Remove
withAnimation(.spring(feel.leave)) { huts.removeAll { $0.id == old.id } }
```

## React Native

```tsx
{huts.map((hut) => (
  <FeelRow key={hut.name}>
    <HutCard hut={hut} />
  </FeelRow>
))}
```

## Reduce Motion

Rows fade. In SwiftUI, pass `reduceMotion ? Feel.fade : .spring(feel.move)` to `withAnimation`, because the gap is moved by your call. React Native handles it for you.

## Do not

- Use the place in the list as the key. The wrong row would leave.
- Animate the first load. Use `skeleton-to-content` or `staggered-reveal`.
