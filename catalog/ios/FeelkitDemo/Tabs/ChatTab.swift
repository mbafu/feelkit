import Feelkit
import SwiftUI

struct ChatTab: View {
    @Environment(Demo.self) private var demo
    @Environment(\.feel) private var feel
    @State private var draft = ""
    @State private var misses = 0
    /// Theo answers once, then stays quiet.
    @State private var isTheoTyping = true
    @State private var messages = [
        Message(id: 0, from: "Mara", text: "The key is in the lockbox by the front door.", emoji: "❤️", count: 2),
        Message(id: 1, text: "Thanks, got it."),
        Message(id: 2, from: "Theo", text: "We should arrive by 4 pm.", emoji: "👍", count: 1),
        Message(id: 3, text: "Check-in opens at 3 pm."),
        Message(id: 4, from: "Mara", text: "The wood stove is ready.", hasPhoto: true),
    ]

    var body: some View {
        TabPage(title: "Chat", newest: messages.count) {
            SearchButton(place: "Chat", names: messages.map(\.text)) { demo.message = "Found: \($0)" }
        } content: {
            VStack(spacing: 12) {
                Text("Today, 9:32").text(.small, Colour.inkSoft)
                ForEach($messages) { $message in
                    Group {
                        if message.from == nil { Sent(text: message.text) } else { Received(message: $message) }
                    }
                    .transition(.feelRow)
                }
                if isTheoTyping { typing.transition(.feelRow) }
            }
            .padding(.horizontal, 20)
        }
        .safeAreaInset(edge: .bottom, spacing: 0) { messageField.padding(.horizontal, 20).padding(.bottom, 8) }
        .task(id: messages.count) {
            guard isTheoTyping, messages.last?.from == nil else { return }
            try? await Task.sleep(for: .seconds(1.6))
            guard !Task.isCancelled else { return }
            withAnimation(.spring(feel.move)) {
                isTheoTyping = false
                messages.append(Message(id: messages.count, from: "Theo", text: "See you there.", emoji: "👋", count: 1))
            }
        }
    }

    private func send() {
        let words = draft.trimmingCharacters(in: .whitespaces)
        guard !words.isEmpty else {
            misses += 1
            return
        }
        draft = ""
        withAnimation(.spring(feel.move)) { messages.append(Message(id: messages.count, text: words)) }
    }

    private var typing: some View {
        HStack(alignment: .top, spacing: 8) {
            Avatar(name: "Theo", size: 32)
            HStack(spacing: 6) {
                ForEach([1, 0.75, 0.5], id: \.self) { Circle().fill(Colour.ink.opacity($0)).frame(width: 8, height: 8) }
            }
            .frame(width: 72, height: 46)
            .background(Colour.surfaceRaised, in: .rect(cornerRadius: Radius.card, style: .continuous))
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .accessibilityElement()
        .accessibilityLabel("Theo is typing")
    }

    private var messageField: some View {
        HStack(spacing: 12) {
            TextField("Message Mara and Theo", text: $draft)
                .font(.custom("InstrumentSans-Regular", size: 17))
                .foregroundStyle(Colour.ink)
                .submitLabel(.send)
                .onSubmit(send)
                .frame(minHeight: 44)
            Button(action: send) {
                Icon(name: "send")
                    .foregroundStyle(Colour.ink)
                    .frame(width: 44, height: 44)
                    .background(Colour.picked, in: .circle)
            }
            // An empty message shakes, and the shake has its own haptic.
            .buttonStyle(.feel(haptic: draft.isEmpty ? nil : .press))
            .accessibilityLabel("Send")
        }
        .padding(EdgeInsets(top: 4, leading: 20, bottom: 4, trailing: 4))
        .glass(.bar)
        .errorShake(trigger: misses)
        .dynamicTypeSize(...DynamicTypeSize.accessibility1)
    }
}

private struct Message: Identifiable {
    let id: Int
    /// Nil is you.
    var from: String?
    let text: String
    var emoji: String?
    var count = 0
    var hasPhoto = false
    var isMineToo = false
}

private struct Sent: View {
    let text: String

    var body: some View {
        Bubble(text: text, isMine: true)
            .padding(.leading, 40)
            .frame(maxWidth: .infinity, alignment: .trailing)
            .accessibilityElement(children: .ignore)
            .accessibilityLabel("You: \(text)")
    }
}

private struct Received: View {
    @Binding var message: Message

    var body: some View {
        HStack(alignment: .top, spacing: 8) {
            Avatar(name: message.from ?? "", size: 32)
            // The reaction overlaps the foot of the message by 8.
            VStack(alignment: .leading, spacing: -8) {
                VStack(alignment: .leading, spacing: 4) {
                    if message.hasPhoto {
                        Opens(id: "chat stove", place: Place(photo: "wood-stove", name: "Wood stove", detail: "From Mara, today", value: "")) {
                            Photo(name: "wood-stove")
                                .frame(width: 240, height: 124)
                                .clipShape(.rect(cornerRadius: Radius.card, style: .continuous))
                                .overlay(RoundedRectangle(cornerRadius: Radius.card, style: .continuous).strokeBorder(Colour.line))
                        }
                    }
                    Bubble(text: message.text)
                        .accessibilityLabel("\(message.from ?? ""): \(message.text)")
                }
                if let emoji = message.emoji { chip(emoji) }
            }
        }
        .padding(.trailing, 40)
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    private func chip(_ emoji: String) -> some View {
        Button {
            message.isMineToo.toggle()
            message.count += message.isMineToo ? 1 : -1
        } label: {
            Text("\(emoji) \(message.count)")
                .text(.small)
                .padding(.horizontal, 8)
                .padding(.vertical, 4)
                .background(message.isMineToo ? Colour.surfaceRaised : Colour.surface, in: .capsule)
                .overlay(Capsule().strokeBorder(message.isMineToo ? Colour.ink : Colour.line))
                .fixedSize()
                .numberPop(trigger: message.count, haptic: nil)
                // Small to look at, 44 to hit.
                .contentShape(.rect.inset(by: -10))
        }
        .buttonStyle(.feel(haptic: message.isMineToo ? .pick : .press))
        .accessibilityLabel("\(emoji) \(message.count)")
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
