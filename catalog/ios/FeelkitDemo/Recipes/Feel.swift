import Feelkit
import SwiftUI

// The motion itself is in the Feelkit package. Gallery.swift lists every recipe and Stages.swift plays them.
// `\.feel` from the package is what recipes read. `\.pickedFeel` lets a view change it.

extension Feel {
    var title: String { rawValue.capitalized }

    /// The spring the feel is named after.
    var spring: Spring {
        switch self {
        case .calm: MotionTokens.Springs.calm
        case .snappy: MotionTokens.Springs.snappy
        case .playful: MotionTokens.Springs.playful
        }
    }
}

extension EnvironmentValues {
    @Entry var pickedFeel: Binding<Feel> = .constant(.snappy)
}

struct FeelSheet: View {
    @Environment(\.pickedFeel) private var feel
    @Environment(\.dismiss) private var dismiss
    @State private var isShowingGallery = false

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 12) {
                HStack {
                    Text("Feel").text(.title).accessibilityAddTraits(.isHeader)
                    Spacer()
                    Button { dismiss() } label: { RoundIcon(name: "close") }
                        .buttonStyle(.plain)
                        .accessibilityLabel("Close")
                }
                Text("For the whole app").text(.small, Colour.inkSoft)
                FeelSwitch(feel: feel)
                WidePill(title: "Play all 25 recipes") { isShowingGallery = true }
                numbers
            }
            .padding(20)
        }
        .scrollBounceBehavior(.basedOnSize)
        .fullScreenCover(isPresented: $isShowingGallery) { Gallery() }
        .presentationDetents([.medium, .large])
        .presentationDragIndicator(.visible)
        // Apple's own sheet glass is too clear to read the small grey text on.
        .presentationBackground { Rectangle().fill(.ultraThinMaterial).overlay(Colour.glassSheet) }
    }

    private var numbers: some View {
        let spring = feel.wrappedValue.spring
        return VStack(alignment: .leading, spacing: 12) {
            number("\(spring.response.formatted(.number.precision(.fractionLength(2)))) s", "Response")
            number(spring.dampingRatio.formatted(.number.precision(.fractionLength(2))), "Damping")
            Text("In React Native").text(.label, Colour.inkSoft).textCase(.uppercase)
            Text("stiffness \(spring.stiffness.formatted(.number.precision(.fractionLength(1)))), damping \(spring.damping.formatted(.number.precision(.fractionLength(1)))), mass \(spring.mass.formatted())")
                .text(.code)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(16)
        .background(Colour.surfaceRaised, in: .rect(cornerRadius: Radius.card, style: .continuous))
    }

    private func number(_ value: String, _ label: String) -> some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(value).text(.title)
            Text(label).text(.label, Colour.inkSoft).textCase(.uppercase)
        }
        .accessibilityElement(children: .combine)
    }
}

struct FeelSwitch: View {
    @Environment(\.dynamicTypeSize) private var typeSize
    @Binding var feel: Feel

    var body: some View {
        // Three words do not fit side by side at the largest text sizes.
        if typeSize.isAccessibilitySize { stacked } else {
            SegmentedSlide(selection: $feel, options: Feel.allCases) { item, isPicked in
                Text(item.title).text(isPicked ? .bodyStrong : .body, isPicked ? Colour.ink : Colour.inkSoft)
            }
        }
    }

    private var stacked: some View {
        let shape = RoundedRectangle(cornerRadius: Radius.card, style: .continuous)
        return VStack(spacing: 0) {
            ForEach(Feel.allCases, id: \.self) { item in
                let isPicked = item == feel
                Button { feel = item } label: {
                    Text(item.title)
                        .text(isPicked ? .bodyStrong : .body, isPicked ? Colour.ink : Colour.inkSoft)
                        .frame(maxWidth: .infinity, minHeight: 44)
                        .background(isPicked ? Colour.picked : .clear, in: .rect(cornerRadius: 22, style: .continuous))
                        .contentShape(.rect)
                }
                .buttonStyle(.feel(haptic: .pick))
                .accessibilityAddTraits(isPicked ? .isSelected : [])
            }
        }
        .padding(4)
        .background(Colour.glassClear, in: shape)
        .overlay(shape.strokeBorder(Colour.glassClearEdge))
    }
}
