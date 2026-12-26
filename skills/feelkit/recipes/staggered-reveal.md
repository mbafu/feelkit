# staggered-reveal

New items arrive one after another, top first.

**Use it for:** a handful of new things arriving together.

| When | What moves | Values | Haptic |
|---|---|---|---|
| Arrive | Each rises 24 pt and fades in, 80 ms apart | `distance.rise`, `stagger.item`, `move` | None |
| Past the fifth | Arrives with the fifth | `stagger.most` | None |

## SwiftUI

```swift
ForEach(Array(huts.enumerated()), id: \.element.id) { index, hut in
    HutCard(hut: hut).staggeredReveal(index < 6 ? index : nil)
}
```

## React Native

```tsx
{huts.map((hut, index) => (
  <StaggeredReveal key={hut.name} index={index < 6 ? index : null}>
    <HutCard hut={hut} />
  </StaggeredReveal>
))}
```

## Reduce Motion

Everything fades in together. Nothing rises and nobody waits.

## Do not

- Give every row a number in a list that builds rows as you scroll. Later rows would arrive late. Number the first screenful only.
- Play it every time the page is opened. Pass nil or null for things that are not new.
- Make people wait for it. Everything can be tapped at once.
