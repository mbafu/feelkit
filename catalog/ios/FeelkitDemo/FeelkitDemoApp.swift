import Feelkit
import SwiftUI

@main
struct FeelkitDemoApp: App {
    var body: some Scene {
        WindowGroup {
            // `simctl launch <device> dev.feelkit.demo -recipe toggle` opens one recipe, for checks and clips.
            if let name = UserDefaults.standard.string(forKey: "recipe"), let recipe = Recipe(rawValue: name) {
                RecipePage(recipe: recipe)
            } else {
                RootView()
            }
        }
    }
}

struct RootView: View {
    @State private var page = Page.stay
    @State private var feel = Feel.snappy
    @State private var demo = Demo()

    init() {
        let tab = UITabBarItem.appearance()
        let font = UIFont(name: "InstrumentSans-SemiBold", size: 11)!
        tab.setTitleTextAttributes([.font: font], for: .normal)
    }

    var body: some View {
        TabView(selection: $page) {
            ForEach(Page.allCases, id: \.self) { item in
                Tab(value: item) {
                    item.view
                } label: {
                    Label(item.title, image: page == item ? "\(item.rawValue)-on" : item.rawValue)
                }
            }
        }
        .haptic(.pick, trigger: page)
        .modifier(DemoLayer(demo: demo))
        .tint(Colour.ink)
        .environment(\.pickedFeel, $feel)
        .feel(feel)
    }
}

enum Page: String, CaseIterable {
    case stay, feed, pay, play, chat

    var title: String { rawValue.capitalized }

    @ViewBuilder var view: some View {
        switch self {
        case .stay: StayTab()
        case .feed: FeedTab()
        case .pay: PayTab()
        case .play: PlayTab()
        case .chat: ChatTab()
        }
    }
}
