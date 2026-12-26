import SwiftUI

/// Recipe: pull-to-refresh. A ring draws closed as you pull and ticks when it is far enough. Let go and
/// the page rests while the ring turns, then goes home, and only then does anything new arrive.
///
/// Needs iOS 18. Before that it uses Apple's own `refreshable`, with Apple's own look.
public struct PullToRefresh<Content: View>: View {
    private let load: () async -> (() -> Void)?
    private let content: Content

    /// Fetch, then hand back the change to make once the page is home. Hand back nil when there is
    /// nothing new, or when it failed. Show your own message for a failure.
    public init(load: @escaping () async -> (() -> Void)?, @ViewBuilder content: () -> Content) {
        self.load = load
        self.content = content()
    }

    public var body: some View {
        if #available(iOS 18.0, macOS 15.0, *) {
            RingRefresh(load: load, content: content)
        } else {
            ScrollView { content }
                .refreshable {
                    let arrive = await load()
                    arrive?()
                }
        }
    }
}

@available(iOS 18.0, macOS 15.0, *)
private struct RingRefresh<Content: View>: View {
    let load: () async -> (() -> Void)?
    let content: Content

    @Environment(\.feel) private var feel
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    /// How far the system has stretched the page. Its own resistance is already in it.
    @State private var native: CGFloat = 0
    /// True while this view, not the system, decides where a stretched page sits.
    @State private var isTaken = false
    @State private var grab: CGFloat = 0
    /// The page sits at `page + finger`. The finger's part is never animated while it is down.
    @State private var finger: CGFloat = 0
    @State private var page: CGFloat = 0
    @State private var isTouching = false
    @State private var isLoading = false
    @State private var isBusy = false
    @State private var isRingShown = true
    @State private var isPageShown = true
    @State private var head: CGFloat = 0
    @State private var tail: CGFloat = 0
    @State private var hasLanded = false
    @State private var landings = 0

    var body: some View {
        ScrollView {
            content
                .opacity(isPageShown ? 1 : 0)
                // Three offsets, so moving one never cuts another short.
                .offset(y: page)
                .offset(y: finger)
                .offset(y: isTaken ? -native : 0)
        }
        .overlay(alignment: .top) {
            RefreshRing(head: head, tail: tail, isBusy: isBusy)
                .opacity(isRingShown ? min(1, head * 3) : 0)
                // Half way down the gap the pull has opened.
                .offset(y: page / 2)
                .offset(y: finger / 2 - 16)
                .allowsHitTesting(false)
                .accessibilityHidden(true)
        }
        .onScrollGeometryChange(for: CGFloat.self) { scroll in
            max(0, -(scroll.contentOffset.y + scroll.contentInsets.top))
        } action: { _, stretch in
            native = stretch
            if isTouching {
                follow()
            } else if stretch == 0 {
                isTaken = false
            }
        }
        .onScrollPhaseChange { _, phase in
            let isDown = phase == .tracking || phase == .interacting
            if isDown, !isTouching { touch() }
            if !isDown, isTouching { letGo() }
        }
        .haptic(.land, trigger: landings)
        .accessibilityAction(named: "Refresh") { startLoading() }
    }

    private func touch() {
        isTouching = true
        hasLanded = false
        // Caught while the system is still settling: count from here, so nothing jumps.
        grab = isTaken ? native : 0
        isTaken = true
        if !isLoading {
            isBusy = false
            isRingShown = true
            tail = 0
        }
        follow()
    }

    private func follow() {
        finger = max(0, native - grab)
        guard !isLoading else { return }
        // The ring waits for the first third, until there is room to draw it.
        let start = MotionTokens.Distances.pull / 3
        head = ((finger - start) / (MotionTokens.Distances.pull - start)).clamped(0, 1)
        if head == 1, !hasLanded {
            hasLanded = true
            landings += 1
        }
    }

    private func letGo() {
        isTouching = false
        // A tap or a normal scroll: leave the system's own bounce alone.
        if native == 0 { isTaken = false }
        guard finger > 0 else { return rest() }
        if isLoading {
            withAnimation(reduceMotion ? nil : .spring(feel.leave)) { finger = 0 }
        } else if finger >= MotionTokens.Distances.pull {
            startLoading()
        } else {
            goHome(wasLoading: false)
        }
    }

    private func startLoading() {
        guard !isLoading else { return }
        isLoading = true
        isRingShown = true
        head = 1
        // A small thing in a short drop, so it can take the bigger bounce.
        withAnimation(reduceMotion ? nil : .spring(feel.pop)) {
            page = MotionTokens.Distances.pull
            finger = 0
        }
        if !reduceMotion {
            withAnimation(.spring(feel.move)) { tail = 0.35 }
        }
        isBusy = true

        Task { @MainActor in
            // The ring shows for one full turn at least, so a quick load does not flash.
            let least = Task { try? await Task.sleep(for: .seconds(MotionTokens.Durations.turn)) }
            let arrive = await load()
            await least.value
            isLoading = false
            goHome(wasLoading: true, then: arrive)
        }
    }

    /// The same for news, no news and a failure. `arrive` still runs if the page is caught on its way.
    private func goHome(wasLoading: Bool, then arrive: (() -> Void)? = nil) {
        if reduceMotion, !wasLoading {
            // Nothing was loaded, so there is nothing to fade in.
            finger = 0
            rest()
            return
        }
        if reduceMotion {
            withAnimation(Feel.fade, completionCriteria: .logicallyComplete) {
                isRingShown = false
                isPageShown = false
            } completion: {
                page = 0
                if !isTouching { finger = 0 }
                arrive?()
                rest()
                withAnimation(Feel.fade) { isPageShown = true }
            }
            return
        }
        if wasLoading {
            withAnimation(Feel.fade) { isRingShown = false }
        }
        withAnimation(.spring(feel.leave), completionCriteria: .logicallyComplete) {
            page = 0
            if !isTouching { finger = 0 }
            if !wasLoading { head = 0 }
        } completion: {
            arrive?()
            rest()
        }
    }

    /// Stops the ring once it is out of sight, unless a new pull has begun.
    private func rest() {
        guard !isTouching, !isLoading else { return }
        isBusy = false
        head = 0
        tail = 0
    }
}

private struct RefreshRing: View {
    let head: CGFloat
    let tail: CGFloat
    let isBusy: Bool
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    var body: some View {
        let isTurning = isBusy && !reduceMotion
        let isPulsing = isBusy && reduceMotion
        let turn = MotionTokens.Durations.turn
        ZStack {
            Circle().stroke(.quaternary, lineWidth: 3)
            Circle()
                .trim(from: tail, to: head)
                .stroke(.primary, style: StrokeStyle(lineWidth: 3, lineCap: .round))
                .rotationEffect(.degrees(-90))
        }
        .frame(width: 28, height: 28)
        .rotationEffect(.degrees(isTurning ? 360 : 0))
        .animation(isTurning ? .linear(duration: turn).repeatForever(autoreverses: false) : nil, value: isTurning)
        .opacity(isPulsing ? 0.35 : 1)
        .animation(isPulsing ? .easeInOut(duration: turn / 2).repeatForever(autoreverses: true) : nil, value: isPulsing)
        .frame(width: 32, height: 32)
    }
}
