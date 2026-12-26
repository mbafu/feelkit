# carousel-snap

Cards settle one at a time and each new one ticks.

**Use it for:** a short row of photos or cards.

| When | What moves | Values | Haptic |
|---|---|---|---|
| Dragged | The system scrolls it | Apple and Android scrolling | None |
| Beside the middle | Card sits at 94% | `scale.aside` | None |
| A new card reaches the middle | It comes up to full size | Follows the scroll | `pick` |

## SwiftUI

```swift
CarouselSnap(huts, current: $current, cardWidth: 260) { hut in
    HutCard(hut: hut)
}
```

## React Native

```tsx
<CarouselSnap items={huts} keyFor={(hut) => hut.name} cardWidth={260} renderCard={(hut) => <HutCard hut={hut} />} />
```

To send it to a card yourself, from a search say, pass `current` and keep it up to date from `onChange`.

## Reduce Motion

Every card stays the same size. It still scrolls and snaps, and still ticks.

## Do not

- Move it by itself on a timer.
- Hide that there is more. Let the next card show at the edge.
