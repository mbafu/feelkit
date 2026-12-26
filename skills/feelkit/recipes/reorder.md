# reorder

Hold a row and it lifts into your hand. The others step aside with a tick each.

**Use it for:** short lists where the order is the point.

| When | What moves | Values | Haptic |
|---|---|---|---|
| Held for 0.25 s | Row grows to 103% | `duration.hold`, `scale.lift` | `press` |
| Dragged over another | That row steps aside | `move` | `pick` |
| Let go | Row lands in the gap | `settle` | `land`, as the finger lifts |

## SwiftUI

```swift
ReorderList($huts, rowHeight: 64) { hut in
    HutCard(hut: hut)
}
```

## React Native

```tsx
<ReorderList
  items={huts}
  keyFor={(hut) => hut.name}
  labelFor={(hut) => hut.name}
  rowHeight={64}
  onChange={setHuts}
  renderRow={(hut) => <HutCard hut={hut} />}
/>
```

## Reduce Motion

Rows change places at once and nothing grows. The haptics stay.

## Do not

- Use rows of different heights. It needs one height.
- Use it for a list longer than about two screens. It does not scroll by itself at the edges.
- Ignore the new order it hands you. If you turn a drop down, the row goes back.
- Drop the "Move up" and "Move down" actions. They are the only way with VoiceOver.
