# popover

A small panel that grows out of the thing you tapped.

**Use it for:** a little more about one thing, without leaving the screen.

| When | What moves | Values | Haptic |
|---|---|---|---|
| Opens | Grows from 60% out of the nearest corner | `move` | None. The button spoke. |
| Closes, or a tap outside | Shrinks back into the corner, faster | `leave` | None |

## SwiftUI

```swift
Button("2 guests") { isShowing.toggle() }
    .buttonStyle(.feel)
    .feelPopover(isPresented: $isShowing) {
        Text("Sleeps four at most").padding()
    }
    .zIndex(1)
```

## React Native

```tsx
<FeelPopover
  isOpen={isShowing}
  onClose={() => setIsShowing(false)}
  anchor={
    <FeelButton onPress={() => setIsShowing(!isShowing)}>
      <Text>2 guests</Text>
    </FeelButton>
  }
>
  <Text>Sleeps four at most</Text>
</FeelPopover>
```

## Reduce Motion

It fades in and out in place.

## Do not

- Grow it from its own centre. It should come from the button.
- Put a lot in it. In React Native it is 360 points wide at most.
- Let later views cover it. Raise its `zIndex`.
