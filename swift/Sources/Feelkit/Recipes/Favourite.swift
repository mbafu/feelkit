import SwiftUI

/// Recipe: favourite. The icon squeezes under the finger, then the filled one springs up from its centre.
/// Turning it off has no bounce. A second tap part way through turns the same springs round.
public struct Favourite: View {
    @Binding private var isOn: Bool
    private let name: String
    private let symbol: String
    @State private var taps = 0

    /// `name` is what is being saved, for VoiceOver. `symbol` needs a `.fill` version, as `heart` has.
    public init(_ name: String, isOn: Binding<Bool>, symbol: String = "heart") {
        self.name = name
        _isOn = isOn
        self.symbol = symbol
    }

    public var body: some View {
        Button {
            isOn.toggle()
            taps += 1
        } label: {
            Text(name)
        }
        .buttonStyle(FavouriteStyle(isOn: isOn, symbol: symbol))
        // Follows taps, not `isOn`, so a change from the server stays silent.
        .sensoryFeedback(trigger: taps) { _, _ in (isOn ? Haptic.press : .pick).feedback }
        .accessibilityRepresentation { Toggle("Favourite, \(name)", isOn: $isOn) }
    }
}

private struct FavouriteStyle: ButtonStyle {
    let isOn: Bool
    let symbol: String

    func makeBody(configuration: Configuration) -> some View {
        Face(isOn: isOn, isDown: configuration.isPressed, symbol: symbol)
    }

    private struct Face: View {
        let isOn: Bool
        let isDown: Bool
        let symbol: String
        @Environment(\.feel) private var feel
        @Environment(\.accessibilityReduceMotion) private var reduceMotion
        @Environment(\.isEnabled) private var isEnabled

        var body: some View {
            ZStack {
                Image(systemName: symbol)
                Image(systemName: "\(symbol).fill")
                    .animation(.spring(isOn ? feel.pop : feel.leave)) {
                        $0.scaleEffect(reduceMotion || isOn ? 1 : 0.001)
                    }
                    .animation(Feel.fade) { $0.opacity(reduceMotion && !isOn ? 0 : 1) }
            }
            .animation(.spring(isDown || isOn ? feel.move : feel.leave)) {
                $0.scaleEffect(isDown && !reduceMotion ? MotionTokens.Scales.squeeze : 1)
            }
            .opacity(isEnabled ? 1 : Feel.disabled)
            .frame(minWidth: 44, minHeight: 44)
            .contentShape(.rect)
        }
    }
}
