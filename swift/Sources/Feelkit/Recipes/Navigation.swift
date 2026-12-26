import SwiftUI

/// Recipe: tab-switch. The new page slides in a little from the side its tab is on, and the old one
/// leaves the other way. Pages stay alive once opened, so each keeps its scroll position.
///
/// Call it with whatever tab bar you have. The haptic comes with it, so do not add one to the bar.
public struct TabSwitch<Tab: Hashable, Page: View>: View {
    private let selection: Tab
    private let tabs: [Tab]
    private let page: (Tab) -> Page

    @Environment(\.feel) private var feel
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var opened: Set<Tab>
    /// The tab before this one, so a new page comes from the right side.
    @State private var before: Tab

    /// `tabs` must be in the order the bar shows them.
    public init(selection: Tab, tabs: [Tab], @ViewBuilder page: @escaping (Tab) -> Page) {
        self.selection = selection
        self.tabs = tabs
        self.page = page
        _opened = State(initialValue: [selection])
        _before = State(initialValue: selection)
    }

    public var body: some View {
        let current = tabs.firstIndex(of: selection) ?? 0
        let last = tabs.firstIndex(of: before) ?? 0
        ZStack {
            ForEach(Array(tabs.enumerated()), id: \.element) { index, tab in
                // A page opened for the first time is put in place off to its side, then moves like the rest.
                let isShown = tab == selection && opened.contains(tab)
                if tab == selection || opened.contains(tab) {
                    page(tab)
                        .opacity(isShown ? 1 : 0)
                        .animation(Feel.fade, value: isShown)
                        .offset(x: isShown || reduceMotion ? 0 : (index < (tab == selection ? last : current) ? -1 : 1) * MotionTokens.Distances.rise)
                        .animation(.spring(isShown ? feel.move : feel.leave), value: isShown)
                        .allowsHitTesting(isShown)
                        .accessibilityHidden(!isShown)
                        .transition(.identity)
                }
            }
        }
        .haptic(.pick, trigger: selection)
        .onChange(of: selection) { old, new in
            before = old
            opened.insert(new)
        }
    }
}

/// Recipe: segmented-slide. One pill slides between the choices.
public struct SegmentedSlide<Option: Hashable, Label: View>: View {
    @Binding private var selection: Option
    private let options: [Option]
    private let label: (Option, Bool) -> Label

    @Environment(\.feel) private var feel
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Namespace private var pill
    @State private var taps = 0

    /// `label` is told whether its option is the picked one.
    public init(selection: Binding<Option>, options: [Option], @ViewBuilder label: @escaping (Option, Bool) -> Label) {
        _selection = selection
        self.options = options
        self.label = label
    }

    public var body: some View {
        HStack(spacing: 0) {
            ForEach(options, id: \.self) { option in
                let isPicked = option == selection
                Button {
                    guard !isPicked else { return }
                    taps += 1
                    selection = option
                } label: {
                    label(option, isPicked)
                        .frame(maxWidth: .infinity, minHeight: 44)
                        .contentShape(.rect)
                        .matchedGeometryEffect(id: option, in: pill)
                }
                .buttonStyle(.plain)
                .accessibilityAddTraits(isPicked ? .isSelected : [])
            }
        }
        .background {
            Capsule()
                .fill(.quaternary)
                .matchedGeometryEffect(id: selection, in: pill, isSource: false)
                .animation(reduceMotion ? nil : .spring(feel.move), value: selection)
        }
        .padding(4)
        .overlay { Capsule().strokeBorder(.quaternary) }
        .haptic(.pick, trigger: taps)
    }
}

/// Recipe: carousel-snap. Cards settle one at a time, the ones beside sit slightly back, and each new
/// card ticks. The scrolling is Apple's own, so it already feels right under a finger.
public struct CarouselSnap<Item: Identifiable, Card: View>: View {
    private let items: [Item]
    private let cardWidth: CGFloat
    private let spacing: CGFloat
    private let card: (Item) -> Card

    @Binding private var current: Item.ID?
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var width: CGFloat = 0

    public init(
        _ items: [Item], current: Binding<Item.ID?>, cardWidth: CGFloat, spacing: CGFloat = 12,
        @ViewBuilder card: @escaping (Item) -> Card
    ) {
        self.items = items
        _current = current
        self.cardWidth = cardWidth
        self.spacing = spacing
        self.card = card
    }

    public var body: some View {
        let isStill = reduceMotion
        ScrollView(.horizontal) {
            HStack(spacing: spacing) {
                ForEach(items) { item in
                    card(item)
                        .frame(width: cardWidth)
                        .scrollTransition(.interactive, axis: .horizontal) { card, phase in
                            card.scaleEffect(phase.isIdentity || isStill ? 1 : MotionTokens.Scales.aside)
                        }
                }
            }
            .scrollTargetLayout()
        }
        .scrollIndicators(.hidden)
        .scrollTargetBehavior(.viewAligned)
        .scrollPosition(id: $current, anchor: .center)
        // Room at both ends, so the first and last cards can reach the middle too.
        .contentMargins(.horizontal, max((width - cardWidth) / 2, 0), for: .scrollContent)
        .onGeometryChange(for: CGFloat.self, of: \.size.width) { width = $0 }
        // The first value is only the carousel finding its place.
        .sensoryFeedback(trigger: current) { old, new in old == nil || old == new ? nil : Haptic.pick.feedback }
    }
}
