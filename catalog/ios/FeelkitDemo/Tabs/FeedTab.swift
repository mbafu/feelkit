import SwiftUI

struct FeedTab: View {
    var body: some View {
        TabPage(title: "Feed", action: "add") {
            ScrollView(.horizontal) {
                HStack(alignment: .top, spacing: 12) {
                    StoryRing(name: "Kofi", state: .new)
                    StoryRing(name: "Ines", state: .loading)
                    StoryRing(name: "Mara", state: .new)
                    StoryRing(name: "Juno", state: .seen)
                    StoryRing(name: "Wren", state: .seen)
                }
            }
            .contentMargins(.horizontal, 20, for: .scrollContent)
            .scrollIndicators(.hidden)
            .padding(.top, 4)
            .padding(.bottom, 20)
            VStack(spacing: 24) {
                Post(name: "Theo", detail: "Tide House, 2 hours ago", photo: "dog-at-dawn", likes: 24, comments: 3)
                Post(name: "Kofi", detail: "North beach, yesterday", photo: "campfire", likes: 18, comments: 2)
            }
            .padding(.horizontal, 20)
        }
    }
}

private struct StoryRing: View {
    enum State { case new, loading, seen }
    let name: String
    let state: State

    var body: some View {
        VStack(spacing: 4) {
            Avatar(name: name, size: 64)
                .frame(width: 76, height: 76)
                .overlay {
                    ZStack {
                        Circle().stroke(state == .new ? Colour.ink : Colour.line, lineWidth: 2.5)
                        if state == .loading {
                            Circle()
                                .trim(from: 0, to: 0.35)
                                .stroke(Colour.ink, style: StrokeStyle(lineWidth: 2.5, lineCap: .round))
                                .rotationEffect(.degrees(-90))
                        }
                    }
                    .padding(1.25)
                }
            Text(name).text(.small, state == .seen ? Colour.inkSoft : Colour.ink)
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("\(name), \(state == .seen ? "story seen" : "new story")")
    }
}

private struct Post: View {
    let name: String
    let detail: String
    let photo: String
    let likes: Int
    let comments: Int

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack(spacing: 12) {
                Avatar(name: name)
                VStack(alignment: .leading, spacing: 0) {
                    Text(name).text(.bodyStrong)
                    Text(detail).text(.small, Colour.inkSoft)
                }
            }
            Photo(name: photo)
                .frame(height: 360)
                .clipShape(.rect(cornerRadius: Radius.card, style: .continuous))
            HStack(spacing: 20) {
                count("heart", likes, "likes")
                count("chat", comments, "comments")
                Spacer()
                Icon(name: "share", size: 24).foregroundStyle(Colour.ink)
            }
            .frame(minHeight: 44)
        }
        .spokenAsOne()
    }

    private func count(_ icon: String, _ value: Int, _ noun: String) -> some View {
        HStack(spacing: 8) {
            Icon(name: icon, size: 24).foregroundStyle(Colour.ink)
            Text("\(value)").text(.bodyStrong).accessibilityLabel("\(value) \(noun)")
        }
    }
}
