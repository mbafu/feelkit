import Feelkit
import SwiftUI

struct StayTab: View {
    @Environment(Demo.self) private var demo
    @State private var shown: String?
    @State private var saved: Set = ["Tide House"]
    @State private var guests = 2
    @State private var isPickingGuests = false

    private let huts = [
        Place(photo: "tide-house", name: "Tide House", detail: "Granite coast, sleeps 4", value: "$310"),
        Place(photo: "fern-house", name: "Fern House", detail: "Mountain forest, sleeps 4", value: "$280"),
        Place(photo: "paddock-hut", name: "Paddock Hut", detail: "Wheat country, sleeps 2", value: "$190"),
        Place(photo: "bunk-room", name: "Bunk Room", detail: "By the sea, sleeps 2", value: "$140"),
    ]
    private let closeBy = [
        Place(photo: "bunk-room", name: "Bunk Room", detail: "By the sea, sleeps 2", value: "$140"),
        Place(photo: "paddock-hut", name: "Paddock Hut", detail: "Wheat country, sleeps 2", value: "$190"),
        Place(photo: "campfire", name: "Beach Cabin", detail: "Pebble beach, sleeps 2", value: "$165"),
    ]

    var body: some View {
        TabPage(title: "Stay") {
            SearchButton(place: "Stay", names: huts.map(\.name)) { name in shown = name }
        } content: {
            // The guests panel hangs over the cards.
            filters.zIndex(1)
            CarouselSnap(huts, current: $shown, cardWidth: 313) { hut in card(hut) }
            dots
            Heading(title: "Close by").padding(.top, 24).padding(.bottom, 12)
            VStack(alignment: .leading, spacing: 12) {
                ForEach(closeBy) { place in
                    OpensRow(id: "close \(place.name)", place: place)
                }
            }
            .padding(.horizontal, 20)
        }
    }

    private func card(_ hut: Place) -> some View {
        Opens(id: "card \(hut.name)", place: hut, hasWords: true) {
            // A card at the side comes to the middle first.
            guard hut.name != (shown ?? huts[0].name) else { return true }
            withAnimation { shown = hut.name }
            return false
        } label: {
            PhotoCard(place: hut)
        }
        // Beside the card and not in it, so a tap on the heart never opens the card.
        .overlay(alignment: .topTrailing) {
            Favourite(hut.name, isOn: isSaved(hut.name))
                .font(.system(size: 20, weight: .semibold))
                .foregroundStyle(Colour.photoInk)
                .background(Colour.photoScrim, in: .circle)
                .overlay(Circle().strokeBorder(Colour.glassClearEdge).allowsHitTesting(false))
                .padding(12)
                .opacity(demo.opened?.id == "card \(hut.name)" ? 0 : 1)
        }
    }

    private func isSaved(_ name: String) -> Binding<Bool> {
        Binding { saved.contains(name) } set: { isOn in
            if isOn { saved.insert(name) } else { saved.remove(name) }
            demo.message = isOn ? "\(name) saved" : "\(name) removed"
        }
    }

    private var filters: some View {
        ViewThatFits(in: .horizontal) {
            HStack(spacing: 8) {
                dates.layoutPriority(1)
                guestsButton.fixedSize(horizontal: true, vertical: false)
            }
            VStack(spacing: 8) {
                dates
                guestsButton
            }
        }
        .padding(EdgeInsets(top: 4, leading: 20, bottom: 16, trailing: 20))
    }

    private var dates: some View {
        Button { demo.isPickingDates = true } label: { filter("dates", demo.dates) }.buttonStyle(.feel)
    }

    private var guestsButton: some View {
        Button { isPickingGuests.toggle() } label: { filter("guests", guests == 1 ? "1 guest" : "\(guests) guests") }
            .buttonStyle(.feel)
            .feelPopover(isPresented: $isPickingGuests, alignment: .trailing) {
                HStack(spacing: 16) {
                    step("Fewer guests", "−", by: -1)
                    CounterTicker(guests)
                        .font(.custom("SpecialGothicExpandedOne-Regular", size: 30))
                        .foregroundStyle(Colour.ink)
                        .frame(width: 32)
                    step("More guests", "+", by: 1)
                }
                .padding(16)
                .background(Colour.surface, in: .rect(cornerRadius: Radius.card, style: .continuous))
                .shadow(color: .black.opacity(0.2), radius: 16, y: 8)
            }
    }

    private func step(_ label: String, _ sign: String, by change: Int) -> some View {
        Button { guests += change } label: {
            Text(sign).text(.heading).frame(width: 44, height: 44).background(Colour.surfaceRaised, in: .circle)
        }
        .buttonStyle(.feel(haptic: .pick))
        .disabled(!(1...4).contains(guests + change))
        .accessibilityLabel(label)
    }

    private func filter(_ icon: String, _ label: String) -> some View {
        HStack(spacing: 8) {
            Icon(name: icon, size: 20)
            Text(label).text(.small)
        }
        .foregroundStyle(Colour.ink)
        .padding(.horizontal, 16)
        .frame(maxWidth: .infinity, minHeight: 44)
        .glass(.clear)
        .contentShape(.capsule)
    }

    private var dots: some View {
        HStack(spacing: 8) {
            ForEach(huts) { hut in
                let isShown = hut.id == (shown ?? huts[0].id)
                Capsule().fill(isShown ? Colour.ink : Colour.inkSoft).frame(width: isShown ? 24 : 8, height: 8)
            }
        }
        .animation(Feel.fade, value: shown)
        .frame(maxWidth: .infinity)
        .padding(.top, 16)
        .accessibilityHidden(true)
    }
}

private struct PhotoCard: View {
    let place: Place

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            Spacer(minLength: 0)
            CardWords(place: place)
                .padding(EdgeInsets(top: 64, leading: 20, bottom: 20, trailing: 20))
                .background(CardWords.scrim)
        }
        .frame(width: 313)
        .frame(minHeight: 352)
        .background { Photo(name: place.photo) }
        .clipShape(.rect(cornerRadius: Radius.card, style: .continuous))
    }
}
