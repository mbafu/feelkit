# skeleton-to-content

Grey shapes breathe while you wait, then the real thing rises through them.

**Use it for:** a wait of about half a second or more, where you know the shape of what is coming.

| When | What moves | Values | Haptic |
|---|---|---|---|
| Waiting | Shapes fade between full and 45% | `duration.turn` | None |
| Loaded | Shapes fade out, content moves up 12 pt and fades in | `distance.riseSmall`, `move` | None |

## SwiftUI

```swift
SkeletonToContent(isLoading: isLoading) {
    RoundedRectangle(cornerRadius: 20).fill(.quaternary).frame(height: 64)
} content: {
    HutCard(hut: hut)
}
```

## React Native

```tsx
<SkeletonToContent isLoading={isLoading} skeleton={<View style={{ height: 64, borderRadius: 20, backgroundColor: '#ddd' }} />}>
  <HutCard hut={hut} />
</SkeletonToContent>
```

## Reduce Motion

The content fades in without rising. The slow breathing stays, because nothing travels.

## Do not

- Make the shapes a different size from the content. The page would jump.
- Show it for a wait too short to notice.
