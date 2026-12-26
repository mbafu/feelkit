import SwiftUI

struct StayTab: View {
    @State private var shown: String? = "Tide House"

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
        TabPage(title: "Stay", action: "search") {
            filters
            ScrollView(.horizontal) {
                HStack(spacing: 12) {
                    ForEach(huts) { PhotoCard(place: $0, isSaved: $0.name == "Tide House") }
                }
                .scrollTargetLayout()
            }
            .contentMargins(.horizontal, 20, for: .scrollContent)
            .scrollTargetBehavior(.viewAligned)
            .scrollPosition(id: $shown)
            .scrollIndicators(.hidden)
            dots
            Heading(title: "Close by").padding(.top, 24).padding(.bottom, 12)
            PlaceRows(places: closeBy)
        }
    }

    private var filters: some View {
        ViewThatFits(in: .horizontal) {
            HStack(spacing: 8) {
                filter("dates", "Fri 15 to Mon 18 Jan").layoutPriority(1)
                filter("guests", "2 guests").fixedSize(horizontal: true, vertical: false)
            }
            VStack(spacing: 8) {
                filter("dates", "Fri 15 to Mon 18 Jan")
                filter("guests", "2 guests")
            }
        }
        .padding(EdgeInsets(top: 4, leading: 20, bottom: 16, trailing: 20))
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
    }

    private var dots: some View {
        HStack(spacing: 8) {
            ForEach(huts) { hut in
                Capsule()
                    .fill(hut.id == shown ? Colour.ink : Colour.inkSoft)
                    .frame(width: hut.id == shown ? 24 : 8, height: 8)
            }
        }
        .frame(maxWidth: .infinity)
        .padding(.top, 16)
        .accessibilityHidden(true)
    }
}

private struct PhotoCard: View {
    @Environment(\.dynamicTypeSize) private var typeSize
    let place: Place
    let isSaved: Bool

    var body: some View {
        let isStacked = typeSize.isAccessibilitySize
        let words = isStacked
            ? AnyLayout(VStackLayout(alignment: .leading, spacing: 12))
            : AnyLayout(HStackLayout(alignment: .lastTextBaseline, spacing: 12))
        VStack(alignment: .leading, spacing: 0) {
            Spacer(minLength: 0)
            words {
                VStack(alignment: .leading, spacing: 4) {
                    Text(place.name).text(.title, Colour.photoInk)
                    Text(place.detail).text(.small, Colour.photoInk)
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                VStack(alignment: isStacked ? .leading : .trailing, spacing: 4) {
                    Text(place.value).text(.name, Colour.photoInk)
                    Text("a night").text(.small, Colour.photoInk)
                }
                .fixedSize(horizontal: true, vertical: false)
            }
            .padding(EdgeInsets(top: 64, leading: 20, bottom: 20, trailing: 20))
            .background(scrim)
        }
        .frame(width: 313)
        .frame(minHeight: 352)
        .background { Photo(name: place.photo) }
        .overlay(alignment: .topTrailing) { heart.padding(12) }
        .clipShape(.rect(cornerRadius: Radius.card, style: .continuous))
        .spokenAsOne()
    }

    private var heart: some View {
        Icon(name: isSaved ? "heart-on" : "heart")
            .foregroundStyle(Colour.photoInk)
            .frame(width: 44, height: 44)
            .background(Colour.photoScrim, in: .circle)
            .overlay(Circle().strokeBorder(Colour.glassClearEdge))
    }

    private var scrim: LinearGradient {
        let shade = Color(dark: 0x0B0C0C, light: 0x0B0C0C)
        return LinearGradient(stops: [
            .init(color: shade.opacity(0.88), location: 0),
            .init(color: shade.opacity(0.66), location: 0.62),
            .init(color: shade.opacity(0), location: 1),
        ], startPoint: .bottom, endPoint: .top)
    }
}
