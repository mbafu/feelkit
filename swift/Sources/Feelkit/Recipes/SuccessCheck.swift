import SwiftUI

/// Recipe: success-check. An arc waits, closes into a ring, a tick draws, and the check fills with a pop.
/// Your words rise in under it.
///
/// Set `isDone` only when the work has really finished. Never from the tap, never from a timer,
/// never as a hopeful guess. If it is already true when this appears, the finished check is shown
/// with no motion and no haptic.
public struct SuccessCheck<Words: View>: View {
    private let isDone: Bool
    private let words: Words

    private enum Stage: Int, Comparable {
        case waiting, ringCloses, tickDraws, lands, wordsArrive, rest
        static func < (a: Stage, b: Stage) -> Bool { a.rawValue < b.rawValue }
    }

    @Environment(\.feel) private var feel
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var stage: Stage
    @State private var landings = 0
    @State private var isTurning = false

    public init(isDone: Bool, @ViewBuilder words: () -> Words) {
        self.isDone = isDone
        self.words = words()
        _stage = State(initialValue: isDone ? .rest : .waiting)
    }

    public var body: some View {
        VStack(spacing: 28) {
            ZStack {
                if !reduceMotion { sparks }
                badge
            }
            .frame(width: 126, height: 126)
            .accessibilityElement()
            .accessibilityLabel(stage == .waiting ? Text("Waiting") : Text("Done"))

            words
                .animation(.spring(feel.move)) {
                    $0.offset(y: reduceMotion || stage >= .wordsArrive ? 0 : MotionTokens.Distances.riseSmall)
                }
                .animation(Feel.fade) { $0.opacity(stage >= wordsStage ? 1 : 0) }
                .accessibilityHidden(stage == .waiting)
        }
        .haptic(.land, trigger: landings)
        .onChange(of: stage, initial: true) { _, new in isTurning = new != .rest }
        .onChange(of: landings) { AccessibilityNotification.Announcement(String(localized: "Done")).post() }
        // Leaving the screen cancels this, so no haptic arrives late.
        .task(id: isDone) { await play() }
    }

    /// With Reduce Motion the words come in with the check, not after it.
    private var wordsStage: Stage { reduceMotion ? .ringCloses : .wordsArrive }

    private func play() async {
        guard isDone else {
            stage = .waiting
            return
        }
        // Cut off part way and back again: go to the finished check, no replay.
        guard stage == .waiting else {
            stage = .rest
            return
        }
        if reduceMotion {
            withAnimation(Feel.fade, completionCriteria: .logicallyComplete) {
                stage = .rest
            } completion: {
                landings += 1
            }
            return
        }
        let beat = Duration.seconds(MotionTokens.Staggers.beat)
        do {
            stage = .ringCloses
            try await Task.sleep(for: beat)
            stage = .tickDraws
            try await Task.sleep(for: beat)
            stage = .lands
            landings += 1
            try await Task.sleep(for: beat)
            stage = .wordsArrive
            try await Task.sleep(for: beat)
            stage = .rest
        } catch {
            // Cancelled part way. The next run of this task settles the stage.
        }
    }

    // A drawn line cannot go past its end, so the ring and tick never take the pop spring.
    private var draw: Animation { .spring(feel.move) }

    private var badge: some View {
        ZStack {
            Circle().inset(by: 1.5).stroke(.quaternary, lineWidth: 3)

            Circle().inset(by: 1.5)
                .trim(from: 0, to: stage >= .ringCloses && !reduceMotion ? 1 : 0.35)
                .stroke(.primary, style: StrokeStyle(lineWidth: 3, lineCap: .round))
                .rotationEffect(.degrees(-90))
                .animation(draw, value: stage)
                // Turns while it waits. It keeps turning as it closes, because a full ring looks still.
                .rotationEffect(.degrees(isTurning && !reduceMotion ? 360 : 0))
                .animation(
                    reduceMotion || !isTurning ? nil : .linear(duration: MotionTokens.Durations.turn * 2).repeatForever(autoreverses: false),
                    value: isTurning
                )

            if !reduceMotion {
                Tick()
                    .trim(from: 0, to: stage >= .tickDraws ? 1 : 0)
                    .stroke(.primary, style: Tick.line)
                    .opacity(stage >= .tickDraws ? 1 : 0)
                    .animation(draw, value: stage)
            }

            // The filled check opens from the centre and flips the tick's colour as it passes.
            ZStack {
                Circle().fill(.primary)
                Tick().stroke(.background, style: Tick.line)
            }
            .mask {
                Circle().animation(draw) { $0.scaleEffect(reduceMotion || stage >= .lands ? 1 : 0.001) }
            }
            .animation(Feel.fade) { $0.opacity(reduceMotion && stage == .waiting ? 0 : 1) }
        }
        .frame(width: 88, height: 88)
        .animation(.spring(stage >= .lands ? feel.pop : feel.move)) {
            $0.scaleEffect(stage == .tickDraws ? MotionTokens.Scales.squeeze : 1)
        }
    }

    private var sparks: some View {
        ForEach(0..<8, id: \.self) { index in
            let isBig = index.isMultiple(of: 2)
            Circle()
                .fill(.primary)
                .frame(width: isBig ? 6 : 4, height: isBig ? 6 : 4)
                .animation(.spring(feel.move)) {
                    $0.scaleEffect(stage >= .lands ? 1 : 0.001)
                        .offset(x: (isBig ? 60 : 56) - (stage >= .lands ? 0 : 16))
                }
                .rotationEffect(.degrees(Double(index) * 45 - 78))
        }
        .animation(Feel.fade) { $0.opacity(stage == .rest ? 0 : 1) }
    }
}

private struct Tick: Shape {
    static let line = StrokeStyle(lineWidth: 4, lineCap: .round, lineJoin: .round)

    func path(in rect: CGRect) -> Path {
        let unit = rect.width / 88
        var path = Path()
        path.move(to: CGPoint(x: 28.5 * unit, y: 45.5 * unit))
        path.addLine(to: CGPoint(x: 39.5 * unit, y: 56.5 * unit))
        path.addLine(to: CGPoint(x: 59.5 * unit, y: 34 * unit))
        return path
    }
}
