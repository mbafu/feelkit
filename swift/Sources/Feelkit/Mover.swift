import Observation
import SwiftUI

/// One spring, from the moment it starts. Its place and speed can be read at any time,
/// which is what lets a finger catch a thing while it is still moving.
struct Glide: Equatable {
    var from: CGFloat
    var to: CGFloat
    var speed: CGFloat
    var spring: Spring
    var began: Date

    func value(at now: Date) -> CGFloat {
        spring.value(fromValue: from, toValue: to, initialVelocity: speed, time: age(now))
    }

    func velocity(at now: Date) -> CGFloat {
        spring.velocity(fromValue: from, toValue: to, initialVelocity: speed, time: age(now))
    }

    func settles(within distance: Double) -> TimeInterval {
        spring.settlingDuration(fromValue: from, toValue: to, initialVelocity: speed, epsilon: distance)
    }

    private func age(_ now: Date) -> TimeInterval { max(0, now.timeIntervalSince(began)) }
}

/// Holds one moving number. SwiftUI only knows where an animation ends, not where it is on screen,
/// so anything a finger can catch is moved by this instead.
@MainActor @Observable
final class Mover {
    private(set) var rest: CGFloat = 0
    private(set) var glide: Glide?
    @ObservationIgnored private var ending: Task<Void, Never>?

    func value(at now: Date = .now) -> CGFloat { glide?.value(at: now) ?? rest }

    /// Puts it somewhere at once, and stops any spring.
    func hold(_ value: CGFloat) {
        ending?.cancel()
        glide = nil
        rest = value
    }

    /// Stops it exactly where it is on screen.
    @discardableResult
    func grab() -> CGFloat {
        let now = value()
        hold(now)
        return now
    }

    /// `speed` is in units a second. Leave it out to keep the speed it already has.
    func go(
        to target: CGFloat, speed: CGFloat? = nil, spring: Spring, within: Double = 0.5,
        then: (@MainActor () -> Void)? = nil
    ) {
        let now = Date.now
        let next = Glide(from: value(at: now), to: target, speed: speed ?? glide?.velocity(at: now) ?? 0, spring: spring, began: now)
        ending?.cancel()
        glide = next
        let wait = next.settles(within: within)
        ending = Task { [weak self] in
            try? await Task.sleep(for: .seconds(wait))
            guard !Task.isCancelled, let self else { return }
            rest = target
            glide = nil
            then?()
        }
    }
}

/// Redraws every frame while the mover is moving, and not at all when it is still.
struct Moving<Content: View>: View {
    let mover: Mover
    @ViewBuilder let content: (CGFloat) -> Content

    var body: some View {
        let rest = mover.rest
        let glide = mover.glide
        TimelineView(.animation(paused: glide == nil)) { frame in
            content(glide?.value(at: frame.date) ?? rest)
        }
    }
}

private struct MovedBy: ViewModifier {
    enum Way { case x, y, scale }
    let mover: Mover
    let way: Way

    func body(content: Content) -> some View {
        Moving(mover: mover) { value in
            content
                .scaleEffect(way == .scale ? 1 + value : 1)
                .offset(x: way == .x ? value : 0, y: way == .y ? value : 0)
        }
    }
}

extension View {
    func moving(x mover: Mover) -> some View { modifier(MovedBy(mover: mover, way: .x)) }
    func moving(y mover: Mover) -> some View { modifier(MovedBy(mover: mover, way: .y)) }
    /// The moving number is added to full size, so 0 is still.
    func movingScale(_ mover: Mover) -> some View { modifier(MovedBy(mover: mover, way: .scale)) }
}
