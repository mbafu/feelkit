# progress-ring

The ring fills to where the work is. When it closes, it swells once and lands.

**Use it for:** work with a known size, such as an upload, or a goal.

| When | What moves | Values | Haptic |
|---|---|---|---|
| Progress changes | The ring fills | `move` | None |
| Reaches the end | One small swell | `pop` | `land`, when the value gets there |

## SwiftUI

```swift
ProgressRing(uploaded, lineWidth: 8)
    .frame(width: 80, height: 80)
```

## React Native

```tsx
<ProgressRing progress={uploaded} size={80} lineWidth={8} />
```

## Reduce Motion

The ring changes with a fade-length ease and does not swell. The haptic stays.

## Do not

- Fake the progress. If you do not know how far along it is, show a spinner.
