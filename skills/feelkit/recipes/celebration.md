# celebration

The screen dims, the prize pops in, sparks fly once and the words rise.

**Use it for:** something that took real effort, such as finishing a course.

| When | What moves | Values | Haptic |
|---|---|---|---|
| Opens | Screen dims | `duration.fade` | None |
| Prize arrives | Pops in, sparks fly | `pop`, `distance.burst` | `success` |
| Words | Rise under it | `move`, `stagger.beat` | None |
| Tap anywhere, any time | It fades out | `duration.fade` | None |

## SwiftUI

```swift
Trail()
    .celebration(isPresented: $isDone, colours: [.orange, .pink, .cyan]) {
        Image(systemName: "flag.checkered").font(.system(size: 80))
    } words: {
        Text("Trail done")
    }
```

## React Native

```tsx
// Last inside the screen's outermost view
<Celebration
  isOpen={isDone}
  onClose={() => setIsDone(false)}
  colours={['#FF9500', '#FF2D55', '#32ADE6']}
  prize={<TrophyIcon />}
  words={<Text>Trail done</Text>}
/>
```

## Reduce Motion

The prize and words fade in together with no sparks. The haptic stays.

## Do not

- Use it every day. It stops meaning anything.
- Make people sit through it. A tap leaves from the first frame.
