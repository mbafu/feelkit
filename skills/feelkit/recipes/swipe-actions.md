# swipe-actions

Pull a row to show its buttons. Pull past the line, feel it, and let go to run the last one.

**Use it for:** quick actions on a row, such as Share and Remove.

| When | What moves | Values | Haptic |
|---|---|---|---|
| Pulled | Row follows the finger, buttons share the space | None | None |
| Past the line | The last button takes over | `move` | `press` |
| Pulled back | The buttons share again | `move` | None |
| Let go past the line | The action runs | `leave` | None. It already spoke. |
| Let go past the line, and the row is still there | The row comes back | `move` | None |
| Let go before it | Rests open, or closes | `move`, `leave` | None |

## SwiftUI

```swift
SwipeRow(actions: [
    SwipeAction("Share", symbol: "square.and.arrow.up", tint: .gray) { share(hut) },
    SwipeAction("Remove", symbol: "trash", tint: .red, isDestructive: true) { remove(hut) },
]) {
    HutCard(hut: hut)
}
```

## React Native

```tsx
<SwipeRow
  accessibilityLabel={hut.name}
  actions={[
    { title: 'Share', color: '#666666', icon: <ShareIcon />, onPress: () => share(hut) },
    { title: 'Remove', color: '#D92D20', icon: <TrashIcon />, isDestructive: true, onPress: () => remove(hut) },
  ]}
>
  <HutCard hut={hut} />
</SwipeRow>
```

## Reduce Motion

The row still follows the finger and goes to its place at once when let go. The haptic stays.

## Do not

- Hide the only way to do something behind a swipe. Offer it on the row's own page too.
- Remove without a way back. Show a way to undo.
- In React Native, start it inside a hidden tab with `display: 'none'`. The swipe can then fail to start. Hide pages with `TabSwitch`.
