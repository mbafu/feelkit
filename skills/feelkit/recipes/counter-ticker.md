# counter-ticker

Each digit rolls to its new figure. Only the digits that changed move.

**Use it for:** a total, a balance or a score that changes while someone looks.

| When | What moves | Values | Haptic |
|---|---|---|---|
| Goes up | Changed digits roll up | `move` | None |
| Goes down | Changed digits roll down | `move` | None |
| Changes again part way | Digits carry on from where they are | `move` | None |

## SwiftUI

```swift
CounterTicker(total)
    .font(.largeTitle)

// Money
CounterTicker(price, format: .number.precision(.fractionLength(2)))
```

## React Native

```tsx
<CounterTicker value={total} style={{ fontSize: 34 }} />

// Money
<CounterTicker value={price} format={(n) => n.toFixed(2)} style={{ fontSize: 34 }} />
```

## Reduce Motion

The changed digits cross-fade and do not roll.

## Do not

- Use it for a number that changes many times a second.
- Roll up from zero when a page opens. The number was not zero.
