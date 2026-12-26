# Feelkit

Motion and haptics for SwiftUI and React Native, with every value written once: six springs, 25 recipes on each platform, a skill for coding agents, and two demo apps to play them in.

- `tokens/`: the values, and the script that writes them out for each platform
- `swift/Sources/Feelkit/Recipes` and `react-native/src/recipes`: the recipes
- `skills/feelkit`: what an agent reads in someone else's app
- `catalog/`: the demo apps

## Commands

Run from the top of the repo.

- `node tokens/build.mjs`: writes the generated files from `tokens/motion.tokens.json`
- `node tokens/build.mjs --check`: fails if a generated file is out of date
- `swift test`: checks Apple's own spring against the shared curve, on a Mac
- `xcodebuild build -scheme Feelkit -destination generic/platform=iOS -derivedDataPath <a folder outside the repo>`: checks it compiles for iPhone
- `cd react-native && npm ci --ignore-scripts && npm test`: checks Reanimated's own spring against the same curve, and runs every recipe
- `cd react-native && npm run typecheck && npm run build`: checks the types and writes `dist`, which the React Native demo app reads
- `xcodebuild build -project catalog/ios/FeelkitDemo.xcodeproj -scheme FeelkitDemo -destination generic/platform=iOS -derivedDataPath <a folder outside the repo> CODE_SIGNING_ALLOWED=NO`: checks the SwiftUI demo app compiles
- `cd catalog/expo && npm ci --ignore-scripts && npm run typecheck`: checks the React Native demo app's types. Build the library first

`catalog/README.md` says how to run each demo app and put it on a phone.

## Rules

- `tokens/motion.tokens.json` is the only place a motion value is written. Change it, run the build, then run both tests.
- Never edit a generated file: `swift/Sources/Feelkit/MotionTokens.swift`, `react-native/src/tokens.ts`, `tokens/spring-fixtures.json`.
- A new spring also goes in the list in `SpringParityTests.swift`. That test fails until it does.
- Never loosen the parity tolerance to get a pass. The tests must run each platform's own spring code, never a copy of our formula.
- A spring value cannot turn itself off for someone who has Reduce Motion on. Every recipe and component must handle Reduce Motion itself.
- A recipe has the same name, values and haptic in five places: SwiftUI, React Native, its file in `skills/feelkit/recipes`, and a stage in each demo app (`Recipes/Stages.swift` and `src/recipes/stages.tsx`). Change all five together.
- A recipe asks the feel for `move`, `pop`, `settle` or `leave`. It does not name a spring, except `shake` and the closing sheet, which are the same in every feel.
- A rule both platforms share, such as where a sheet comes to rest, goes in `DragRule.swift` and `rules.ts`, with cases in `tokens/rule-cases.json` that both test.
- Fades never ride a spring. One action plays one haptic, when it counts.
- In React Native every animation passes `ReduceMotion.Never` through `motion.ts`, because Reanimated would skip the fades too. The recipe checks `reduceMotion` itself.
- The two demo apps show the same thing. A change to a tab, a colour or a text style goes in both.
- Install npm packages with `--ignore-scripts`. Test packages stay in `devDependencies`, so people who install Feelkit do not get them.
- Never touch `site/`. Git ignores it on purpose.
- This repo is meant to be public one day. No employer's names or values, no names of apps we studied, and no text or links from motion reference sites.
- Never commit, push, publish or register a name without Shremal's yes.
