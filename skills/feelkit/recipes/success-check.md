# success-check

A waiting arc closes into a ring, a tick draws, and the check fills with a pop.

**Use it for:** the end of something that mattered, such as a payment or a booking.

| When | What moves | Values | Haptic |
|---|---|---|---|
| Waiting | An arc turns | `duration.turn` x 2 | None |
| Done | Ring closes, then the tick draws as the badge squeezes | `move`, `stagger.beat` | None |
| Lands | Check fills and pops, sparks appear | `pop` | `land` |
| After | Your words rise, sparks fade | `move`, `distance.riseSmall` | None |

## SwiftUI

```swift
SuccessCheck(isDone: isPaid) {
    Text("Paid Mara")
}
```

## React Native

```tsx
<SuccessCheck isDone={isPaid}>
  <Text>Paid Mara</Text>
</SuccessCheck>
```

## Reduce Motion

The finished check and the words fade in together. The haptic plays once the fade is over.

## Do not

- Set `isDone` from the tap or from a timer. Only the work itself may set it.
- Replay it when someone comes back to the screen.
- Use it for small saves. Use `text-swap` or `toast`.
