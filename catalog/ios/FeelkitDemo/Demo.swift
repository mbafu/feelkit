import Feelkit
import SwiftUI

/// What is showing over the tabs. One layer for the whole app, so a sheet covers the tab bar too.
@Observable
final class Demo {
    var message: String?
    var isPickingDates = false
    var arrive = 15
    var leave = 18
    var isReading = false
    var comments: [Comment] = []
    var isSearching = false
    var search = Search(place: "", names: [])
    var isReceiptUp = false
    var receipt: Place?
    var opened: Opened?

    /// A photo opened up into a page, and where it came from.
    struct Opened {
        let id: String
        let place: Place
        let slot: CGRect
        let radius: CGFloat
        /// A big card has its words on the photo. A small one does not.
        let hasWords: Bool
    }

    struct Search {
        let place: String
        let names: [String]
        var found: (String) -> Void = { _ in }
    }

    struct Comment: Identifiable {
        let name: String
        let words: String
        var id: String { name + words }
    }

    var nights: Int { leave - arrive }
    var dates: String { "\(Self.day(arrive)) \(arrive) to \(Self.day(leave)) \(leave) Jan" }

    /// 1 January 2027 is a Friday.
    static func day(_ date: Int) -> String { ["Fri", "Sat", "Sun", "Mon", "Tue", "Wed", "Thu"][(date - 1) % 7] }

    func read(_ comments: [Comment]) {
        self.comments = comments
        isReading = true
    }

    func find(in place: String, names: [String], found: @escaping (String) -> Void) {
        search = Search(place: place, names: names, found: found)
        isSearching = true
    }

    func show(_ receipt: Place) {
        self.receipt = receipt
        isReceiptUp = true
    }
}

/// Everything that lies over the tabs.
struct DemoLayer: ViewModifier {
    @Bindable var demo: Demo

    func body(content: Content) -> some View {
        content
            .overlay {
                if let opened = demo.opened { OpenedPage(opened: opened).id(opened.id) }
            }
            .dragSheet(isPresented: $demo.isPickingDates) { DatesSheet() }
            .dragSheet(isPresented: $demo.isReading) { CommentsSheet(comments: demo.comments) }
            .feelModal(isPresented: $demo.isSearching) { SearchBox(search: demo.search) }
            .feelModal(isPresented: $demo.isReceiptUp) { ReceiptBox(receipt: demo.receipt) }
            .toast($demo.message)
            .environment(demo)
    }
}

struct Panel<Content: View>: View {
    @ViewBuilder let content: Content

    var body: some View {
        VStack(alignment: .leading, spacing: 16) { content }
            .padding(20)
            .background(Colour.surface, in: .rect(cornerRadius: Radius.card, style: .continuous))
    }
}

struct WidePill: View {
    let title: String
    var haptic: Haptic? = .press
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            Text(title).text(.bodyStrong).frame(maxWidth: .infinity, minHeight: 52).glass(.clear)
        }
        .buttonStyle(.feel(haptic: haptic))
    }
}

// MARK: A photo that opens

/// A photo you can tap open. The page grows out of it and goes back into it.
struct Opens<Label: View>: View {
    @Environment(Demo.self) private var demo
    @State private var frame = CGRect.zero
    let id: String
    let place: Place
    var radius = Radius.card
    var hasWords = false
    /// Runs before it opens. Return false to stop it.
    var isReady: () -> Bool = { true }
    @ViewBuilder let label: Label

    var body: some View {
        Button {
            guard isReady() else { return }
            demo.opened = .init(id: id, place: place, slot: frame, radius: radius, hasWords: hasWords)
        } label: {
            label.contentShape(.rect)
        }
        .buttonStyle(.feel)
        // The open page is this very photo, so its place stays empty until it is back.
        .opacity(demo.opened?.id == id ? 0 : 1)
        .onGeometryChange(for: CGRect.self) { $0.frame(in: .global) } action: { frame = $0 }
        .accessibilityLabel("\(place.name), \(place.detail)")
    }
}

/// A row that opens from its own small photo, wherever on the row you tap.
struct OpensRow: View {
    @Environment(Demo.self) private var demo
    @State private var frame = CGRect.zero
    let id: String
    let place: Place

    var body: some View {
        Button {
            demo.opened = .init(id: id, place: place, slot: frame, radius: Radius.control, hasWords: false)
        } label: {
            HStack(spacing: 12) {
                Photo(name: place.photo)
                    .frame(width: 72, height: 72)
                    .clipShape(.rect(cornerRadius: Radius.control, style: .continuous))
                    .opacity(demo.opened?.id == id ? 0 : 1)
                    .onGeometryChange(for: CGRect.self) { $0.frame(in: .global) } action: { frame = $0 }
                PlaceRow(place: place, hasPhoto: false)
            }
            .contentShape(.rect)
        }
        .buttonStyle(.feel)
    }
}

private struct OpenedPage: View {
    @Environment(Demo.self) private var demo
    @State private var isOpen = false
    @State private var isWatching = false
    @State private var isKept = false
    let opened: Demo.Opened

    var body: some View {
        GeometryReader { space in
            CardToDetail(isOpen: $isOpen, slot: opened.slot, coverHeight: 420, radius: opened.radius) {
                Photo(name: opened.place.photo)
            } title: { onCover in
                title(onCover, width: space.size.width)
            } page: {
                page.padding(.top, 92).padding(.horizontal, 20)
            } controls: { close in
                Button(action: close) { RoundIcon(name: "close") }
                    .buttonStyle(.feel(haptic: nil))
                    .accessibilityLabel("Back")
                    .padding(.leading, 20)
                    .padding(.top, space.safeAreaInsets.top + 8)
            }
            .ignoresSafeArea()
        }
        .onAppear { isOpen = true }
        .task(id: isOpen) {
            guard !isOpen else { return }
            // Give it time to land before the photo underneath takes over.
            try? await Task.sleep(for: .seconds(0.7))
            if !Task.isCancelled { demo.opened = nil }
        }
    }

    @ViewBuilder private func title(_ onCover: Bool, width: CGFloat) -> some View {
        if !onCover {
            VStack(alignment: .leading, spacing: 4) {
                Text(opened.place.name).text(.title)
                Text(opened.place.detail).text(.small, Colour.inkSoft)
            }
            .frame(width: width - 40, alignment: .leading)
        } else if opened.hasWords {
            CardWords(place: opened.place)
                .frame(width: opened.slot.width - 40)
                .background { CardWords.scrim.padding(.horizontal, -20).padding(.top, -44).padding(.bottom, -20) }
        }
    }

    private var page: some View {
        VStack(alignment: .leading, spacing: 20) {
            Toggle(isOn: $isWatching) { Text("Tell me if anything changes").text(.body) }
                .toggleStyle(.feel(knob: Colour.surface))
                .tint(Colour.ink)
            Button { isKept.toggle() } label: {
                TextSwap(isKept ? "Kept for later" : "Keep this for later")
                    .font(.custom("InstrumentSans-SemiBold", size: 17))
                    .foregroundStyle(Colour.ink)
                    .frame(maxWidth: .infinity, minHeight: 52)
                    .glass(.clear)
            }
            .buttonStyle(.feel)
        }
    }
}

/// The words on a big photo card.
struct CardWords: View {
    @Environment(\.dynamicTypeSize) private var typeSize
    let place: Place

    var body: some View {
        let isStacked = typeSize.isAccessibilitySize
        let words = isStacked
            ? AnyLayout(VStackLayout(alignment: .leading, spacing: 12))
            : AnyLayout(HStackLayout(alignment: .lastTextBaseline, spacing: 12))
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
        .multilineTextAlignment(.leading)
    }

    static var scrim: LinearGradient {
        let shade = Color(dark: 0x0B0C0C, light: 0x0B0C0C)
        return LinearGradient(stops: [
            .init(color: shade.opacity(0.88), location: 0),
            .init(color: shade.opacity(0.66), location: 0.62),
            .init(color: shade.opacity(0), location: 1),
        ], startPoint: .bottom, endPoint: .top)
    }
}

// MARK: Sheets and boxes

private struct DatesSheet: View {
    @Environment(Demo.self) private var demo
    @State private var misses = 0

    var body: some View {
        let nights = demo.nights
        Panel {
            Capsule().fill(Colour.line).frame(width: 40, height: 5).frame(maxWidth: .infinity)
            Text("January").text(.title)
            LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 0), count: 7), spacing: 4) {
                ForEach(["M", "T", "W", "T", "F", "S", "S"].indices, id: \.self) { index in
                    Text(["M", "T", "W", "T", "F", "S", "S"][index]).text(.label, Colour.inkSoft)
                }
                // The 1st is a Friday, so four empty places come first.
                ForEach(-3...31, id: \.self) { date in
                    if date < 1 { Color.clear.frame(height: 44) } else { day(date) }
                }
            }
            .errorShake(trigger: misses)
            Text(nights == 0 ? "Pick the day you leave" : demo.dates).text(.small, Colour.inkSoft)
            WidePill(title: nights == 0 ? "Show the nights" : "Show \(nights) \(nights == 1 ? "night" : "nights")", haptic: nights == 0 ? nil : .press) {
                if nights == 0 { misses += 1 } else { demo.isPickingDates = false }
            }
        }
        .padding(.horizontal, 8)
    }

    private func day(_ date: Int) -> some View {
        let isEnd = date == demo.arrive || date == demo.leave
        let isInside = (demo.arrive...demo.leave).contains(date)
        return Button { pick(date) } label: {
            Text("\(date)")
                .text(isEnd ? .bodyStrong : .body, isEnd ? Colour.canvas : Colour.ink)
                .frame(maxWidth: .infinity, minHeight: 44)
                .background { if isEnd { Circle().fill(Colour.ink) } else if isInside { Rectangle().fill(Colour.picked) } }
                .contentShape(.rect)
        }
        .buttonStyle(.feel(haptic: .pick))
        .accessibilityLabel("\(date) January")
        .accessibilityAddTraits(isInside ? .isSelected : [])
    }

    private func pick(_ date: Int) {
        if demo.nights == 0, date > demo.arrive {
            demo.leave = date
        } else {
            demo.arrive = date
            demo.leave = date
        }
    }
}

private struct CommentsSheet: View {
    let comments: [Demo.Comment]

    var body: some View {
        Panel {
            Capsule().fill(Colour.line).frame(width: 40, height: 5).frame(maxWidth: .infinity)
            Text("Comments").text(.title)
            ForEach(Array(comments.enumerated()), id: \.element.id) { index, comment in
                HStack(alignment: .top, spacing: 12) {
                    Avatar(name: comment.name)
                    VStack(alignment: .leading, spacing: 0) {
                        Text(comment.name).text(.bodyStrong)
                        Text(comment.words).text(.body)
                    }
                    Spacer(minLength: 0)
                }
                .staggeredReveal(index)
            }
        }
        .padding(.horizontal, 8)
    }
}

private struct SearchBox: View {
    @Environment(Demo.self) private var demo
    @FocusState private var isTyping: Bool
    @State private var words = ""
    @State private var misses = 0
    @State private var problem = " "
    let search: Demo.Search

    var body: some View {
        Panel {
            Text("Search \(search.place)").text(.heading)
            TextField("Try \(search.names.first ?? "")", text: $words)
                .font(.custom("InstrumentSans-Regular", size: 17))
                .foregroundStyle(Colour.ink)
                .focused($isTyping)
                .submitLabel(.search)
                .onSubmit(look)
                .padding(.horizontal, 16)
                .frame(minHeight: 52)
                .background(Colour.surfaceRaised, in: .rect(cornerRadius: Radius.control, style: .continuous))
                .errorShake(trigger: misses)
            Text(problem).text(.small, Colour.inkSoft)
            WidePill(title: "Search", haptic: nil, action: look)
        }
        .onAppear { isTyping = true }
    }

    private func look() {
        let wanted = words.trimmingCharacters(in: .whitespaces)
        if let name = search.names.first(where: { $0.localizedCaseInsensitiveContains(wanted) }), !wanted.isEmpty {
            isTyping = false
            demo.isSearching = false
            search.found(name)
        } else {
            misses += 1
            isTyping = true
            problem = wanted.isEmpty ? "Type a name first" : "Nothing called \(wanted)"
        }
    }
}

private struct ReceiptBox: View {
    @Environment(Demo.self) private var demo
    let receipt: Place?

    var body: some View {
        Panel {
            if let receipt {
                Text(receipt.name).text(.heading)
                Text(receipt.value).text(.number)
                Text(receipt.detail).text(.body, Colour.inkSoft)
            }
            WidePill(title: "Done") { demo.isReceiptUp = false }
        }
        .frame(maxWidth: 320)
    }
}
