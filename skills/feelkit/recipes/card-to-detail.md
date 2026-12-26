# card-to-detail

The page is the card you tapped, opened up. Going back puts it down where it was.

**Use it for:** a photo card that opens its own page.

| When | What moves | Values | Haptic |
|---|---|---|---|
| Finger down | Card shrinks to 97% | `scale.press`, `move` | None |
| Opens | The cover grows to the top, the page hangs from its bottom edge | `move` | `press` |
| Goes back | Everything returns to the slot, faster | `leave` | `land` when it is home |
| Back before it has opened | Turns round from where it is | `leave` | `land` |

## SwiftUI

```swift
ZStack(alignment: .topLeading) {
    HutList()  // leaves `slot` empty
    CardToDetail(isOpen: $isOpen, slot: slot) {
        Image("tide-house").resizable().scaledToFill()
    } title: { onCover in
        Text("Tide House").foregroundStyle(onCover ? .white : .primary)
    } page: {
        HutDetails()
    } controls: { close in
        Button("Back", action: close)
    }
}
```

## React Native

```tsx
<View style={{ flex: 1 }}>
  <HutList />
  <CardToDetail
    isOpen={isOpen}
    onChange={setIsOpen}
    slot={slot}
    accessibilityLabel="Tide House"
    cover={<Image source={photo} style={{ flex: 1 }} />}
    title={(onCover) => <Text style={{ color: onCover ? 'white' : 'black' }}>Tide House</Text>}
    page={<HutDetails />}
    controls={(close) => (
      <FeelButton haptic={null} onPress={close}>
        <Text>Back</Text>
      </FeelButton>
    )}
  />
</View>
```

## Reduce Motion

The page fades in over the card, full size, and fades away again. Nothing grows.

## Do not

- Use it for every card in a long scrolling list. The card lies over the list, so a drag that starts on it does not scroll.
- Draw the card in the list as well. There would be two. Leave its slot empty.
- Fade the whole page in while the cover is still small. The page hangs from the cover.
