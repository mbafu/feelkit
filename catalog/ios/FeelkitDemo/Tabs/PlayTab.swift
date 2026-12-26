import Feelkit
import SwiftUI

struct PlayTab: View {
    @State private var song = Place(photo: "black-sand", name: "Coastline", detail: "North Quartet", value: "")
    @State private var isPlaying = false
    @State private var part = 0.38

    private let tracks = [
        Place(photo: "tide-house", name: "Headland", detail: "North Quartet", value: "3:12"),
        Place(photo: "fern-house", name: "Forest Road", detail: "Field Trio", value: "4:40"),
        Place(photo: "paddock-hut", name: "Open Country", detail: "West Ensemble", value: "2:57"),
        Place(photo: "coffee", name: "Evening", detail: "West Ensemble", value: "3:45"),
    ]
    private let covers = [
        Place(photo: "black-sand", name: "Coast", detail: "14 songs, 52 min", value: ""),
        Place(photo: "night-road", name: "Night Drive", detail: "22 songs, 1 h 31 min", value: ""),
        Place(photo: "forest-walk", name: "Forest", detail: "18 songs, 1 h 4 min", value: ""),
    ]

    var body: some View {
        TabPage(title: "Play") {
            SearchButton(place: "Play", names: tracks.map(\.name)) { name in
                if let track = tracks.first(where: { $0.name == name }) { play(track) }
            }
        } content: {
            Heading(title: "For the drive").padding(.top, 4).padding(.bottom, 12)
            ScrollView(.horizontal) {
                HStack(alignment: .top, spacing: 12) {
                    ForEach(covers) { cover in
                        Button { play(cover) } label: { Cover(place: cover) }.buttonStyle(.feel)
                    }
                }
            }
            .contentMargins(.horizontal, 20, for: .scrollContent)
            .scrollIndicators(.hidden)
            Heading(title: "Recently played").padding(.top, 24).padding(.bottom, 12)
            VStack(alignment: .leading, spacing: 12) {
                ForEach(tracks) { track in
                    Button { play(track) } label: { PlaceRow(place: track) }.buttonStyle(.feel)
                }
            }
            .padding(.horizontal, 20)
        }
        .safeAreaInset(edge: .bottom, spacing: 0) {
            MiniPlayer(song: song, part: part, isPlaying: $isPlaying, next: next).padding(.horizontal, 20).padding(.bottom, 8)
        }
        // A quick song, so you see the ring close.
        .task(id: isPlaying) {
            while isPlaying, !Task.isCancelled {
                try? await Task.sleep(for: .seconds(1))
                guard !Task.isCancelled else { return }
                if part >= 1 { next() } else { part = min(part + 0.08, 1) }
            }
        }
    }

    private func play(_ place: Place) {
        song = place
        part = 0
        isPlaying = true
    }

    private func next() {
        let now = tracks.firstIndex { $0.name == song.name } ?? -1
        play(tracks[(now + 1) % tracks.count])
    }
}

private struct Cover: View {
    let place: Place

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            Photo(name: place.photo)
                .frame(width: 210, height: 210)
                .clipShape(.rect(cornerRadius: Radius.card, style: .continuous))
                .padding(.bottom, 12)
            Text(place.name).text(.bodyStrong)
            Text(place.detail).text(.small, Colour.inkSoft)
        }
        .frame(width: 210, alignment: .leading)
        .contentShape(.rect)
        .spokenAsOne()
    }
}

private struct MiniPlayer: View {
    let song: Place
    let part: Double
    @Binding var isPlaying: Bool
    let next: () -> Void

    var body: some View {
        HStack(spacing: 8) {
            Photo(name: song.photo)
                .frame(width: 38, height: 38)
                .clipShape(.circle)
                .frame(width: 48, height: 48)
                .overlay { ProgressRing(part, lineWidth: 3).tint(Colour.ink) }
            VStack(alignment: .leading, spacing: 0) {
                TextSwap(song.name).font(.custom("InstrumentSans-SemiBold", size: 17, relativeTo: .headline))
                Text(song.detail).text(.small, Colour.inkSoft)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .accessibilityElement(children: .ignore)
            .accessibilityLabel("Now playing: \(song.name), \(song.detail)")
            Button { isPlaying.toggle() } label: {
                Icon(name: isPlaying ? "pause" : "play", size: 24).frame(width: 44, height: 44).contentShape(.rect)
            }
            .buttonStyle(.feel)
            .accessibilityLabel(isPlaying ? "Pause" : "Play song")
            Button(action: next) { Icon(name: "next", size: 24).frame(width: 44, height: 44).contentShape(.rect) }
                .buttonStyle(.feel)
                .accessibilityLabel("Next song")
        }
        .foregroundStyle(Colour.ink)
        .padding(EdgeInsets(top: 8, leading: 8, bottom: 8, trailing: 12))
        .frame(minHeight: 64)
        .glass(.bar)
        // A bar over content cannot grow forever. Apple's own tab bar stops growing too.
        .dynamicTypeSize(...DynamicTypeSize.accessibility1)
    }
}
