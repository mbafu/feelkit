import SwiftUI

/// Recipe: card-to-detail. The page is the card you tapped, opened up, and going back puts it down
/// where you picked it up. The cover leads. The page hangs from the cover's bottom edge.
///
/// Lay it over the screen that holds the list. Measure the card's place in the list and leave
/// that place empty, so there are never two cards.
///
///     CardToDetail(isOpen: $isOpen, slot: slot) {
///         Image("house").resizable().scaledToFill()
///     } title: { onCover in
///         Text("Tide House").foregroundStyle(onCover ? .white : .primary)
///     } page: {
///         Details()
///     } controls: { close in
///         Button("Back", action: close)
///     }
public struct CardToDetail<Cover: View, Title: View, Page: View, Controls: View>: View {
    @Binding private var isOpen: Bool
    private let slot: CGRect
    private let coverHeight: CGFloat
    private let radius: CGFloat
    private let cover: Cover
    private let title: (Bool) -> Title
    private let page: Page
    private let controls: (@escaping () -> Void) -> Controls

    @Environment(\.feel) private var feel
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var isDipped = false
    @State private var presses = 0
    @State private var landings = 0
    /// Follows `isOpen`, and is what moves.
    @State private var isUp: Bool
    @State private var moves = 0

    /// - Parameters:
    ///   - slot: the card's frame, measured in the space of this view.
    ///   - coverHeight: how tall the cover is once the page is open.
    ///   - radius: the card's corner radius.
    ///   - title: drawn twice, once on the cover and once under it, so the cover's edge wipes one into
    ///     the other. It is told which one it is.
    ///   - controls: the page's own buttons. It is given the action that goes back.
    public init(
        isOpen: Binding<Bool>, slot: CGRect, coverHeight: CGFloat = 349, radius: CGFloat = 28,
        @ViewBuilder cover: () -> Cover, @ViewBuilder title: @escaping (Bool) -> Title,
        @ViewBuilder page: () -> Page, @ViewBuilder controls: @escaping (@escaping () -> Void) -> Controls
    ) {
        _isOpen = isOpen
        _isUp = State(initialValue: isOpen.wrappedValue)
        self.slot = slot
        self.coverHeight = coverHeight
        self.radius = radius
        self.cover = cover()
        self.title = title
        self.page = page()
        self.controls = controls
    }

    public var body: some View {
        GeometryReader { space in
            let whole = CGRect(origin: .zero, size: space.size)
            ZStack(alignment: .topLeading) {
                Color.black
                    .opacity(isUp && !reduceMotion ? 0.38 : 0)
                    .animation(Feel.fade, value: isUp)
                    .allowsHitTesting(false)
                if reduceMotion {
                    // Nothing travels. The card stays put and the page fades over it.
                    card(in: slot, whole: whole.size, isPage: false).accessibilityHidden(isUp)
                    if isUp {
                        card(in: whole, whole: whole.size, isPage: true)
                            .compositingGroup()
                            .transition(.opacity)
                    }
                } else {
                    card(in: isUp ? whole : slot, whole: whole.size, isPage: isUp)
                }
            }
        }
        .onChange(of: isOpen) { _, new in go(new) }
        .haptic(.press, trigger: presses)
        .haptic(.land, trigger: landings)
    }

    private func open() {
        guard !isOpen else { return }
        presses += 1
        isOpen = true
    }

    private func close() { isOpen = false }

    // Runs however `isOpen` changed. A change part way through gives the same spring a new end, so it turns
    // round from where it is.
    private func go(_ open: Bool) {
        moves += 1
        let mine = moves
        withAnimation(reduceMotion ? Feel.fade : .spring(open ? feel.move : feel.leave), completionCriteria: .logicallyComplete) {
            isUp = open
        } completion: {
            // Opened again before it got home: no landing.
            if !open, mine == moves { landings += 1 }
        }
    }

    private func card(in frame: CGRect, whole: CGSize, isPage: Bool) -> some View {
        // The page shrinks with its width, so nothing is cut off on the way.
        let shrink = frame.width / max(whole.width, 1)
        // On its side a phone is short, and the page still needs room.
        let coverHeight = min(coverHeight, whole.height * 0.6)
        let coverNow = isPage ? coverHeight : frame.height
        let outline = RoundedRectangle(cornerRadius: isPage ? 0 : radius, style: .continuous)
        return ZStack(alignment: .topLeading) {
            Rectangle().fill(.background)

            page
                .frame(width: whole.width, height: max(whole.height - coverHeight, 0), alignment: .top)
                .scaleEffect(shrink, anchor: .topLeading)
                .offset(y: coverNow)
                .accessibilityHidden(!isPage)

            placedTitle(onCover: false, cover: coverNow, isPage: isPage).accessibilityHidden(!isPage)

            Color.clear
                .frame(width: frame.width, height: coverNow)
                .overlay { cover }
                .overlay(alignment: .topLeading) { placedTitle(onCover: true, cover: coverNow, isPage: isPage) }
                .clipped()
                .accessibilityHidden(true)

            if !isPage {
                Button(action: open) {
                    title(true).opacity(0).frame(maxWidth: .infinity, maxHeight: .infinity).contentShape(.rect)
                }
                .buttonStyle(ReportsPress(isDown: $isDipped))
            }

            controls(close)
                .frame(width: whole.width, alignment: .topLeading)
                .opacity(isPage ? 1 : 0)
                .animation(Feel.fade, value: isPage)
                .allowsHitTesting(isPage)
                .accessibilityHidden(!isPage)
        }
        .frame(width: frame.width, height: frame.height, alignment: .topLeading)
        .clipShape(outline)
        .scaleEffect(isDipped && !reduceMotion ? MotionTokens.Scales.press : 1)
        .animation(.spring(feel.move), value: isDipped)
        .offset(x: frame.minX, y: frame.minY)
        .accessibilityElement(children: .contain)
        .accessibilityAddTraits(isPage ? .isModal : [])
        .accessibilityAction(.escape) { close() }
    }

    /// Sits inside the cover's bottom edge on the card, and just under it on the page.
    private func placedTitle(onCover: Bool, cover: CGFloat, isPage: Bool) -> some View {
        title(onCover)
            .fixedSize()
            .padding(20)
            .alignmentGuide(.top) { isPage ? $0[.top] : $0[.bottom] }
            .frame(height: 0, alignment: .top)
            .offset(y: cover)
    }
}

/// Tells its owner when a finger is down. The owner does the dipping.
private struct ReportsPress: ButtonStyle {
    @Binding var isDown: Bool

    func makeBody(configuration: Configuration) -> some View {
        configuration.label.onChange(of: configuration.isPressed) { _, down in isDown = down }
    }
}
