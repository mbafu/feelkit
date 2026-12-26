# The demo apps

The same five tabs twice: `ios` is SwiftUI, `expo` is React Native. Both use the packages in this repo.

Tap a page title ("Stay") to switch the whole app between Calm, Snappy and Playful, or to play all 25 recipes, one at a time. Everything on the tabs works too, and it all runs on the library: the sheets, menus, cards, rows and haptics.

## Run the SwiftUI app

Needs iOS 26 or later. The library itself supports iOS 17.

1. Open `catalog/ios/FeelkitDemo.xcodeproj` in Xcode.
2. Pick a simulator and press Run.

To put it on a phone:

1. Create `catalog/ios/Local.xcconfig` with one line: `DEVELOPMENT_TEAM = ` and your Apple team ID. Git ignores this file. Do not pick the team in Xcode's own menu, because that writes it into the project file.
2. Plug the phone in, pick it at the top of Xcode and press Run. Developer Mode must be on (Settings, Privacy & Security).

## Run the React Native app

Needs CocoaPods and Node 22.13 or later, 24.3 or later, or 26. It has its own parts from Expo, so Expo Go cannot run it with the right fonts.

```
cd react-native
npm ci --ignore-scripts
npm run build
cd ../catalog/expo
npm ci --ignore-scripts
mkdir -p ~/.expo
npx expo run:ios --configuration Release
```

The app reads the library from `react-native/dist`, so run `npm run build` there again after a change to the library.

The `mkdir` line is only needed once. Without that folder, Expo 58 stops with an error the first time.

To put it on a phone, plug it in and add `--device` to the last command, then pick the phone. The first run asks which Apple team to sign with. That only goes in `catalog/expo/ios`, which is generated and ignored by Git.

Leave out `--configuration Release` while you write code, so changes show as you save. Test a feel in Release, because the development build runs slower.

## Add a recipe

1. The motion goes in the library, because that is what people install: `swift/Sources/Feelkit/Recipes` and `react-native/src/recipes`.
2. A stage to play it on goes in `ios/FeelkitDemo/Recipes/Stages.swift` and `expo/src/recipes/stages.tsx`, with its name and hint in the list.
3. Nothing on the tabs is only drawn. If you add something that looks like a control, make it a real button in the same change. What lies over the tabs lives in one place: `Demo.swift` and `demo.tsx`.

To open the SwiftUI app on one recipe: `xcrun simctl launch booted dev.feelkit.demo -recipe toggle`.

## Shared files

`shared/fonts` and `shared/photos` are used by both apps.

- The fonts are unmodified, under the SIL Open Font Licence 1.1. Each has its licence beside it.
- The photos are generated. They show no real place or person.
- A new photo also needs a line in `expo/src/photos.ts`.
- Colours and type are written twice, in `ios/FeelkitDemo/Theme.swift` and `expo/src/theme.ts`. Change both.
