import SwiftUI

@main
struct FeelkitDemoApp: App {
    var body: some Scene {
        WindowGroup { RootView() }
    }
}

struct RootView: View {
    @State private var page = Page.stay
    @State private var feel = Feel.snappy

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
        .tint(Colour.ink)
        .environment(\.feel, $feel)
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
