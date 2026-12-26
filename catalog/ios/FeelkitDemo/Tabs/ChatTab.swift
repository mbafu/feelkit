import SwiftUI

struct ChatTab: View {
    var body: some View {
        TabPage(title: "Chat", action: "search") {
            VStack(spacing: 12) {
                Text("Today, 9:32").text(.small, Colour.inkSoft)
                Received(from: "Mara", reaction: "❤️ 2") { Bubble(text: "The key is in the lockbox by the front door.") }
                sent("Thanks, got it.")
                Received(from: "Theo", reaction: "👍 1") { Bubble(text: "We should arrive by 4 pm.") }
                sent("Check-in opens at 3 pm.")
                Received(from: "Mara") {
                    Photo(name: "wood-stove")
                        .frame(maxWidth: 240)
                        .frame(height: 124)
                        .clipShape(.rect(cornerRadius: Radius.card, style: .continuous))
                        .overlay(RoundedRectangle(cornerRadius: Radius.card, style: .continuous).strokeBorder(Colour.line))
                    Bubble(text: "The wood stove is ready.")
                }
                Received(from: "Theo") { typing }
            }
            .padding(.horizontal, 20)
        }
        .safeAreaInset(edge: .bottom, spacing: 0) { messageField.padding(.horizontal, 20).padding(.bottom, 8) }
    }

    private func sent(_ text: String) -> some View {
        Bubble(text: text, isMine: true)
            .padding(.leading, 40)
            .frame(maxWidth: .infinity, alignment: .trailing)
            .accessibilityElement(children: .ignore)
            .accessibilityLabel("You: \(text)")
    }

    private var typing: some View {
        HStack(spacing: 6) {
            ForEach([1, 0.75, 0.5], id: \.self) { Circle().fill(Colour.ink.opacity($0)).frame(width: 8, height: 8) }
        }
        .frame(width: 72, height: 46)
        .background(Colour.surfaceRaised, in: .rect(cornerRadius: Radius.card, style: .continuous))
        .accessibilityElement()
        .accessibilityLabel("is typing")
    }

    private var messageField: some View {
        HStack(spacing: 12) {
            Text("Message Mara and Theo")
                .text(.body, Colour.inkSoft)
                .frame(maxWidth: .infinity, alignment: .leading)
            Icon(name: "send")
                .foregroundStyle(Colour.ink)
                .frame(width: 44, height: 44)
                .background(Colour.picked, in: .circle)
        }
        .padding(EdgeInsets(top: 4, leading: 20, bottom: 4, trailing: 4))
        .glass(.bar)
        .dynamicTypeSize(...DynamicTypeSize.accessibility1)
        .accessibilityHidden(true)
    }
}

private struct Received<Content: View>: View {
    let from: String
    var reaction: String?
    @ViewBuilder let content: Content

    var body: some View {
        HStack(alignment: .top, spacing: 8) {
            Avatar(name: from, size: 32)
            // The reaction overlaps the foot of the message by 8.
            VStack(alignment: .leading, spacing: -8) {
                VStack(alignment: .leading, spacing: 4) { content }
                if let reaction { chip(reaction) }
            }
        }
        .padding(.trailing, 40)
        .frame(maxWidth: .infinity, alignment: .leading)
        .spokenAsOne()
        .accessibilityLabel { Text(from); $0 }
    }

    private func chip(_ reaction: String) -> some View {
        Text(reaction)
            .text(.small)
            .padding(.horizontal, 8)
            .padding(.vertical, 4)
            .background(Colour.surface, in: .capsule)
            .overlay(Capsule().strokeBorder(Colour.line))
            .fixedSize()
    }
}

private struct Bubble: View {
    let text: String
    var isMine = false

    var body: some View {
        Text(text)
            .text(.body, isMine ? Colour.canvas : Colour.ink)
            .padding(.horizontal, 16)
            .padding(.vertical, 12)
            .background(isMine ? Colour.ink : Colour.surfaceRaised, in: .rect(cornerRadius: Radius.card, style: .continuous))
    }
}
