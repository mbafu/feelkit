# Feelkit

Motion for SwiftUI and React Native, with every value written once.

**This is early.** Today the repo has three springs, and tests that check each one moves the same on both platforms. Ready-made interactions, haptics and a skill for coding agents are planned, not here yet.

## The springs

| Name | Response | Damping | Feels |
|---|---|---|---|
| `calm` | 0.70 s | 1.00 | Settles with no bounce |
| `snappy` | 0.32 s | 0.80 | Quick, with a slight overshoot |
| `playful` | 0.55 s | 0.38 | Bouncy |

## SwiftUI

Needs iOS 17 or macOS 14. In Xcode, choose File > Add Package Dependencies, paste `https://github.com/mbafu/feelkit` and pick the `main` branch.

```swift
import Feelkit
import SwiftUI

withAnimation(.spring(MotionTokens.Springs.snappy)) {
    isOpen = true
}
```

## React Native

The `feelkit` package on npm is a placeholder with no code in it. For now, copy [`react-native/src/tokens.ts`](react-native/src/tokens.ts) into your app and use it with Reanimated.

```ts
import { withSpring } from 'react-native-reanimated';
import { springs } from './tokens';

offset.value = withSpring(0, springs.snappy);
```

## Reduce Motion

A spring can't turn itself off. Check for Reduce Motion in your app before you animate.

## Working on it

Every value lives in `tokens/motion.tokens.json`. Change it there, then run these from the top of the repo:

```bash
node tokens/build.mjs
swift test
cd react-native && npm ci --ignore-scripts && npm test
```

## Licence

[MIT](LICENSE)
