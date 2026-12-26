import SwiftUI

/// How the whole app moves. Set it once near the top with `.feel(.calm)` and every recipe follows.
public enum Feel: String, CaseIterable, Sendable {
    case calm, snappy, playful

    /// For things that travel, such as a card, a sheet or a row.
    public var move: Spring {
        switch self {
        case .calm: MotionTokens.Springs.calm
        case .snappy: MotionTokens.Springs.snappy
        // The full playful bounce throws anything large past its place, so large things get a smaller one.
        case .playful: MotionTokens.Springs.lively
        }
    }

    /// For small things that say "that worked", such as a heart or a tick.
    public var pop: Spring {
        switch self {
        case .calm: MotionTokens.Springs.calm
        case .snappy, .playful: MotionTokens.Springs.playful
        }
    }

    /// For something let go that should settle back quietly.
    public var settle: Spring {
        self == .playful ? MotionTokens.Springs.lively : MotionTokens.Springs.calm
    }

    /// For anything leaving or going home. The same in every feel: out is faster than in, with no bounce.
    public var leave: Spring { MotionTokens.Springs.return }

    /// How strongly a control that cannot be used is drawn.
    static let disabled = 0.4

    /// Opacity never rides a spring. Every fade uses this, and so does Reduce Motion.
    public static let fade = Animation.timingCurve(
        MotionTokens.Easings.fade.0, MotionTokens.Easings.fade.1,
        MotionTokens.Easings.fade.2, MotionTokens.Easings.fade.3,
        duration: MotionTokens.Durations.fade
    )
}

private struct FeelKey: EnvironmentKey {
    static let defaultValue = Feel.snappy
}

extension EnvironmentValues {
    public var feel: Feel {
        get { self[FeelKey.self] }
        set { self[FeelKey.self] = newValue }
    }
}

extension View {
    /// Sets the feel for every recipe inside this view.
    public func feel(_ feel: Feel) -> some View { environment(\.feel, feel) }
}

/// The five things a hand can be told.
public enum Haptic: Sendable {
    /// A small push. Something was pressed and it counted.
    case press
    /// A soft arrival. Something reached its place.
    case land
    /// A light tick. A choice changed.
    case pick
    /// It worked, and it mattered. Keep it for big moments.
    case success
    /// It did not work.
    case error

    public var feedback: SensoryFeedback {
        switch self {
        case .press: .impact(weight: .light)
        case .land: .impact(flexibility: .soft)
        case .pick: .selection
        case .success: .success
        case .error: .error
        }
    }
}

extension View {
    /// Plays the haptic each time `trigger` changes.
    public func haptic(_ haptic: Haptic, trigger: some Equatable) -> some View {
        sensoryFeedback(haptic.feedback, trigger: trigger)
    }
}

extension Double {
    func clamped(_ low: Double, _ high: Double) -> Double { min(max(self, low), high) }
}

extension CGFloat {
    func clamped(_ low: CGFloat, _ high: CGFloat) -> CGFloat { Swift.min(Swift.max(self, low), high) }
}
