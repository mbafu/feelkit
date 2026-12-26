import SwiftUI

extension View {
    /// Recipe: sheet-drag-dismiss. A sheet that follows the finger, rests at your stops and leaves
    /// at the speed you let go. It can be caught at any moment, even while it is closing.
    ///
    /// - Parameter stops: how much of the sheet shows at each resting place, from 0 to 1.
    ///   It opens at the first one. The content sets the full height.
    ///
    /// Drag works from anywhere on the sheet, so do not put a scrolling list inside it.
    public func dragSheet(
        isPresented: Binding<Bool>, stops: [CGFloat] = [1], gap: CGFloat = 8,
        @ViewBuilder content: () -> some View
    ) -> some View {
        let content = content()
        return overlay {
            SheetHost(isPresented: isPresented, stops: stops.isEmpty ? [1] : stops, gap: gap, content: content)
        }
    }
}

private struct SheetHost<Content: View>: View {
    @Binding var isPresented: Bool
    let stops: [CGFloat]
    let gap: CGFloat
    let content: Content
    /// Stays true after the close is decided, until the sheet is out of sight.
    @State private var isShown = false

    var body: some View {
        ZStack {
            if isShown {
                OpenSheet(isPresented: $isPresented, isShown: $isShown, stops: stops, gap: gap, content: content)
            }
        }
        .onChange(of: isPresented, initial: true) { _, isUp in
            if isUp { isShown = true }
        }
    }
}

private struct OpenSheet<Content: View>: View {
    @Binding var isPresented: Bool
    @Binding var isShown: Bool
    let stops: [CGFloat]
    let gap: CGFloat
    let content: Content

    @Environment(\.feel) private var feel
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    /// How far down the sheet is. 0 is fully open.
    @State private var mover = Mover()
    @State private var height: CGFloat = 0
    /// The strip under the sheet, by the home indicator. Closed means past that too. Nil until measured.
    @State private var inset: CGFloat?
    /// The pull the sheet had when the finger picked it up, less what the finger had already moved.
    @State private var grabbedAt: CGFloat?
    /// Goes back to false by itself, even when a call or an alert cancels the touch.
    @GestureState private var isTouching = false
    @State private var isClosing = false
    /// It was on its way out when the finger landed on it.
    @State private var wasLeaving = false
    @State private var isVisible = false
    @State private var picks = 0

    private var travel: CGFloat { height + gap + (inset ?? 0) }
    private var rests: [CGFloat] { stops.map { height * (1 - $0.clamped(0, 1)) } }

    var body: some View {
        ZStack(alignment: .bottom) {
            // The dim has no motion of its own. It reads where the sheet is.
            Moving(mover: mover) { y in
                Color.black
                    .opacity(0.46 * (travel > gap ? (1 - y / travel).clamped(0, 1) : 0))
                    .ignoresSafeArea()
                    .onTapGesture { isPresented = false }
            }
            // What is behind can be used as soon as the close is decided.
            .allowsHitTesting(!isClosing)
            .accessibilityHidden(true)

            content
                .frame(maxWidth: .infinity)
                .onGeometryChange(for: CGFloat.self, of: \.size.height) { measured($0) }
                .padding(.bottom, gap)
                .contentShape(.rect)
                .gesture(drag)
                .moving(y: mover)
                .accessibilityElement(children: .contain)
                .accessibilityAddTraits(.isModal)
                .accessibilityAction(.escape) { isPresented = false }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .bottom)
        .onGeometryChange(for: CGFloat.self, of: \.safeAreaInsets.bottom) { new in
            let isFirst = inset == nil
            inset = new
            if isFirst, height > 0 { begin() }
        }
        .opacity(isVisible ? 1 : 0)
        .haptic(.pick, trigger: picks)
        .onChange(of: isPresented) { _, isUp in
            // A sheet caught on its way out stays with the finger.
            if isUp { if grabbedAt == nil { open() } } else if !isClosing { close(speed: nil) }
        }
        .onChange(of: isTouching) { _, touching in
            // Without this a cancelled touch would leave the sheet hanging.
            if !touching, grabbedAt != nil { letGo(speed: 0) }
        }
    }

    private func measured(_ new: CGFloat) {
        let old = height
        height = new
        if old == 0 {
            if inset != nil { begin() }
        } else if grabbedAt == nil, !isClosing {
            // The content changed size. Resting places are shares of the height, so keep the same share.
            let share = new / old
            if let glide = mover.glide {
                mover.go(to: glide.to * share, spring: feel.move)
            } else {
                mover.hold(mover.rest * share)
            }
        }
    }

    private func begin() {
        mover.hold(travel)
        open()
    }

    private func open() {
        guard height > 0 else { return }
        isClosing = false
        if reduceMotion {
            mover.hold(rests[0])
            withAnimation(Feel.fade) { isVisible = true }
        } else {
            isVisible = true
            mover.go(to: rests[0], spring: feel.move)
        }
    }

    private func close(speed: CGFloat?) {
        isClosing = true
        if reduceMotion {
            withAnimation(Feel.fade, completionCriteria: .logicallyComplete) {
                isVisible = false
            } completion: {
                leave()
            }
        } else {
            // Snappy in every feel. A calm close leaves the sheet lingering at the bottom edge.
            mover.go(to: travel, speed: speed, spring: MotionTokens.Springs.snappy) {
                leave()
            }
        }
    }

    private func leave() {
        guard isClosing else { return }
        // The app said no to the close, so come back in.
        if isPresented { begin() } else { isShown = false }
    }

    private var drag: some Gesture {
        // Global, because the sheet's own space moves along with the finger.
        DragGesture(minimumDistance: mover.glide == nil ? MotionTokens.Drags.start : 0, coordinateSpace: .global)
            .updating($isTouching) { _, touching, _ in touching = true }
            .onChanged { finger in
                if grabbedAt == nil { grab(finger) }
                guard let grabbedAt else { return }
                // A tap on a sheet that is leaving is not a catch. A drag is.
                if wasLeaving, abs(finger.translation.height) >= MotionTokens.Drags.start {
                    wasLeaving = false
                    isClosing = false
                    isVisible = true
                    isPresented = true
                }
                let pull = grabbedAt + finger.translation.height
                mover.hold(pull < 0 ? DragRule.resisted(pull, room: travel) : pull)
            }
            .onEnded { finger in
                // Above the top the sheet moves slower than the finger does.
                let share = mover.rest < 0 ? MotionTokens.Drags.resist : 1
                letGo(speed: finger.velocity.height * share)
            }
    }

    /// Takes the sheet from exactly where it is on screen, moving or not.
    private func grab(_ finger: DragGesture.Value) {
        let now = mover.grab()
        wasLeaving = isClosing
        grabbedAt = (now < 0 ? DragRule.pull(shownAs: now, room: travel) : now) - finger.translation.height
    }

    private func letGo(speed: CGFloat) {
        guard grabbedAt != nil else { return }
        grabbedAt = nil
        // Closed by the app while the finger had it, or only touched on its way out.
        if isClosing { return close(speed: speed) }
        guard let stop = DragRule.sheetStop(y: mover.rest, speed: speed, stops: rests, travel: travel) else {
            picks += 1
            close(speed: speed)
            isPresented = false
            return
        }
        if reduceMotion {
            // Nothing travels once the finger is up: fade out here, fade in at rest.
            withAnimation(Feel.fade, completionCriteria: .logicallyComplete) {
                isVisible = false
            } completion: {
                guard !isClosing, grabbedAt == nil else { return }
                mover.hold(stop)
                withAnimation(Feel.fade) { isVisible = true }
            }
        } else {
            mover.go(to: stop, speed: speed, spring: feel.settle)
        }
    }
}
