# tab-switch

The new page slides in a little from the side its tab is on.

**Use it for:** the main tabs of an app, or a few sections of one screen.

| When | What moves | Values | Haptic |
|---|---|---|---|
| Tab picked | New page moves 24 pt into place and fades in | `distance.rise`, `move` | `pick` |
| Old page | Leaves the other way, faster | `leave` | None |

## SwiftUI

```swift
TabSwitch(selection: tab, tabs: ["Stay", "Feed", "Pay"]) { tab in
    Text(tab)
}
```

## React Native

```tsx
<TabSwitch selection={tab} tabs={['Stay', 'Feed', 'Pay']} renderPage={(name) => <Text>{name}</Text>} />
```

## Reduce Motion

Pages fade and do not slide. The haptic stays.

## Do not

- Add a haptic to the tab bar too. This recipe brings it.
- Slide the whole width of the screen. It gets tiring by the tenth tap.
- List the tabs in a different order from the bar.
