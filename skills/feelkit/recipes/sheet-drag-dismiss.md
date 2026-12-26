# sheet-drag-dismiss

A sheet that follows the finger, rests at your stops and leaves at the speed you let go.

**Use it for:** a short task over the current screen.

| When | What moves | Values | Haptic |
|---|---|---|---|
| Opens | Rises to the first stop, screen dims | `move` | None. The button spoke. |
| Dragged | Follows the finger, resists past the top | `drag.resist` | None |
| Let go | Goes where the drag was heading | `drag.lookAhead`, `settle` | None |
| Past halfway, or flicked | Leaves at the speed of the finger | `drag.closeAt`, `spring.snappy` | `pick` |
| Dragged back while closing | Stops under the finger and stays | None | None |

## SwiftUI

```swift
Trip()
    .dragSheet(isPresented: $isPicking, stops: [0.6, 1]) {
        DatePickerPanel()
    }
```

## React Native

```tsx
// Outside the component, so it is the same list on every render
const stops = [0.6, 1];

// Last inside the screen's outermost view
<DragSheet isOpen={isPicking} onChange={setIsPicking} stops={stops}>
  <DatePickerPanel />
</DragSheet>
```

## Reduce Motion

It fades in at its resting place. It still follows a finger, because the finger is doing the moving.

## Do not

- Put a scrolling list inside. The whole sheet drags. Use the system sheet for that.
- Make dragging the only way out. Tapping outside, VoiceOver escape and Android's back button close it, but TalkBack needs a button of your own inside.
