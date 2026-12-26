# Feelkit

Motion for SwiftUI and React Native, with every value written once. So far: springs, the tests that prove a spring moves the same on both platforms, and two demo apps to show recipes in.

## Commands

Run from the top of the repo.

- `node tokens/build.mjs`: writes the generated files from `tokens/motion.tokens.json`
- `node tokens/build.mjs --check`: fails if a generated file is out of date
- `swift test`: checks Apple's own spring against the shared curve, on a Mac
- `xcodebuild build -scheme Feelkit -destination generic/platform=iOS -derivedDataPath <a folder outside the repo>`: checks it compiles for iPhone
- `cd react-native && npm ci --ignore-scripts && npm test`: checks Reanimated's own spring against the same curve
- `xcodebuild build -project catalog/ios/FeelkitDemo.xcodeproj -scheme FeelkitDemo -destination generic/platform=iOS -derivedDataPath <a folder outside the repo> CODE_SIGNING_ALLOWED=NO`: checks the SwiftUI demo app compiles
- `cd catalog/expo && npm ci --ignore-scripts && npm run typecheck`: checks the React Native demo app's types

`catalog/README.md` says how to run each demo app and put it on a phone.

## Rules

- `tokens/motion.tokens.json` is the only place a motion value is written. Change it, run the build, then run both tests.
- Never edit a generated file: `swift/Sources/Feelkit/MotionTokens.swift`, `react-native/src/tokens.ts`, `tokens/spring-fixtures.json`.
- A new spring also goes in the list in `SpringParityTests.swift`. That test fails until it does.
- Never loosen the parity tolerance to get a pass. The tests must run each platform's own spring code, never a copy of our formula.
- A spring value cannot turn itself off for someone who has Reduce Motion on. Every recipe and component must handle Reduce Motion itself.
- A recipe's motion goes in the library packages. Its use in each demo app is one file in `catalog/ios/FeelkitDemo/Recipes` and one in `catalog/expo/src/recipes`.
- The two demo apps show the same thing. A change to a tab, a colour or a text style goes in both.
- Install npm packages with `--ignore-scripts`. Test packages stay in `devDependencies`, so people who install Feelkit do not get them.
- Never touch `site/`. Git ignores it on purpose.
- This repo is meant to be public one day. No employer's names or values, no names of apps we studied, and no text or links from motion reference sites.
- Never commit, push, publish or register a name without Shremal's yes.
