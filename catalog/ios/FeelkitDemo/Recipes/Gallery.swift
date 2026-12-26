import Feelkit
import SwiftUI

/// Every recipe in the library, in the order of the skill's list.
enum Recipe: String, CaseIterable, Identifiable {
    case buttonPress = "button-press", toggle, favourite, successCheck = "success-check", errorShake = "error-shake"
    case sheet = "sheet-drag-dismiss", modal, toast, popover, menuMorph = "menu-morph"
    case card = "card-to-detail", tabSwitch = "tab-switch", segmented = "segmented-slide", carousel = "carousel-snap"
    case row = "row-enter-exit", swipe = "swipe-actions", reorder, refresh = "pull-to-refresh", skeleton = "skeleton-to-content"
    case ticker = "counter-ticker", numberPop = "number-pop", textSwap = "text-swap", ring = "progress-ring"
    case stagger = "staggered-reveal", celebration

    var id: String { rawValue }

    /// What to do, and what to feel for.
    var hint: String {
        switch self {
        case .buttonPress: "Press and hold, then let go. The tap comes on letting go."
        case .toggle: "Hold it down and watch the knob stretch."
        case .favourite: "Tap twice, fast. It should turn round and never queue."
        case .successCheck: "Pay, and wait for the check to land."
        case .errorShake: "Tap a few times quickly. The shakes add up."
        case .sheet: "Drag, flick, and catch it on its way out."
        case .modal: "Open it, then tap outside before it settles."
        case .toast: "Hold it to keep it there. Flick it up to send it away."
        case .popover: "It should grow out of the button's corner."
        case .menuMorph: "The button becomes the menu."
        case .card: "Tap the card. Go back before it has finished opening."
        case .tabSwitch: "Pages come from the side their tab is on."
        case .segmented: "Tap across, then change your mind part way."
        case .carousel: "One tick for each card that reaches the middle."
        case .row: "Add and remove quickly. The rest should make room."
        case .swipe: "Pull past the line, feel it, then pull back."
        case .reorder: "Hold a row until it lifts, then drag."
        case .refresh: "Pull until the ring closes, then let go."
        case .skeleton: "Load it. Nothing should jump."
        case .ticker: "Watch 99 become 100."
        case .numberPop: "Tap fast. Each one should land."
        case .textSwap: "Tap to copy, and it goes back by itself."
        case .ring: "Fill it. It lands when it closes."
        case .stagger: "Five arrive one after another."
        case .celebration: "Tap anywhere to leave, even at once."
        }
    }
}

struct Gallery: View {
    @Environment(\.dismiss) private var dismiss
    @State private var shown: Recipe?

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 0) {
                HStack {
                    Text("Recipes").text(.number).accessibilityAddTraits(.isHeader)
                    Spacer()
                    Button { dismiss() } label: { RoundIcon(name: "close") }
                        .buttonStyle(.plain)
                        .accessibilityLabel("Close")
                }
                .padding(.bottom, 16)
                ForEach(Recipe.allCases) { recipe in
                    Button { shown = recipe } label: {
                        HStack {
                            Text(recipe.rawValue).text(.body)
                            Spacer()
                            Icon(name: "next", size: 18).foregroundStyle(Colour.inkSoft)
                        }
                        .frame(minHeight: 52)
                        .contentShape(.rect)
                    }
                    .buttonStyle(.feel(haptic: nil))
                    Divider().overlay(Colour.line)
                }
            }
            .padding(20)
        }
        .background(Colour.canvas)
        .fullScreenCover(item: $shown) { RecipePage(recipe: $0) }
    }
}

struct RecipePage: View {
    let recipe: Recipe
    @Environment(\.dismiss) private var dismiss
    @Environment(\.pickedFeel) private var picked
    @State private var feel = Feel.snappy

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack {
                Text(recipe.rawValue).text(.label, Colour.inkSoft)
                Spacer()
                Button { dismiss() } label: { RoundIcon(name: "close") }
                    .buttonStyle(.plain)
                    .accessibilityLabel("Close")
            }
            .padding(.horizontal, 20)
            Text(recipe.hint).text(.small, Colour.inkSoft).padding(.horizontal, 20)
            Stage(recipe: recipe)
                .frame(maxWidth: .infinity, maxHeight: .infinity)
                .background(Colour.canvas)
                .clipShape(.rect(cornerRadius: Radius.card, style: .continuous))
                .overlay(RoundedRectangle(cornerRadius: Radius.card, style: .continuous).strokeBorder(Colour.line))
                .padding(.horizontal, 8)
                .feel(feel)
            FeelSwitch(feel: $feel).padding(.horizontal, 20)
        }
        .padding(.vertical, 8)
        .background(Colour.canvas)
        .tint(Colour.ink)
        .onAppear { feel = picked.wrappedValue }
        .onChange(of: feel) { _, new in picked.wrappedValue = new }
    }
}
