import SwiftUI

/// Recipe: counter-ticker. Each digit rolls to its new figure, up when the number rises and down when it
/// falls. Only the digits that changed move.
///
/// Set the font and colour from outside, as for any text.
public struct CounterTicker: View {
    private let value: Double
    private let format: FloatingPointFormatStyle<Double>

    public init(_ value: Double, format: FloatingPointFormatStyle<Double> = .number) {
        self.value = value
        self.format = format
    }

    public init(_ value: Int) {
        self.init(Double(value), format: .number.precision(.fractionLength(0)))
    }

    public var body: some View {
        let text = value.formatted(format)
        // Counted from the right, so 99 to 100 keeps the ones over the ones.
        let characters = Array(Array(text).reversed().enumerated()).reversed()
        HStack(spacing: 0) {
            ForEach(Array(characters), id: \.offset) { _, character in
                if let digit = character.wholeNumberValue {
                    RollingDigit(digit: digit, number: value)
                } else {
                    Text(String(character))
                }
            }
        }
        .monospacedDigit()
        .accessibilityElement()
        .accessibilityLabel(text)
        .accessibilityAddTraits(.updatesFrequently)
        // Digits are read left to right in every language.
        .environment(\.layoutDirection, .leftToRight)
    }
}

private struct RollingDigit: View {
    let digit: Int
    let number: Double
    @Environment(\.feel) private var feel
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    /// Keeps counting past 9, so 9 to 0 is one step on and not nine steps back.
    @State private var place: Double

    init(digit: Int, number: Double) {
        self.digit = digit
        self.number = number
        _place = State(initialValue: Double(digit))
    }

    var body: some View {
        Text("0")
            .hidden()
            .overlay {
                if reduceMotion {
                    Text("\(digit)").id(digit).transition(.opacity)
                } else {
                    Wheel(place: place)
                }
            }
            .clipped()
            .animation(reduceMotion ? Feel.fade : nil, value: digit)
            .onChange(of: Reading(digit: digit, number: number)) { old, new in
                guard old.digit != new.digit else { return }
                let step = DragRule.roll(from: old.digit, to: new.digit, isRising: new.number >= old.number)
                withAnimation(.spring(feel.move)) { place += Double(step) }
            }
    }

    private struct Reading: Equatable {
        let digit: Int
        let number: Double
    }
}

private struct Wheel: View, Animatable {
    var place: Double

    var animatableData: Double {
        get { place }
        set { place = newValue }
    }

    var body: some View {
        GeometryReader { space in
            let near = Int(place.rounded())
            ForEach(-1...1, id: \.self) { step in
                let figure = near + step
                Text("\((figure % 10 + 10) % 10)")
                    .frame(width: space.size.width, height: space.size.height)
                    .offset(y: (CGFloat(figure) - place) * space.size.height)
            }
        }
    }
}

extension View {
    /// Recipe: number-pop. A small swell each time `trigger` changes, for a count or a badge.
    /// Pass a nil haptic for numbers that change without the person doing anything.
    public func numberPop(trigger: some Equatable, haptic: Haptic? = .press) -> some View {
        modifier(NumberPop(trigger: trigger, haptic: haptic))
    }
}

private struct NumberPop<Trigger: Equatable>: ViewModifier {
    let trigger: Trigger
    let haptic: Haptic?
    @Environment(\.feel) private var feel
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var mover = Mover()

    func body(content: Content) -> some View {
        content
            .movingScale(mover)
            .sensoryFeedback(trigger: trigger) { _, _ in haptic?.feedback }
            .onChange(of: trigger) {
                guard !reduceMotion else { return }
                mover.go(to: 0, speed: MotionTokens.Kicks.pop, spring: feel.pop, within: 0.001)
            }
    }
}

/// Recipe: text-swap. The old words lift away and the new ones rise into their place.
///
/// For a label that changes where it stands, such as "Copy" to "Copied". Set the font from outside.
public struct TextSwap: View {
    private let text: String
    @Environment(\.feel) private var feel
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    public init(_ text: String) { self.text = text }

    public var body: some View {
        ZStack {
            Text(text).id(text).transition(swap)
        }
        .animation(reduceMotion ? Feel.fade : .spring(feel.move), value: text)
        .accessibilityElement()
        .accessibilityLabel(text)
    }

    private var swap: AnyTransition {
        let fade = AnyTransition.opacity.animation(Feel.fade)
        guard !reduceMotion else { return fade }
        let far = MotionTokens.Distances.riseSmall
        return .asymmetric(
            insertion: .offset(y: far).animation(.spring(feel.move)).combined(with: fade),
            removal: .offset(y: -far).animation(.spring(feel.leave)).combined(with: fade)
        )
    }
}

/// Recipe: progress-ring. The ring fills to where the work is. When it closes, it swells once and lands.
public struct ProgressRing: View {
    private let progress: Double
    private let lineWidth: CGFloat
    @Environment(\.feel) private var feel
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var mover = Mover()
    @State private var landings = 0

    /// `progress` runs from 0 to 1.
    public init(_ progress: Double, lineWidth: CGFloat = 6) {
        self.progress = progress.isFinite ? progress.clamped(0, 1) : 0
        self.lineWidth = lineWidth
    }

    public var body: some View {
        ZStack {
            Circle().inset(by: lineWidth / 2).stroke(.quaternary, lineWidth: lineWidth)
            Circle().inset(by: lineWidth / 2)
                .trim(from: 0, to: progress)
                .stroke(.tint, style: StrokeStyle(lineWidth: lineWidth, lineCap: .round))
                // A round end shows as a dot even when nothing is drawn.
                .opacity(progress > 0 ? 1 : 0)
                .rotationEffect(.degrees(-90))
                .animation(reduceMotion ? Feel.fade : .spring(feel.move), value: progress)
        }
        .movingScale(mover)
        .haptic(.land, trigger: landings)
        .onChange(of: progress) { old, new in
            // Tenths added up fall just short of 1.
            guard new >= 0.999, old < 0.999 else { return }
            landings += 1
            if !reduceMotion {
                mover.go(to: 0, speed: MotionTokens.Kicks.pop / 2, spring: feel.pop, within: 0.001)
            }
        }
        .accessibilityElement()
        .accessibilityLabel("Progress")
        .accessibilityValue(progress.formatted(.percent.precision(.fractionLength(0))))
    }
}
