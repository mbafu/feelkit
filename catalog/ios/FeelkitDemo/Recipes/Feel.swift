import Feelkit
import SwiftUI

// Recipes live in this folder, one file each. The motion itself goes in the Feelkit package.
// Read the chosen spring with:
//     @Environment(\.feel) private var feel
//     withAnimation(.spring(feel.wrappedValue.spring)) { ... }

enum Feel: String, CaseIterable {
    case calm, snappy, playful

    var title: String { rawValue.capitalized }

    var spring: Spring {
        switch self {
        case .calm: MotionTokens.Springs.calm
        case .snappy: MotionTokens.Springs.snappy
        case .playful: MotionTokens.Springs.playful
        }
    }
}

extension EnvironmentValues {
    @Entry var feel: Binding<Feel> = .constant(.snappy)
}

struct FeelSheet: View {
    @Environment(\.feel) private var feel
    @Environment(\.dismiss) private var dismiss
    @State private var height: CGFloat = 320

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
                numbers
            }
            .padding(20)
            .onGeometryChange(for: CGFloat.self, of: \.size.height) { height = $0 }
        }
        .scrollBounceBehavior(.basedOnSize)
        .presentationDetents([.height(height)])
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

private struct FeelSwitch: View {
    @Environment(\.dynamicTypeSize) private var typeSize
    @Binding var feel: Feel

    var body: some View {
        // Three words do not fit side by side at the largest text sizes.
        let isStacked = typeSize.isAccessibilitySize
        let layout = isStacked ? AnyLayout(VStackLayout(spacing: 0)) : AnyLayout(HStackLayout(spacing: 0))
        let shape = RoundedRectangle(cornerRadius: isStacked ? Radius.card : 26, style: .continuous)
        layout {
            ForEach(Feel.allCases, id: \.self) { item in
                let isPicked = item == feel
                Button { feel = item } label: {
                    Text(item.title)
                        .text(isPicked ? .bodyStrong : .body, isPicked ? Colour.ink : Colour.inkSoft)
                        .frame(maxWidth: .infinity, minHeight: 44)
                        .background(isPicked ? Colour.picked : .clear, in: .rect(cornerRadius: 22, style: .continuous))
                        .contentShape(.rect)
                }
                .buttonStyle(.plain)
                .accessibilityAddTraits(isPicked ? .isSelected : [])
            }
        }
        .padding(4)
        .background(Colour.glassClear, in: shape)
        .overlay(shape.strokeBorder(Colour.glassClearEdge))
    }
}
