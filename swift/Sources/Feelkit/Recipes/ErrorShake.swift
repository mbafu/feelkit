import SwiftUI

extension View {
    /// Recipe: error-shake. Shakes the field that is wrong, with the error haptic, each time `trigger` changes.
    /// It is a spring at home that is given a push, so a second push part way through starts from where it is.
    ///
    /// Always say what went wrong in words as well. A shake on its own explains nothing.
    public func errorShake(trigger: some Equatable) -> some View {
        modifier(ErrorShake(trigger: trigger))
    }
}

private struct ErrorShake<Trigger: Equatable>: ViewModifier {
    let trigger: Trigger
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var mover = Mover()
    @State private var isDimmed = false

    func body(content: Content) -> some View {
        content
            .moving(x: mover)
            .opacity(isDimmed ? 0.4 : 1)
            .haptic(.error, trigger: trigger)
            .onChange(of: trigger) {
                if reduceMotion {
                    withAnimation(Feel.fade, completionCriteria: .logicallyComplete) {
                        isDimmed = true
                    } completion: {
                        withAnimation(Feel.fade) { isDimmed = false }
                    }
                } else {
                    mover.go(to: 0, speed: MotionTokens.Kicks.shake, spring: MotionTokens.Springs.shake)
                }
            }
    }
}
