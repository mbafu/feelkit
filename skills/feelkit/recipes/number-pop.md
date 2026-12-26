# number-pop

A small swell each time a number changes.

**Use it for:** a like count or a badge.

| When | What moves | Values | Haptic |
|---|---|---|---|
| Trigger changes | A quick swell and back | `kick.pop`, `pop` | `press`, or none |
| Changes again part way | Pushed again from where it is | Same | Same |

## SwiftUI

```swift
Text("\(likes)")
    .numberPop(trigger: likes)

// A number that changed by itself
Text("\(unread)")
    .numberPop(trigger: unread, haptic: nil)
```

## React Native

```tsx
<NumberPop trigger={likes}>
  <Text>{likes}</Text>
</NumberPop>

// A number that changed by itself
<NumberPop trigger={unread} haptic={null}>
  <Text>{unread}</Text>
</NumberPop>
```

## Reduce Motion

Nothing swells. The number changes, and the haptic stays if you asked for one.

## Do not

- Play a haptic when the person did nothing.
- Play it as well as the button's own haptic. Turn one off.
