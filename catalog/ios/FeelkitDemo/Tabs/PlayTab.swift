import SwiftUI

struct PlayTab: View {
    private let tracks = [
        Place(photo: "tide-house", name: "Headland", detail: "North Quartet", value: "3:12"),
        Place(photo: "fern-house", name: "Forest Road", detail: "Field Trio", value: "4:40"),
        Place(photo: "paddock-hut", name: "Open Country", detail: "West Ensemble", value: "2:57"),
        Place(photo: "coffee", name: "Evening", detail: "West Ensemble", value: "3:45"),
    ]

    var body: some View {
        TabPage(title: "Play", action: "search") {
            Heading(title: "For the drive").padding(.top, 4).padding(.bottom, 12)
            ScrollView(.horizontal) {
                HStack(alignment: .top, spacing: 12) {
                    Cover(photo: "black-sand", name: "Coast", detail: "14 songs, 52 min")
                    Cover(photo: "night-road", name: "Night Drive", detail: "22 songs, 1 h 31 min")
                    Cover(photo: "forest-walk", name: "Forest", detail: "18 songs, 1 h 4 min")
                }
            }
            .contentMargins(.horizontal, 20, for: .scrollContent)
            .scrollIndicators(.hidden)
            Heading(title: "Recently played").padding(.top, 24).padding(.bottom, 12)
            PlaceRows(places: tracks)
        }
        .safeAreaInset(edge: .bottom, spacing: 0) { MiniPlayer().padding(.horizontal, 20).padding(.bottom, 8) }
    }
}

private struct Cover: View {
    let photo: String
    let name: String
    let detail: String

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            Photo(name: photo)
                .frame(width: 210, height: 210)
                .clipShape(.rect(cornerRadius: Radius.card, style: .continuous))
                .padding(.bottom, 12)
            Text(name).text(.bodyStrong)
            Text(detail).text(.small, Colour.inkSoft)
        }
        .frame(width: 210, alignment: .leading)
        .spokenAsOne()
    }
}

private struct MiniPlayer: View {
    var body: some View {
        HStack(spacing: 8) {
            Photo(name: "black-sand")
                .frame(width: 38, height: 38)
                .clipShape(.circle)
                .frame(width: 48, height: 48)
                .overlay {
                    ZStack {
                        Circle().stroke(Colour.line, lineWidth: 3)
                        Circle()
                            .trim(from: 0, to: 0.38)
                            .stroke(Colour.ink, style: StrokeStyle(lineWidth: 3, lineCap: .round))
                            .rotationEffect(.degrees(-90))
                    }
                    .padding(1.5)
                }
            VStack(alignment: .leading, spacing: 0) {
                Text("Coastline").text(.bodyStrong)
                Text("North Quartet").text(.small, Colour.inkSoft)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .spokenAsOne()
            .accessibilityLabel("Now playing: Coastline, North Quartet")
            Icon(name: "pause", size: 24).frame(width: 44, height: 44)
            Icon(name: "next", size: 24).frame(width: 44, height: 44)
        }
        .foregroundStyle(Colour.ink)
        .padding(EdgeInsets(top: 8, leading: 8, bottom: 8, trailing: 12))
        .frame(minHeight: 64)
        .glass(.bar)
        // A bar over content cannot grow forever. Apple's own tab bar stops growing too.
        .dynamicTypeSize(...DynamicTypeSize.accessibility1)
    }
}
