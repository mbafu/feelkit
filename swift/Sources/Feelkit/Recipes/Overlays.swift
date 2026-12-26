import SwiftUI

extension View {
    /// Recipe: modal. A small box that asks one thing. It grows the last bit into place as the screen dims,
    /// and leaves faster than it came. It is silent, because the button that opened it has already spoken.
    ///
    /// Tapping outside closes it only when `closesOutside` is true. Leave that off when there is something to lose.
    public func feelModal(
        isPresented: Binding<Bool>, closesOutside: Bool = true, @ViewBuilder content: () -> some View
    ) -> some View {
        modifier(ModalHost(isPresented: isPresented, closesOutside: closesOutside, box: content()))
    }

    /// Recipe: toast. One short line that drops in from the top, lands softly and leaves by itself.
    /// A finger can hold it there or flick it away. VoiceOver reads it out.
    ///
    /// Only for news that can be missed. An error that needs an answer belongs in a modal.
    public func toast(_ message: Binding<String?>) -> some View {
        modifier(ToastHost(message: message))
    }

    /// Recipe: popover. A small panel that grows out of the thing you tapped, from the corner nearest to it.
    ///
    /// `edge` is the side of this view the panel hangs from. Raise this view's `zIndex` if later views cover it.
    public func feelPopover(
        isPresented: Binding<Bool>, edge: VerticalEdge = .bottom, alignment: HorizontalAlignment = .leading,
        @ViewBuilder content: () -> some View
    ) -> some View {
        modifier(PopoverHost(isPresented: isPresented, edge: edge, alignment: alignment, panel: content()))
    }
}

/// In on a spring, out faster, and only a fade with Reduce Motion on.
private func grow(from scale: CGFloat, _ anchor: UnitPoint, _ feel: Feel, _ reduceMotion: Bool) -> AnyTransition {
    let fade = AnyTransition.opacity.animation(Feel.fade)
    guard !reduceMotion else { return fade }
    return .asymmetric(
        insertion: .scale(scale: scale, anchor: anchor).animation(.spring(feel.move)).combined(with: fade),
        removal: .scale(scale: scale, anchor: anchor).animation(.spring(feel.leave)).combined(with: fade)
    )
}

private struct ModalHost<Box: View>: ViewModifier {
    @Binding var isPresented: Bool
    let closesOutside: Bool
    let box: Box
    @Environment(\.feel) private var feel
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    func body(content: Content) -> some View {
        content
            .accessibilityHidden(isPresented)
            .overlay {
                ZStack {
                    if isPresented {
                        Color.black.opacity(0.46)
                            .ignoresSafeArea()
                            .onTapGesture { if closesOutside { isPresented = false } }
                            .accessibilityHidden(true)
                            .transition(.opacity.animation(Feel.fade))
                        box
                            .padding(24)
                            .accessibilityElement(children: .contain)
                            .accessibilityAddTraits(.isModal)
                            .accessibilityAction(.escape) { isPresented = false }
                            .transition(grow(from: MotionTokens.Scales.enter, .center, feel, reduceMotion))
                    }
                }
                .frame(maxWidth: .infinity, maxHeight: .infinity)
                // The transitions carry their own springs. This only lets them run.
                .animation(.spring(feel.move), value: isPresented)
                // On its way out it must not swallow the next tap.
                .allowsHitTesting(isPresented)
            }
    }
}

private struct PopoverHost<Panel: View>: ViewModifier {
    @Binding var isPresented: Bool
    let edge: VerticalEdge
    let alignment: HorizontalAlignment
    let panel: Panel
    @Environment(\.feel) private var feel
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    private var anchor: UnitPoint {
        let x: CGFloat = alignment == .leading ? 0 : alignment == .trailing ? 1 : 0.5
        return UnitPoint(x: x, y: edge == .bottom ? 0 : 1)
    }

    func body(content: Content) -> some View {
        content
            .overlay(alignment: Alignment(horizontal: alignment, vertical: edge == .bottom ? .bottom : .top)) {
                ZStack {
                    if isPresented {
                        OutsideTap { isPresented = false }
                        panel
                            .fixedSize()
                            .accessibilityElement(children: .contain)
                            .accessibilityAction(.escape) { isPresented = false }
                            .transition(grow(from: 0.6, anchor, feel, reduceMotion))
                    }
                }
                .animation(.spring(feel.move), value: isPresented)
                .allowsHitTesting(isPresented)
                // Puts the panel's near edge 8 points off this view's edge.
                .alignmentGuide(edge == .bottom ? .bottom : .top) { panel in
                    edge == .bottom ? panel[.top] - 8 : panel[.bottom] + 8
                }
            }
    }
}

/// Catches a tap anywhere else on the screen, without taking part in the layout.
struct OutsideTap: View {
    let action: () -> Void

    var body: some View {
        Color.clear
            .frame(width: 0, height: 0)
            .overlay {
                Color.clear.frame(width: 4000, height: 4000).contentShape(.rect).onTapGesture(perform: action)
            }
            .accessibilityHidden(true)
    }
}

private struct ToastHost: ViewModifier {
    @Binding var message: String?
    /// The words stay up while the toast leaves, after `message` has gone back to nil.
    @State private var shown = ""
    @State private var landings = 0
    @State private var pull: CGFloat = 0
    /// Goes back to false by itself, even when a call or an alert cancels the touch.
    @GestureState private var isHeld = false
    @Environment(\.feel) private var feel
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    func body(content: Content) -> some View {
        content.overlay(alignment: .top) {
            ZStack {
                if message != nil {
                    Text(shown)
                        .font(.subheadline.weight(.semibold))
                        .padding(.horizontal, 20)
                        .padding(.vertical, 14)
                        .background(.regularMaterial, in: .capsule)
                        .overlay(Capsule().strokeBorder(.quaternary))
                        .shadow(color: .black.opacity(0.12), radius: 12, y: 6)
                        .offset(y: pull)
                        .gesture(hold)
                        .padding(.horizontal, 20)
                        .padding(.top, 8)
                        .transition(slide)
                }
            }
            .animation(.spring(feel.move), value: message)
        }
        .haptic(.land, trigger: landings)
        .onChange(of: message, initial: true) { _, new in
            guard let new else { return }
            shown = new
            pull = 0
            landings += 1
            AccessibilityNotification.Announcement(new).post()
        }
        // However the touch ended, a toast that is staying goes back to its place.
        .onChange(of: isHeld) { _, held in
            guard !held, message != nil, pull != 0 else { return }
            withAnimation(reduceMotion ? nil : .spring(feel.settle)) { pull = 0 }
        }
        // A new message, or a finger, starts the wait again.
        .task(id: Wait(message: message, isHeld: isHeld)) {
            guard message != nil, !isHeld else { return }
            try? await Task.sleep(for: .seconds(MotionTokens.Durations.read))
            if !Task.isCancelled { message = nil }
        }
    }

    private struct Wait: Equatable {
        let message: String?
        let isHeld: Bool
    }

    private var slide: AnyTransition {
        let fade = AnyTransition.opacity.animation(Feel.fade)
        guard !reduceMotion else { return fade }
        let up = AnyTransition.offset(y: -96)
        return .asymmetric(
            insertion: up.animation(.spring(feel.move)).combined(with: fade),
            removal: up.animation(.spring(feel.leave)).combined(with: fade)
        )
    }

    private var hold: some Gesture {
        DragGesture(minimumDistance: 0, coordinateSpace: .global)
            .updating($isHeld) { _, held, _ in held = true }
            .onChanged { finger in
                let y = finger.translation.height
                pull = y < 0 ? y : DragRule.resisted(y, room: 48)
            }
            .onEnded { finger in
                if DragRule.projected(pull, speed: finger.velocity.height) < -MotionTokens.Distances.rise { message = nil }
            }
    }
}

/// Recipe: menu-morph. The button becomes the menu: one shape grows, its label fades out and the
/// choices fade in. Closing runs it back, faster.
///
/// The menu lies over whatever is next to it, so raise its `zIndex` if later views cover it.
public struct MenuMorph<Label: View, Menu: View>: View {
    @Binding private var isOpen: Bool
    private let alignment: Alignment
    private let label: Label
    private let menu: Menu

    @Environment(\.feel) private var feel
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var closedSize = CGSize.zero
    @State private var openSize = CGSize.zero
    @State private var taps = 0

    /// `alignment` is the corner of the button that stays still while the menu grows.
    public init(
        isOpen: Binding<Bool>, alignment: Alignment = .topLeading,
        @ViewBuilder label: () -> Label, @ViewBuilder menu: () -> Menu
    ) {
        _isOpen = isOpen
        self.alignment = alignment
        self.label = label()
        self.menu = menu()
    }

    public var body: some View {
        label
            .hidden()
            .onGeometryChange(for: CGSize.self, of: \.size) { closedSize = $0 }
            .overlay(alignment: alignment) {
                ZStack(alignment: alignment) {
                    if isOpen { OutsideTap { isOpen = false } }
                    shape
                }
            }
            .haptic(.press, trigger: taps)
    }

    private var shape: some View {
        let size = isOpen ? openSize : closedSize
        let outline = RoundedRectangle(cornerRadius: isOpen ? 24 : closedSize.height / 2, style: .continuous)
        let travel: Animation? = reduceMotion ? nil : .spring(isOpen ? feel.move : feel.leave)
        return ZStack(alignment: alignment) {
            Button {
                taps += 1
                isOpen = true
            } label: {
                label.contentShape(.rect)
            }
            .buttonStyle(.plain)
            .opacity(isOpen ? 0 : 1)
            .allowsHitTesting(!isOpen)
            .accessibilityHidden(isOpen)

            menu
                .fixedSize()
                .onGeometryChange(for: CGSize.self, of: \.size) { openSize = $0 }
                .opacity(isOpen ? 1 : 0)
                .allowsHitTesting(isOpen)
                .accessibilityElement(children: .contain)
                .accessibilityHidden(!isOpen)
                .accessibilityAction(.escape) { isOpen = false }
        }
        .animation(Feel.fade, value: isOpen)
        .frame(width: size.width, height: size.height, alignment: alignment)
        .background(.regularMaterial, in: outline)
        .clipShape(outline)
        .overlay(outline.strokeBorder(.quaternary))
        .animation(travel, value: isOpen)
    }
}
