# text-swap

The old words lift away and the new ones rise into their place.

**Use it for:** a label that changes where it stands, such as "Copy" to "Copied".

| When | What moves | Values | Haptic |
|---|---|---|---|
| Words change | Old ones move up and fade, new ones rise 12 pt and fade in | `distance.riseSmall`, `move` | None. The button spoke. |

## SwiftUI

```swift
Button { copy() } label: {
    TextSwap(isCopied ? "Copied" : "Copy the link")
        .frame(width: 200)
}
.buttonStyle(.feel)
```

## React Native

```tsx
<FeelButton onPress={copy} style={{ width: 200 }}>
  <TextSwap>{isCopied ? 'Copied' : 'Copy the link'}</TextSwap>
</FeelButton>
```

## Reduce Motion

The words cross-fade in place.

## Do not

- Let the button change width under the finger. Give it a fixed one.
- Use it for a paragraph.
