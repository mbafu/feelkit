import SwiftUI

/// Recipe: toggle. The knob stretches towards where it is going while a finger is down, then slides.
/// It rides the move spring and never the pop one, because a big bounce would push it out of its track.
///
///     Toggle("Quiet hours", isOn: $isQuiet).toggleStyle(.feel)
public struct FeelToggleStyle: ToggleStyle {
    private let knob: Color

    /// `knob` is its colour while on. Change it when your tint is close to white.
    public init(knob: Color = .white) { self.knob = knob }

    public func makeBody(configuration: Configuration) -> some View {
        FeelToggle(configuration: configuration, knob: knob)
    }
}

extension ToggleStyle where Self == FeelToggleStyle {
    public static var feel: FeelToggleStyle { FeelToggleStyle() }
    public static func feel(knob: Color) -> FeelToggleStyle { FeelToggleStyle(knob: knob) }
}

private struct FeelToggle: View {
    let configuration: ToggleStyle.Configuration
    let knob: Color
    @State private var taps = 0

    var body: some View {
        Button {
            configuration.isOn.toggle()
            taps += 1
        } label: {
            HStack(spacing: 12) {
                configuration.label.frame(maxWidth: .infinity, alignment: .leading)
            }
        }
        .buttonStyle(TrackStyle(isOn: configuration.isOn, knob: knob))
        // Follows taps, not the value, so a change from the server stays silent.
        .haptic(.pick, trigger: taps)
        .accessibilityRepresentation {
            Toggle(isOn: configuration.$isOn) { configuration.label }
        }
    }
}

private struct TrackStyle: ButtonStyle {
    let isOn: Bool
    let knob: Color
    @Environment(\.isEnabled) private var isEnabled

    func makeBody(configuration: Configuration) -> some View {
        HStack(spacing: 12) {
            configuration.label
            Track(isOn: isOn, isDown: configuration.isPressed, colour: knob)
        }
        .opacity(isEnabled ? 1 : Feel.disabled)
        .contentShape(.rect)
    }
}

private struct Track: View {
    let isOn: Bool
    let isDown: Bool
    let colour: Color
    @Environment(\.feel) private var feel
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    private let size = CGSize(width: 52, height: 32)
    private let inset: CGFloat = 3

    var body: some View {
        let knob = size.height - inset * 2
        let width = isDown && !reduceMotion ? knob + 6 : knob
        ZStack(alignment: .leading) {
            Capsule().fill(.quaternary)
            Capsule().fill(.tint).opacity(isOn ? 1 : 0).animation(Feel.fade, value: isOn)
            Capsule()
                .fill(.white)
                .overlay { Capsule().fill(colour).opacity(isOn ? 1 : 0).animation(Feel.fade, value: isOn) }
                .shadow(color: .black.opacity(0.18), radius: 2, y: 1)
                .frame(width: width, height: knob)
                .offset(x: isOn ? size.width - inset - width : inset)
                .animation(reduceMotion ? nil : .spring(feel.move), value: isOn)
                .animation(reduceMotion ? nil : .spring(feel.move), value: isDown)
        }
        .frame(width: size.width, height: size.height)
    }
}
