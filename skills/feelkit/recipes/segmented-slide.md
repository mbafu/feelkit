# segmented-slide

One pill slides between the choices.

**Use it for:** two to four ways of looking at the same thing.

| When | What moves | Values | Haptic |
|---|---|---|---|
| Choice picked | The pill slides over | `move` | `pick` |
| Picked again part way | The pill turns round | `move` | `pick` |

## SwiftUI

```swift
SegmentedSlide(selection: $span, options: ["Day", "Week", "Month"]) { option, isPicked in
    Text(option).fontWeight(isPicked ? .semibold : .regular)
}
```

## React Native

```tsx
<SegmentedSlide
  selection={span}
  options={spans}
  onChange={setSpan}
  renderLabel={(option, isPicked) => <Text style={{ fontWeight: isPicked ? '600' : '400' }}>{option}</Text>}
/>
```

## Reduce Motion

The pill moves at once. The haptic stays.

## Do not

- Fade one pill out and another in. It should be one thing that moves.
- Use it for more than four choices.
