import SwiftUI

/// Recipe: row-enter-exit. A new row makes room and fades in. A removed one fades out faster while the
/// rest close the gap.
///
///     ForEach(items) { Row($0).transition(.feelRow) }
///     withAnimation(.spring(feel.move)) { items.insert(new, at: 0) }
///     withAnimation(.spring(feel.leave)) { items.removeAll { $0.id == id } }
public struct RowTransition: Transition {
    public init() {}

    public func body(content: Content, phase: TransitionPhase) -> some View {
        content.modifier(RowPhase(phase: phase))
    }

    private struct RowPhase: ViewModifier {
        let phase: TransitionPhase
        @Environment(\.accessibilityReduceMotion) private var reduceMotion

        func body(content: Content) -> some View {
            content
                .scaleEffect(phase.isIdentity || reduceMotion ? 1 : MotionTokens.Scales.enter)
                .animation(Feel.fade) { $0.opacity(phase.isIdentity ? 1 : 0) }
        }
    }
}

extension Transition where Self == RowTransition {
    public static var feelRow: RowTransition { RowTransition() }
}

/// One button behind a row.
public struct SwipeAction {
    let title: String
    let symbol: String
    let tint: Color
    let isDestructive: Bool
    let action: () -> Void

    public init(_ title: String, symbol: String, tint: Color, isDestructive: Bool = false, action: @escaping () -> Void) {
        self.title = title
        self.symbol = symbol
        self.tint = tint
        self.isDestructive = isDestructive
        self.action = action
    }
}

/// Recipe: swipe-actions. The row follows the finger and shows its buttons. Pull past the line, feel it,
/// and letting go runs the last one. Pull back before letting go and nothing happens.
///
/// A destructive one leaves with the row. If the row is still there afterwards, because you asked first or
/// it failed, the row comes back.
///
/// VoiceOver gets every action by name, with no swiping.
public struct SwipeRow<Row: View>: View {
    private let actions: [SwipeAction]
    private let row: Row

    @Environment(\.feel) private var feel
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.layoutDirection) private var direction
    /// How far the row has been pulled towards its start edge. 0 is closed.
    @State private var mover = Mover()
    @State private var width: CGFloat = 0
    @State private var grabbedAt: CGFloat?
    @State private var isPastLine = false
    @State private var crossings = 0
    @State private var returning: Task<Void, Never>?
    @GestureState private var isTouching = false

    /// The last action sits at the edge, and it is the one a full swipe runs.
    public init(actions: [SwipeAction], @ViewBuilder row: () -> Row) {
        self.actions = actions
        self.row = row()
    }

    private var openAt: CGFloat { CGFloat(actions.count) * 76 }
    private var line: CGFloat { max(width * 0.6, openAt + 40) }

    public var body: some View {
        row
            .contentShape(.rect)
            .allowsHitTesting(mover.rest == 0)
            .modifier(Slid(mover: mover))
            .background(alignment: .trailing) { buttons }
            .onGeometryChange(for: CGFloat.self, of: \.size.width) { width = $0 }
            .clipped()
            .contentShape(.rect)
            // Ahead of the row's own buttons, so a swipe that starts on one never taps it.
            .highPriorityGesture(drag, including: actions.isEmpty ? .subviews : .all)
            .haptic(.press, trigger: crossings)
            .onChange(of: isTouching) { _, touching in
                if !touching, grabbedAt != nil { letGo(speed: 0, isCancelled: true) }
            }
            .accessibilityElement(children: .combine)
            .accessibilityActions {
                ForEach(actions.indices, id: \.self) { Button(actions[$0].title, action: actions[$0].action) }
            }
    }

    private struct Slid: ViewModifier {
        let mover: Mover

        func body(content: Content) -> some View {
            // SwiftUI mirrors this by itself in a right to left layout.
            Moving(mover: mover) { pull in content.offset(x: -pull) }
        }
    }

    private var buttons: some View {
        Moving(mover: mover) { pull in
            HStack(spacing: 0) {
                ForEach(actions.indices, id: \.self) { index in
                    let item = actions[index]
                    let isLast = index == actions.count - 1
                    let share = max(pull, 0) / CGFloat(max(actions.count, 1))
                    Button {
                        close()
                        item.action()
                    } label: {
                        VStack(spacing: 4) {
                            Image(systemName: item.symbol)
                            Text(item.title).font(.caption2.weight(.semibold)).lineLimit(1).fixedSize()
                        }
                        .foregroundStyle(.white)
                        .frame(maxHeight: .infinity)
                        .frame(width: isPastLine ? (isLast ? max(pull, 0) : 0) : share)
                        .background(item.tint)
                        .clipped()
                    }
                    .buttonStyle(.plain)
                }
            }
            .animation(reduceMotion ? nil : .spring(feel.move), value: isPastLine)
        }
        .accessibilityHidden(true)
    }

    private var drag: some Gesture {
        DragGesture(minimumDistance: 16, coordinateSpace: .global)
            .updating($isTouching) { _, touching, _ in touching = true }
            .onChanged { finger in
                let sign: CGFloat = direction == .rightToLeft ? 1 : -1
                let moved = finger.translation.width * sign
                if grabbedAt == nil {
                    // Mostly up or down means the person is scrolling.
                    guard abs(finger.translation.width) > abs(finger.translation.height) else { return }
                    returning?.cancel()
                    grabbedAt = mover.grab() - moved
                }
                guard let grabbedAt else { return }
                let pull = grabbedAt + moved
                mover.hold(pull < 0 ? DragRule.resisted(pull, room: 76) : min(pull, width))
                let isPast = pull >= line
                if isPast != isPastLine {
                    isPastLine = isPast
                    if isPast { crossings += 1 }
                }
            }
            .onEnded { finger in
                letGo(speed: finger.velocity.width * (direction == .rightToLeft ? 1 : -1), isCancelled: false)
            }
    }

    private func letGo(speed: CGFloat, isCancelled: Bool) {
        guard grabbedAt != nil else { return }
        grabbedAt = nil
        if isPastLine, !isCancelled, let last = actions.last {
            if last.isDestructive {
                // The button keeps the whole row until the row is gone.
                settle(to: width, speed: speed, spring: feel.leave)
                comeBack()
            } else {
                isPastLine = false
                settle(to: 0, speed: speed, spring: feel.leave)
            }
            last.action()
            return
        }
        isPastLine = false
        let isOpening = DragRule.projected(mover.rest, speed: speed) >= openAt / 2
        settle(to: isOpening ? openAt : 0, speed: speed, spring: isOpening ? feel.move : feel.leave)
    }

    /// Does nothing when the action took the row away, or a finger has it again.
    private func comeBack() {
        returning?.cancel()
        returning = Task { @MainActor in
            try? await Task.sleep(for: .seconds(MotionTokens.Durations.turn))
            guard !Task.isCancelled, grabbedAt == nil, mover.rest == width || mover.glide != nil else { return }
            isPastLine = false
            settle(to: 0, speed: nil, spring: feel.move)
        }
    }

    private func close() { settle(to: 0, speed: nil, spring: feel.leave) }

    private func settle(to place: CGFloat, speed: CGFloat?, spring: Spring) {
        if reduceMotion { mover.hold(place) } else { mover.go(to: place, speed: speed, spring: spring) }
    }
}

/// Recipe: reorder. Hold a row and it lifts into your hand. The others step aside with a tick each,
/// and it lands where you let go.
///
/// Rows share one height. VoiceOver moves a row with "Move up" and "Move down".
public struct ReorderList<Item: Identifiable, Row: View>: View {
    @Binding private var items: [Item]
    private let rowHeight: CGFloat
    private let spacing: CGFloat
    private let row: (Item) -> Row

    @Environment(\.feel) private var feel
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var held: Item.ID?
    /// Keeps the row on top until it has landed.
    @State private var top: Item.ID?
    @State private var y: CGFloat = 0
    @State private var startY: CGFloat = 0
    @State private var lifts = 0
    @State private var steps = 0
    @State private var landings = 0

    public init(
        _ items: Binding<[Item]>, rowHeight: CGFloat, spacing: CGFloat = 8, @ViewBuilder row: @escaping (Item) -> Row
    ) {
        _items = items
        self.rowHeight = rowHeight
        self.spacing = spacing
        self.row = row
    }

    private var step: CGFloat { rowHeight + spacing }

    public var body: some View {
        ZStack(alignment: .top) {
            ForEach(Array(items.enumerated()), id: \.element.id) { index, item in
                let isHeld = held == item.id
                row(item)
                    .frame(maxWidth: .infinity, minHeight: rowHeight, maxHeight: rowHeight)
                    .contentShape(.rect)
                    .scaleEffect(isHeld && !reduceMotion ? MotionTokens.Scales.lift : 1)
                    .shadow(color: .black.opacity(isHeld ? 0.22 : 0), radius: 16, y: 8)
                    .animation(.spring(feel.move), value: isHeld)
                    .offset(y: isHeld ? y : CGFloat(index) * step)
                    .animation(isHeld || reduceMotion ? nil : .spring(top == item.id ? feel.settle : feel.move), value: index)
                    .zIndex(top == item.id ? 1 : 0)
                    .modifier(LiftGesture(onMove: { lift(item, by: $0) }, onDrop: { drop(item.id) }))
                    .accessibilityElement(children: .combine)
                    .accessibilityActions {
                        if index > 0 { Button("Move up") { move(item.id, to: index - 1) } }
                        if index < items.count - 1 { Button("Move down") { move(item.id, to: index + 1) } }
                    }
            }
        }
        .frame(height: max(CGFloat(items.count) * step - spacing, 0), alignment: .top)
        .haptic(.press, trigger: lifts)
        .haptic(.pick, trigger: steps)
        .haptic(.land, trigger: landings)
        // The row in the hand was taken away by someone else.
        .onChange(of: items.map(\.id)) { _, ids in
            if let held, !ids.contains(held) { self.held = nil }
            if let top, !ids.contains(top) { self.top = nil }
        }
    }

    private func lift(_ item: Item, by moved: CGFloat) {
        if held == nil, let index = items.firstIndex(where: { $0.id == item.id }) {
            startY = CGFloat(index) * step
            held = item.id
            top = item.id
            lifts += 1
        }
        guard held == item.id else { return }
        y = startY + moved
        move(item.id, to: DragRule.slot(y: y, step: step, count: items.count))
    }

    private func move(_ id: Item.ID, to new: Int) {
        guard let old = items.firstIndex(where: { $0.id == id }), old != new else { return }
        steps += 1
        // One change, so a binding that saves never sees the row missing.
        var next = items
        next.insert(next.remove(at: old), at: new)
        items = next
    }

    /// Only the finger that holds the row can drop it.
    private func drop(_ id: Item.ID) {
        guard held == id else { return }
        landings += 1
        withAnimation(reduceMotion ? nil : .spring(feel.settle), completionCriteria: .logicallyComplete) {
            held = nil
        } completion: {
            if held == nil, top == id { top = nil }
        }
    }
}

/// Each row keeps its own touch, so a second finger on another row changes nothing.
private struct LiftGesture: ViewModifier {
    let onMove: (CGFloat) -> Void
    let onDrop: () -> Void
    @GestureState private var isTouching = false

    func body(content: Content) -> some View {
        content
            .gesture(
                LongPressGesture(minimumDuration: MotionTokens.Durations.hold)
                    .sequenced(before: DragGesture(minimumDistance: 0, coordinateSpace: .global))
                    .updating($isTouching) { value, touching, _ in
                        if case .second = value { touching = true }
                    }
                    .onChanged { value in
                        if case .second(true, let finger) = value { onMove(finger?.translation.height ?? 0) }
                    }
                    .onEnded { _ in onDrop() }
            )
            // A cancelled touch never reaches `onEnded`.
            .onChange(of: isTouching) { _, touching in
                if !touching { onDrop() }
            }
    }
}

/// Recipe: skeleton-to-content. Grey shapes breathe while you wait, then the real thing rises through them.
///
/// Give both the same size, so nothing jumps.
public struct SkeletonToContent<Skeleton: View, Loaded: View>: View {
    private let isLoading: Bool
    private let skeleton: Skeleton
    private let loaded: Loaded

    @Environment(\.feel) private var feel
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var isBreathing = false

    public init(isLoading: Bool, @ViewBuilder skeleton: () -> Skeleton, @ViewBuilder content: () -> Loaded) {
        self.isLoading = isLoading
        self.skeleton = skeleton()
        loaded = content()
    }

    public var body: some View {
        ZStack(alignment: .topLeading) {
            if isLoading {
                skeleton
                    // Slow and only in opacity, so it is safe with Reduce Motion on.
                    .opacity(isBreathing ? 0.45 : 1)
                    .animation(
                        .easeInOut(duration: MotionTokens.Durations.turn).repeatForever(autoreverses: true), value: isBreathing
                    )
                    .onAppear { isBreathing = true }
                    .onDisappear { isBreathing = false }
                    .accessibilityElement()
                    .accessibilityLabel("Loading")
                    .transition(.opacity.animation(Feel.fade))
            } else {
                loaded.transition(
                    reduceMotion
                        ? .opacity.animation(Feel.fade)
                        : .offset(y: MotionTokens.Distances.riseSmall).animation(.spring(feel.move))
                            .combined(with: .opacity.animation(Feel.fade))
                )
            }
        }
        .animation(.spring(feel.move), value: isLoading)
    }
}

/// Recipe: staggered-reveal. New items arrive one after another, top first.
///
/// Pass each new item's place among the new ones. Nil means it is not new, so it does not move.
/// Items past the fifth arrive with the fifth, so a long list is never slow.
struct StaggeredReveal: ViewModifier {
    let index: Int?
    @Environment(\.feel) private var feel
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var hasArrived = false

    func body(content: Content) -> some View {
        let isShown = hasArrived || index == nil
        let wait = reduceMotion ? 0 : DragRule.wait(index: index ?? 0)
        content
            .opacity(isShown ? 1 : 0)
            .animation(Feel.fade.delay(wait), value: hasArrived)
            .offset(y: isShown || reduceMotion ? 0 : MotionTokens.Distances.rise)
            .animation(.spring(feel.move).delay(wait), value: hasArrived)
            .onAppear { hasArrived = true }
    }
}

extension View {
    /// Recipe: staggered-reveal. `index` is this item's place among the new ones, or nil if it is not new.
    public func staggeredReveal(_ index: Int?) -> some View { modifier(StaggeredReveal(index: index)) }
}
