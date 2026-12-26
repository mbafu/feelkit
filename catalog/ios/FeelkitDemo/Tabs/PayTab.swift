import Feelkit
import SwiftUI

struct PayTab: View {
    @Environment(Demo.self) private var demo
    @Environment(\.feel) private var feel
    @State private var stage = Stage.owing
    @State private var paid = [
        Place(photo: "black-sand", name: "Ferry", detail: "You paid, split with Theo", value: "$38"),
        Place(photo: "campfire", name: "Firewood", detail: "Theo paid", value: "$12"),
        Place(photo: "night-road", name: "Petrol", detail: "You paid, split with Theo", value: "$64"),
        Place(photo: "coffee", name: "Coffee", detail: "Theo paid", value: "$11"),
    ]

    /// The last one taken away, and where it was.
    @State private var removed: (place: Place, index: Int)?

    private enum Stage { case owing, paying, paid, settled }

    private let extras = [
        Place(photo: "forest-walk", name: "Park pass", detail: "You paid, split with Theo", value: "$27"),
        Place(photo: "wood-stove", name: "Groceries", detail: "You paid, split with Theo", value: "$52"),
        Place(photo: "tide-house", name: "Late checkout", detail: "Theo paid", value: "$30"),
    ]

    var body: some View {
        TabPage(title: "Pay") {
            AddMenu(choices: extras.map(\.name), add: add)
        } content: {
            card
            Heading(title: "Paid this trip").padding(.top, 24).padding(.bottom, 12)
            VStack(alignment: .leading, spacing: 12) {
                ForEach(paid) { place in
                    SwipeRow(actions: [
                        SwipeAction("Remove", symbol: "trash", tint: .red, isDestructive: true) {
                            remove(place)
                        },
                    ]) {
                        Button { demo.show(place) } label: { PlaceRow(place: place) }
                            .buttonStyle(.feel)
                            .background(Colour.canvas)
                    }
                    .clipShape(.rect(cornerRadius: Radius.control, style: .continuous))
                    .transition(.feelRow)
                }
                if let removed {
                    WidePill(title: "Put \(removed.place.name) back") { putBack(removed.place, at: removed.index) }
                        .transition(.feelRow)
                }
            }
            .padding(.horizontal, 20)
        }
        // Stands in for the payment service saying yes, and then for you putting the phone down.
        .task(id: stage) {
            switch stage {
            case .paying:
                try? await Task.sleep(for: .seconds(1.2))
                if !Task.isCancelled { stage = .paid }
            case .paid:
                try? await Task.sleep(for: .seconds(2.4))
                if !Task.isCancelled { stage = .settled }
            case .owing, .settled: break
            }
        }
    }

    private var card: some View {
        let isChecking = stage == .paying || stage == .paid
        return VStack(alignment: .leading, spacing: 20) {
            HStack(spacing: 12) {
                VStack(alignment: .leading, spacing: 0) {
                    Text(stage == .settled ? "All square with Mara" : "You owe Mara").text(.bodyStrong)
                    Text("Tide House, 3 nights, split two ways").text(.small, Colour.inkSoft)
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                Avatar(name: "Mara")
            }
            HStack(spacing: 0) {
                Text("$")
                CounterTicker(stage == .settled ? 0 : 465)
            }
            .font(.custom("SpecialGothicExpandedOne-Regular", size: 44, relativeTo: .largeTitle))
            .foregroundStyle(Colour.ink)
            .accessibilityElement(children: .combine)
            Button { stage = stage == .settled ? .owing : .paying } label: {
                Text(stage == .settled ? "Owe Mara again" : "Pay Mara")
                    .text(.bodyStrong, Colour.photoInk)
                    .padding(.horizontal, 24)
                    .frame(maxWidth: .infinity, minHeight: 52)
                    .greenGlass()
                    .contentShape(.capsule)
            }
            .buttonStyle(.feel)
        }
        .opacity(isChecking ? 0 : 1)
        .allowsHitTesting(!isChecking)
        .accessibilityHidden(isChecking)
        .overlay {
            if isChecking {
                SuccessCheck(isDone: stage == .paid) { Text("Paid Mara $465").text(.heading) }
                    .foregroundStyle(Colour.ink)
                    .transition(.opacity)
            }
        }
        .animation(Feel.fade, value: isChecking)
        .padding(20)
        .background(Colour.surface, in: .rect(cornerRadius: Radius.card, style: .continuous))
        .padding(.horizontal, 20)
        .padding(.top, 4)
    }

    private func remove(_ place: Place) {
        guard let index = paid.firstIndex(of: place) else { return }
        withAnimation(.spring(feel.leave)) {
            paid.remove(at: index)
            removed = (place, index)
        }
    }

    private func putBack(_ place: Place, at index: Int) {
        withAnimation(.spring(feel.move)) {
            paid.insert(place, at: min(index, paid.count))
            removed = nil
        }
    }

    private func add(_ name: String) {
        guard let extra = extras.first(where: { $0.name == name }) else { return }
        guard !paid.contains(extra) else {
            demo.message = "\(name) is already there"
            return
        }
        withAnimation(.spring(feel.move)) {
            paid.insert(extra, at: 0)
            if removed?.place == extra { removed = nil }
        }
    }
}
