# menu-morph

The button becomes the menu.

**Use it for:** two to five choices that belong to one button.

| When | What moves | Values | Haptic |
|---|---|---|---|
| Tap | The shape grows from one corner, label fades out, choices fade in | `move`, `duration.fade` | `press` |
| Choice made, or a tap outside | The same thing backwards, faster | `leave` | From the choice, if it is a feel button |

## SwiftUI

```swift
MenuMorph(isOpen: $isOpen) {
    Text("Add").padding()
} menu: {
    VStack(alignment: .leading) {
        Button("Photo") { isOpen = false }.buttonStyle(.feel)
        Button("Place") { isOpen = false }.buttonStyle(.feel)
    }
    .padding()
}
.zIndex(1)
```

## React Native

```tsx
<MenuMorph
  accessibilityLabel="Add"
  isOpen={isOpen}
  onChange={setIsOpen}
  label={<Text style={{ padding: 16 }}>Add</Text>}
>
  <FeelButton onPress={() => setIsOpen(false)}>
    <Text>Photo</Text>
  </FeelButton>
  <FeelButton onPress={() => setIsOpen(false)}>
    <Text>Place</Text>
  </FeelButton>
</MenuMorph>
```

## Reduce Motion

The shape changes size at once and the two sets of words fade.

## Do not

- Put more than five choices in it. Use a sheet.
- Let later views cover it. Raise its `zIndex`.
