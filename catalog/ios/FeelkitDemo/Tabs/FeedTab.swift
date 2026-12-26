import Feelkit
import SwiftUI

struct FeedTab: View {
    @Environment(\.feel) private var feel
    @Environment(Demo.self) private var demo
    @State private var hasNew = false
    /// The new post's place in line, only while it arrives.
    @State private var fresh: Int?

    var body: some View {
        TabPage(title: "Feed", load: load) {
            AddMenu(choices: ["Photo", "Place", "Note"]) { demo.message = "\($0) added to your story" }
        } content: {
            ScrollView(.horizontal) {
                HStack(alignment: .top, spacing: 12) {
                    StoryRing(name: "Kofi", detail: "North beach at sunrise", isNew: true)
                    StoryRing(name: "Ines", detail: "First swim of the year", isNew: true)
                    StoryRing(name: "Mara", detail: "Tide House, day one", isNew: true)
                    StoryRing(name: "Juno", detail: "The long way round", isNew: false)
                    StoryRing(name: "Wren", detail: "Nothing but wheat", isNew: false)
                }
            }
            .contentMargins(.horizontal, 20, for: .scrollContent)
            .scrollIndicators(.hidden)
            .padding(.top, 4)
            .padding(.bottom, 20)
            VStack(spacing: 24) {
                if hasNew {
                    Post(name: "Juno", detail: "Forest walk, just now", photo: "forest-walk", likes: 4, comments: [
                        .init(name: "Wren", words: "Take me next time."),
                    ])
                    .staggeredReveal(fresh)
                    .transition(.identity)
                }
                Post(name: "Theo", detail: "Tide House, 2 hours ago", photo: "dog-at-dawn", likes: 24, comments: [
                    .init(name: "Mara", words: "He has found his rock."),
                    .init(name: "Kofi", words: "What a morning."),
                    .init(name: "Ines", words: "Bring him to ours."),
                ])
                Post(name: "Kofi", detail: "North beach, yesterday", photo: "campfire", likes: 18, comments: [
                    .init(name: "Juno", words: "I can smell the smoke."),
                    .init(name: "Theo", words: "Save me a seat."),
                ])
            }
            .padding(.horizontal, 20)
        }
    }

    private func load() async -> (() -> Void)? {
        try? await Task.sleep(for: .seconds(1.2))
        guard !hasNew else { return nil }
        return {
            fresh = 0
            withAnimation(.spring(feel.move), completionCriteria: .logicallyComplete) { hasNew = true } completion: { fresh = nil }
        }
    }
}

/// Tap it and the ring draws round while the story loads. It opens when the ring closes.
private struct StoryRing: View {
    @Environment(Demo.self) private var demo
    @State private var frame = CGRect.zero
    @State private var isLoading = false
    @State private var part: Double
    @State private var isSeen: Bool
    let name: String
    let detail: String

    init(name: String, detail: String, isNew: Bool) {
        self.name = name
        self.detail = detail
        _part = State(initialValue: isNew ? 1 : 0)
        _isSeen = State(initialValue: !isNew)
    }

    var body: some View {
        Button { isLoading = true } label: {
            VStack(spacing: 4) {
                Avatar(name: name, size: 64)
                    .opacity(demo.opened?.id == "story \(name)" ? 0 : 1)
                    .onGeometryChange(for: CGRect.self) { $0.frame(in: .global) } action: { frame = $0 }
                    .frame(width: 76, height: 76)
                    .overlay { ProgressRing(part, lineWidth: 2.5).tint(Colour.ink) }
                Text(name).text(.small, isSeen ? Colour.inkSoft : Colour.ink)
            }
            .contentShape(.rect)
        }
        .buttonStyle(.feel)
        .accessibilityLabel("\(name), \(isSeen ? "story seen" : "new story")")
        .task(id: isLoading) {
            guard isLoading else { return }
            part = 0
            for step in [0.35, 0.7, 1] {
                try? await Task.sleep(for: .seconds(0.2))
                guard !Task.isCancelled else { return }
                part = step
            }
            try? await Task.sleep(for: .seconds(0.35))
            guard !Task.isCancelled else { return }
            let place = Place(photo: "avatar-\(name.lowercased())", name: name, detail: detail, value: "")
            demo.opened = .init(id: "story \(name)", place: place, slot: frame, radius: 32, hasWords: false)
            isSeen = true
            part = 0
            isLoading = false
        }
    }
}

private struct Post: View {
    @Environment(Demo.self) private var demo
    @State private var isLiked = false
    let name: String
    let detail: String
    let photo: String
    let likes: Int
    let comments: [Demo.Comment]

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack(spacing: 12) {
                Avatar(name: name)
                VStack(alignment: .leading, spacing: 0) {
                    Text(name).text(.bodyStrong)
                    Text(detail).text(.small, Colour.inkSoft)
                }
            }
            .spokenAsOne()
            Opens(id: "post \(photo)", place: Place(photo: photo, name: name, detail: detail, value: "")) {
                Photo(name: photo)
                    .frame(height: 360)
                    .clipShape(.rect(cornerRadius: Radius.card, style: .continuous))
            }
            HStack(spacing: 12) {
                HStack(spacing: 0) {
                    Favourite("\(name)'s photo", isOn: $isLiked)
                        .font(.system(size: 21, weight: .semibold))
                        .foregroundStyle(Colour.ink)
                    let count = likes + (isLiked ? 1 : 0)
                    Text("\(count)").text(.bodyStrong)
                        // The heart has already spoken.
                        .numberPop(trigger: count, haptic: nil)
                        .accessibilityLabel("\(count) likes")
                }
                // Lines the heart up with the photo's edge. Its 44 pt target reaches further.
                .padding(.leading, -10)
                Button { demo.read(comments) } label: {
                    HStack(spacing: 8) {
                        Icon(name: "chat", size: 24).foregroundStyle(Colour.ink)
                        Text("\(comments.count)").text(.bodyStrong)
                    }
                    .frame(minWidth: 44, minHeight: 44)
                    .contentShape(.rect)
                }
                .buttonStyle(.feel)
                .accessibilityLabel("\(comments.count) comments")
                Spacer()
                Button { demo.message = "Link copied" } label: {
                    Icon(name: "share", size: 24).foregroundStyle(Colour.ink)
                        .frame(width: 44, height: 44, alignment: .trailing).contentShape(.rect)
                }
                .buttonStyle(.feel)
                .accessibilityLabel("Share")
            }
            .frame(minHeight: 44)
        }
    }
}
