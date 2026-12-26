import Feelkit
import SwiftUI

/// Plays one recipe. Each stage is also the shortest real use of its recipe.
struct Stage: View {
    let recipe: Recipe

    var body: some View {
        switch recipe {
        case .buttonPress: ButtonStage()
        case .toggle: ToggleStage()
        case .favourite: FavouriteStage()
        case .successCheck: SuccessStage()
        case .errorShake: ShakeStage()
        case .sheet: SheetStage()
        case .modal: ModalStage()
        case .toast: ToastStage()
        case .popover: PopoverStage()
        case .menuMorph: MenuStage()
        case .card: CardStage()
        case .tabSwitch: TabStage()
        case .segmented: SegmentedStage()
        case .carousel: CarouselStage()
        case .row: RowStage()
        case .swipe: SwipeStage()
        case .reorder: ReorderStage()
        case .refresh: RefreshStage()
        case .skeleton: SkeletonStage()
        case .ticker: TickerStage()
        case .numberPop: PopStage()
        case .textSwap: SwapStage()
        case .ring: RingStage()
        case .stagger: StaggerStage()
        case .celebration: CelebrationStage()
        }
    }
}

private struct Pill: View {
    let title: String
    let action: () -> Void

    init(_ title: String, action: @escaping () -> Void) {
        self.title = title
        self.action = action
    }

    var body: some View {
        Button(action: action) { PillFace(title: title) }.buttonStyle(.feel)
    }
}

private struct PillFace: View {
    let title: String

    var body: some View {
        Text(title).text(.bodyStrong).padding(.horizontal, 24).frame(minHeight: 52).glass(.clear)
    }
}

private struct Hut: Identifiable, Equatable {
    let photo: String
    let name: String
    var id: String { name }

    static let all = [
        Hut(photo: "tide-house", name: "Tide House"), Hut(photo: "fern-house", name: "Fern House"),
        Hut(photo: "paddock-hut", name: "Paddock Hut"), Hut(photo: "bunk-room", name: "Bunk Room"),
        Hut(photo: "campfire", name: "Beach Cabin"), Hut(photo: "wood-stove", name: "Stove Room"),
    ]
}

private struct HutRow: View {
    let hut: Hut

    var body: some View {
        HStack(spacing: 12) {
            Photo(name: hut.photo).frame(width: 48, height: 48).clipShape(.rect(cornerRadius: Radius.control, style: .continuous))
            Text(hut.name).text(.bodyStrong)
            Spacer()
        }
        .padding(8)
        .frame(height: 64)
        .background(Colour.surface, in: .rect(cornerRadius: 20, style: .continuous))
    }
}

private struct ButtonStage: View {
    var body: some View { Pill("Show 3 nights") {} }
}

private struct ToggleStage: View {
    @State private var isQuiet = false
    var body: some View {
        Toggle(isOn: $isQuiet) { Text("Quiet hours").text(.body) }
            .toggleStyle(.feel(knob: Colour.surface))
            .tint(Colour.ink)
            .padding(24)
    }
}

private struct FavouriteStage: View {
    @State private var isSaved = false
    var body: some View {
        Favourite("Tide House", isOn: $isSaved).font(.system(size: 34, weight: .semibold)).foregroundStyle(Colour.ink)
    }
}

private struct SuccessStage: View {
    @State private var isPaid = false
    @State private var isPaying = false
    var body: some View {
        VStack(spacing: 40) {
            SuccessCheck(isDone: isPaid) {
                VStack(spacing: 8) {
                    Text("Paid Mara").text(.title)
                    Text("$465 from your account").text(.body, Colour.inkSoft)
                }
            }
            .foregroundStyle(Colour.ink)
            .opacity(isPaying || isPaid ? 1 : 0)
            Pill(isPaid ? "Again" : "Pay") {
                if isPaid { isPaid = false } else { isPaying = true }
            }
        }
        // Stands in for the payment service saying yes.
        .task(id: isPaying) {
            guard isPaying else { return }
            try? await Task.sleep(for: .seconds(1.2))
            isPaid = true
            isPaying = false
        }
    }
}

private struct ShakeStage: View {
    @State private var tries = 0
    var body: some View {
        VStack(spacing: 24) {
            Text("mara@").text(.body)
                .frame(maxWidth: .infinity, minHeight: 52, alignment: .leading)
                .padding(.horizontal, 16)
                .background(Colour.surface, in: .rect(cornerRadius: Radius.control, style: .continuous))
                .errorShake(trigger: tries)
            Text(tries == 0 ? " " : "That email has no ending").text(.small)
            Pill("Send") { tries += 1 }
        }
        .padding(24)
    }
}

private struct SheetStage: View {
    @State private var isUp = false
    var body: some View {
        Pill("Pick dates") { isUp = true }
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .dragSheet(isPresented: $isUp, stops: [0.6, 1]) {
                Panel {
                    Capsule().fill(Colour.line).frame(width: 40, height: 5).frame(maxWidth: .infinity)
                    Text("January").text(.title)
                    Text("Rests at two heights. Drag it up for the rest.").text(.body, Colour.inkSoft)
                    Color.clear.frame(height: 160)
                    Button { isUp = false } label: { PillFace(title: "Show 3 nights") }.buttonStyle(.feel)
                }
                .padding(.horizontal, 8)
            }
    }
}

private struct ModalStage: View {
    @State private var isUp = false
    var body: some View {
        Pill("Cancel the trip") { isUp = true }
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .feelModal(isPresented: $isUp) {
                Panel {
                    Text("Cancel this trip?").text(.heading)
                    Text("Mara and Theo will be told.").text(.body, Colour.inkSoft)
                    Pill("Keep it") { isUp = false }
                }
            }
    }
}

private struct ToastStage: View {
    @State private var message: String?
    @State private var count = 0
    var body: some View {
        Pill("Save") {
            count += 1
            message = "Saved to Huts, \(count)"
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .toast($message)
    }
}

private struct PopoverStage: View {
    @State private var isUp = false
    var body: some View {
        Pill("2 guests") { isUp.toggle() }
            .feelPopover(isPresented: $isUp) {
                Panel { Text("Sleeps four at most").text(.body) }.shadow(color: .black.opacity(0.2), radius: 16, y: 8)
            }
    }
}

private struct MenuStage: View {
    @State private var isOpen = false
    var body: some View {
        MenuMorph(isOpen: $isOpen) {
            Text("Add").text(.bodyStrong).padding(.horizontal, 24).frame(minHeight: 52)
        } menu: {
            VStack(alignment: .leading, spacing: 0) {
                ForEach(["Photo", "Place", "Note"], id: \.self) { item in
                    Button { isOpen = false } label: {
                        Text(item).text(.body).frame(width: 180, height: 52, alignment: .leading).contentShape(.rect)
                    }
                    .buttonStyle(.feel)
                }
            }
            .padding(.horizontal, 20)
            .padding(.vertical, 8)
        }
    }
}

private struct CardStage: View {
    @State private var isOpen = false
    var body: some View {
        GeometryReader { space in
            let slot = CGRect(x: 24, y: 72, width: space.size.width - 48, height: 260)
            ZStack(alignment: .topLeading) {
                Text("Stay").text(.title).padding(24)
                CardToDetail(isOpen: $isOpen, slot: slot, coverHeight: 280) {
                    Photo(name: "tide-house")
                } title: { onCover in
                    Text("Tide House").text(.title, onCover ? Colour.photoInk : Colour.ink)
                } page: {
                    VStack(alignment: .leading, spacing: 16) {
                        Text("Granite coast, sleeps 4").text(.body, Colour.inkSoft)
                        Text("A stone house above the tide line, with a stove and no signal.").text(.body)
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .padding(.horizontal, 20)
                    .padding(.top, 72)
                } controls: { close in
                    Button(action: close) { PillFace(title: "Back") }.buttonStyle(.feel(haptic: nil)).padding(16)
                }
            }
        }
    }
}

private struct TabStage: View {
    @State private var tab = "Stay"
    private let tabs = ["Stay", "Feed", "Pay"]
    var body: some View {
        VStack {
            TabSwitch(selection: tab, tabs: tabs) { tab in
                Text(tab).text(.number).frame(maxWidth: .infinity, maxHeight: .infinity)
            }
            HStack {
                ForEach(tabs, id: \.self) { item in
                    Button { tab = item } label: {
                        Text(item).text(.bodyStrong, item == tab ? Colour.ink : Colour.inkSoft)
                            .frame(maxWidth: .infinity, minHeight: 52).contentShape(.rect)
                    }
                    .buttonStyle(.plain)
                }
            }
        }
        .padding(8)
    }
}

private struct SegmentedStage: View {
    @State private var span = "Week"
    var body: some View {
        SegmentedSlide(selection: $span, options: ["Day", "Week", "Month"]) { option, isPicked in
            Text(option).text(isPicked ? .bodyStrong : .body, isPicked ? Colour.ink : Colour.inkSoft)
        }
        .foregroundStyle(Colour.ink)
        .padding(24)
    }
}

private struct CarouselStage: View {
    @State private var current: String?
    var body: some View {
        CarouselSnap(Hut.all, current: $current, cardWidth: 260) { hut in
            Photo(name: hut.photo).frame(height: 300)
                .overlay(alignment: .bottomLeading) { Text(hut.name).text(.name, Colour.photoInk).padding(16) }
                .clipShape(.rect(cornerRadius: Radius.card, style: .continuous))
        }
        .frame(height: 300)
    }
}

private struct RowStage: View {
    @Environment(\.feel) private var feel
    @State private var huts = Array(Hut.all.prefix(2))
    var body: some View {
        VStack(spacing: 8) {
            ForEach(huts) { HutRow(hut: $0).transition(.feelRow) }
            HStack(spacing: 12) {
                Pill("Add") {
                    guard let next = Hut.all.first(where: { !huts.contains($0) }) else { return }
                    withAnimation(.spring(feel.move)) { huts.insert(next, at: 0) }
                }
                Pill("Remove") {
                    guard !huts.isEmpty else { return }
                    withAnimation(.spring(feel.leave)) { _ = huts.removeFirst() }
                }
            }
            .padding(.top, 16)
        }
        .padding(20)
    }
}

private struct SwipeStage: View {
    @Environment(\.feel) private var feel
    @State private var huts = Hut.all
    var body: some View {
        ScrollView {
            VStack(spacing: 8) {
                ForEach(huts) { hut in
                    SwipeRow(actions: [
                        SwipeAction("Share", symbol: "square.and.arrow.up", tint: Color(white: 0.4)) {},
                        SwipeAction("Remove", symbol: "trash", tint: .red, isDestructive: true) {
                            withAnimation(.spring(feel.leave)) { huts.removeAll { $0 == hut } }
                        },
                    ]) { HutRow(hut: hut) }
                    .clipShape(.rect(cornerRadius: 20, style: .continuous))
                    .transition(.feelRow)
                }
                if huts.count < Hut.all.count { Pill("Put them back") { huts = Hut.all } }
            }
            .padding(20)
        }
    }
}

private struct ReorderStage: View {
    @State private var huts = Hut.all
    var body: some View {
        ScrollView { ReorderList($huts, rowHeight: 64) { HutRow(hut: $0) }.padding(20) }
    }
}

private struct RefreshStage: View {
    @Environment(\.feel) private var feel
    @State private var huts = Array(Hut.all.prefix(3))
    @State private var fresh: [String: Int] = [:]
    var body: some View {
        PullToRefresh {
            try? await Task.sleep(for: .seconds(1.4))
            let new = Hut.all.filter { !huts.contains($0) }
            guard !new.isEmpty else { return nil }
            return {
                fresh = Dictionary(uniqueKeysWithValues: new.enumerated().map { ($1.id, $0) })
                withAnimation(.spring(feel.move), completionCriteria: .logicallyComplete) {
                    huts = new + huts
                } completion: {
                    fresh = [:]
                }
            }
        } content: {
            VStack(spacing: 8) {
                ForEach(huts) { HutRow(hut: $0).staggeredReveal(fresh[$0.id]).transition(.identity) }
            }
            .padding(20)
            .frame(maxWidth: .infinity)
        }
    }
}

private struct SkeletonStage: View {
    @State private var isLoading = true
    var body: some View {
        VStack(spacing: 24) {
            SkeletonToContent(isLoading: isLoading) {
                RoundedRectangle(cornerRadius: 20, style: .continuous).fill(Colour.surfaceRaised).frame(height: 64)
            } content: {
                HutRow(hut: Hut.all[0])
            }
            Pill(isLoading ? "Load" : "Again") { isLoading.toggle() }
        }
        .padding(20)
    }
}

private struct TickerStage: View {
    @State private var total = 97
    var body: some View {
        VStack(spacing: 24) {
            CounterTicker(total).font(.custom("SpecialGothicExpandedOne-Regular", size: 64)).foregroundStyle(Colour.ink)
            HStack(spacing: 12) {
                Pill("Less 1") { total -= 1 }
                Pill("Plus 1") { total += 1 }
            }
            Pill("Plus 250") { total += 250 }
        }
    }
}

private struct PopStage: View {
    @State private var likes = 18
    var body: some View {
        VStack(spacing: 24) {
            Text("\(likes)").text(.number).numberPop(trigger: likes, haptic: nil)
            Pill("Like") { likes += 1 }
        }
    }
}

private struct SwapStage: View {
    @State private var isCopied = false
    var body: some View {
        Button { isCopied = true } label: {
            TextSwap(isCopied ? "Copied" : "Copy the link")
                .font(.custom("InstrumentSans-SemiBold", size: 17))
                .foregroundStyle(Colour.ink)
                .frame(width: 200, height: 52)
                .glass(.clear)
        }
        .buttonStyle(.feel)
        .task(id: isCopied) {
            guard isCopied else { return }
            try? await Task.sleep(for: .seconds(1.6))
            isCopied = false
        }
    }
}

private struct RingStage: View {
    @State private var part = 0.0
    var body: some View {
        VStack(spacing: 32) {
            ProgressRing(part, lineWidth: 12).frame(width: 140, height: 140).tint(Colour.ink)
            Pill(part >= 1 ? "Empty it" : "Add a quarter") { part = part >= 1 ? 0 : part + 0.25 }
        }
    }
}

private struct StaggerStage: View {
    @State private var round = 0
    var body: some View {
        VStack(spacing: 8) {
            ForEach(Array(Hut.all.prefix(5).enumerated()), id: \.element.id) { index, hut in
                HutRow(hut: hut).staggeredReveal(index)
            }
            .id(round)
            Pill("Again") { round += 1 }.padding(.top, 8)
        }
        .padding(20)
    }
}

private struct CelebrationStage: View {
    @State private var isUp = false
    var body: some View {
        Pill("Finish the trail") { isUp = true }
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .celebration(isPresented: $isUp, colours: [.orange, .pink, .cyan, Colour.ink]) {
                Image(systemName: "flag.checkered.circle.fill").font(.system(size: 96)).foregroundStyle(Colour.ink)
            } words: {
                VStack(spacing: 8) {
                    Text("Trail done").text(.title)
                    Text("Twelve days, start to end").text(.body, Colour.inkSoft)
                }
            }
    }
}
