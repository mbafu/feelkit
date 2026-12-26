import SwiftUI

/// Recipe: button-press. The button dips under the finger and the haptic plays when the tap counts,
/// not on finger down, so scrolling past a button stays silent.
///
///     Button("Save") { save() }.buttonStyle(.feel)
public struct FeelButtonStyle: PrimitiveButtonStyle {
    private let haptic: Haptic?

    public init(haptic: Haptic? = .press) { self.haptic = haptic }

    public func makeBody(configuration: Configuration) -> some View {
        PressButton(configuration: configuration, haptic: haptic)
    }
}

extension PrimitiveButtonStyle where Self == FeelButtonStyle {
    public static var feel: FeelButtonStyle { FeelButtonStyle() }
    /// Pass nil for a button that should be silent.
    public static func feel(haptic: Haptic?) -> FeelButtonStyle { FeelButtonStyle(haptic: haptic) }
}

private struct PressButton: View {
    let configuration: PrimitiveButtonStyle.Configuration
    let haptic: Haptic?
    @State private var taps = 0

    var body: some View {
        Button(role: configuration.role) {
            taps += 1
            configuration.trigger()
        } label: {
            configuration.label.contentShape(.rect)
        }
        .buttonStyle(DipStyle())
        .sensoryFeedback(trigger: taps) { _, _ in haptic?.feedback }
    }
}

struct DipStyle: ButtonStyle {
    var scale = MotionTokens.Scales.press

    func makeBody(configuration: Configuration) -> some View {
        Dip(label: configuration.label, isDown: configuration.isPressed, scale: scale)
    }

    private struct Dip<Label: View>: View {
        let label: Label
        let isDown: Bool
        let scale: CGFloat
        @Environment(\.feel) private var feel
        @Environment(\.accessibilityReduceMotion) private var reduceMotion
        @Environment(\.isEnabled) private var isEnabled

        var body: some View {
            label
                .opacity(isEnabled ? 1 : Feel.disabled)
                .scaleEffect(isDown && !reduceMotion ? scale : 1)
                .animation(.spring(feel.move), value: isDown)
                .opacity(isDown && reduceMotion ? 0.7 : 1)
                .animation(Feel.fade, value: isDown)
        }
    }
}
