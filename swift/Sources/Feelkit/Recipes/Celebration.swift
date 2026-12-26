import SwiftUI

extension View {
    /// Recipe: celebration. The screen dims, the prize pops in with the success haptic, sparks fly once,
    /// and then the words rise. Tap anywhere to leave, from the first frame.
    ///
    /// Keep it for something that took effort. If it plays every day it stops meaning anything.
    public func celebration(
        isPresented: Binding<Bool>, colours: [Color] = [.primary],
        @ViewBuilder prize: () -> some View, @ViewBuilder words: () -> some View
    ) -> some View {
        modifier(
            CelebrationHost(
                isPresented: isPresented, colours: colours.isEmpty ? [.primary] : colours, prize: prize(), words: words()
            )
        )
    }
}

private struct CelebrationHost<Prize: View, Words: View>: ViewModifier {
    @Binding var isPresented: Bool
    let colours: [Color]
    let prize: Prize
    let words: Words

    func body(content: Content) -> some View {
        content
            .accessibilityHidden(isPresented)
            .overlay {
                ZStack {
                    if isPresented {
                        Stage(colours: colours, prize: prize, words: words) { isPresented = false }
                            .transition(.opacity)
                    }
                }
                .animation(Feel.fade, value: isPresented)
                .allowsHitTesting(isPresented)
            }
    }

    private struct Stage: View {
        let colours: [Color]
        let prize: Prize
        let words: Words
        let close: () -> Void

        @Environment(\.feel) private var feel
        @Environment(\.accessibilityReduceMotion) private var reduceMotion
        @State private var beat = 0
        @State private var wins = 0

        var body: some View {
            ZStack {
                Rectangle().fill(.background).opacity(0.98).ignoresSafeArea()
                VStack(spacing: 24) {
                    ZStack {
                        if !reduceMotion { sparks }
                        prize
                            .animation(.spring(feel.pop)) { $0.scaleEffect(beat >= 1 || reduceMotion ? 1 : 0.4) }
                            .animation(Feel.fade) { $0.opacity(beat >= 1 ? 1 : 0) }
                    }
                    words
                        .animation(.spring(feel.move)) {
                            $0.offset(y: beat >= 2 || reduceMotion ? 0 : MotionTokens.Distances.rise)
                        }
                        .animation(Feel.fade) { $0.opacity(beat >= 2 ? 1 : 0) }
                }
                .padding(32)
            }
            .contentShape(.rect)
            .onTapGesture(perform: close)
            .haptic(.success, trigger: wins)
            .accessibilityElement(children: .contain)
            .accessibilityAddTraits(.isModal)
            .accessibilityAction(.escape, close)
            .accessibilityAction(named: "Close", close)
            // Leaving cancels this, so nothing arrives late.
            .task {
                if reduceMotion {
                    beat = 2
                    wins += 1
                    return
                }
                let pause = Duration.seconds(MotionTokens.Staggers.beat)
                do {
                    try await Task.sleep(for: .seconds(MotionTokens.Durations.fade))
                    beat = 1
                    wins += 1
                    try await Task.sleep(for: pause)
                    beat = 2
                    try await Task.sleep(for: pause * 2)
                    beat = 3
                } catch {}
            }
        }

        private var sparks: some View {
            ForEach(0..<14, id: \.self) { index in
                // Two rings of different reach, so it reads as a burst and not as a clock face.
                let reach = MotionTokens.Distances.burst * (index.isMultiple(of: 2) ? 1 : 0.72)
                Circle()
                    .fill(colours[index % colours.count])
                    .frame(width: index.isMultiple(of: 3) ? 10 : 7)
                    .animation(.spring(feel.move)) {
                        $0.scaleEffect(beat >= 1 ? 1 : 0.001).offset(x: beat >= 1 ? reach : 24)
                    }
                    .rotationEffect(.degrees(Double(index) * 360 / 14 - 90))
            }
            .animation(Feel.fade) { $0.opacity(beat >= 3 ? 0 : 1) }
            .accessibilityHidden(true)
        }
    }
}
