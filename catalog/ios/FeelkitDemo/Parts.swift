import Feelkit
import SwiftUI

// Pieces used on more than one tab.

/// A photo that fills the frame its parent gives it, cropped from the centre.
struct Photo: View {
    let name: String

    var body: some View {
        Color.clear
            .overlay {
                Image(uiImage: UIImage(named: "\(name).jpg")!).resizable().scaledToFill()
            }
            .clipped()
            .accessibilityHidden(true)
    }
}

extension View {
    /// VoiceOver reads the group as one item, outlined at the size you see and not at the uncropped photo's size.
    func spokenAsOne() -> some View {
        accessibilityElement(children: .combine).contentShape(.accessibility, .rect)
    }
}

struct Avatar: View {
    let name: String
    var size: CGFloat = 44

    var body: some View {
        Photo(name: "avatar-\(name.lowercased())").frame(width: size, height: size).clipShape(.circle)
    }
}

struct Icon: View {
    let name: String
    var size: CGFloat = 22

    var body: some View {
        Image(name).resizable().frame(width: size, height: size).accessibilityHidden(true)
    }
}

struct RoundIcon: View {
    let name: String

    var body: some View {
        Icon(name: name)
            .foregroundStyle(Colour.ink)
            .frame(width: 44, height: 44)
            .glass(.clear)
            .contentShape(.circle)
    }
}

/// The scrolling page behind every tab. Tapping the title opens the feel switch.
struct TabPage<Content: View, Action: View>: View {
    @Environment(\.pickedFeel) private var feel
    @State private var isPickingFeel = false
    @State private var place = ScrollPosition()
    let title: String
    /// Set it for pull to refresh.
    var load: (() async -> (() -> Void)?)?
    /// The page goes to its end each time this changes.
    var newest = 0
    @ViewBuilder let action: Action
    @ViewBuilder let content: Content

    var body: some View {
        Group {
            if let load {
                PullToRefresh(load: load) { page }
            } else {
                ScrollView { page }
                    .scrollPosition($place)
                    .scrollDismissesKeyboard(.interactively)
            }
        }
        .background(Colour.canvas)
        .onChange(of: newest) { withAnimation { place.scrollTo(edge: .bottom) } }
        .sheet(isPresented: $isPickingFeel) { FeelSheet() }
    }

    private var page: some View {
        VStack(alignment: .leading, spacing: 0) {
            HStack(spacing: 12) {
                Button { isPickingFeel = true } label: {
                    Text(title).text(.number).frame(minHeight: 44).contentShape(.rect)
                }
                .buttonStyle(.feel)
                .accessibilityAddTraits(.isHeader)
                .accessibilityValue("\(feel.wrappedValue.title) feel")
                .accessibilityHint("Opens the feel switch")
                Spacer()
                action
            }
            .frame(minHeight: 60)
            .padding(.horizontal, 20)
            // A menu opened from here lies over the page.
            .zIndex(1)
            content
        }
        .padding(.bottom, 24)
    }
}

/// The search button and the names it can find.
struct SearchButton: View {
    @Environment(Demo.self) private var demo
    let place: String
    let names: [String]
    let found: (String) -> Void

    var body: some View {
        Button { demo.find(in: place, names: names, found: found) } label: { RoundIcon(name: "search") }
            .buttonStyle(.feel)
            .accessibilityLabel("Search")
    }
}

/// The add button, which becomes a menu.
struct AddMenu: View {
    @State private var isOpen = false
    let choices: [String]
    let add: (String) -> Void

    var body: some View {
        MenuMorph(isOpen: $isOpen, alignment: .topTrailing) {
            Icon(name: "add").foregroundStyle(Colour.ink).frame(width: 44, height: 44).accessibilityLabel("Add")
        } menu: {
            VStack(alignment: .leading, spacing: 0) {
                ForEach(choices, id: \.self) { choice in
                    Button {
                        isOpen = false
                        add(choice)
                    } label: {
                        Text(choice).text(.body).frame(width: 160, height: 52, alignment: .leading).contentShape(.rect)
                    }
                    .buttonStyle(.feel)
                }
            }
            .padding(.horizontal, 20)
            .padding(.vertical, 8)
        }
    }
}

struct Heading: View {
    let title: String

    var body: some View {
        Text(title).text(.heading).padding(.horizontal, 20).accessibilityAddTraits(.isHeader)
    }
}

struct Place: Identifiable, Equatable {
    let photo: String
    let name: String
    let detail: String
    let value: String
    var id: String { name }
}

struct PlaceRow: View {
    @Environment(\.dynamicTypeSize) private var typeSize
    let place: Place
    /// Leaves the photo out, for a row that puts its own there.
    var hasPhoto = true

    var body: some View {
        let layout = typeSize.isAccessibilitySize
            ? AnyLayout(VStackLayout(alignment: .leading, spacing: 8))
            : AnyLayout(HStackLayout(spacing: 12))
        layout {
            if hasPhoto {
                Photo(name: place.photo)
                    .frame(width: 72, height: 72)
                    .clipShape(.rect(cornerRadius: Radius.control, style: .continuous))
            }
            VStack(alignment: .leading, spacing: 4) {
                Text(place.name).text(.name)
                Text(place.detail).text(.small, Colour.inkSoft)
            }
            .multilineTextAlignment(.leading)
            .frame(maxWidth: .infinity, alignment: .leading)
            Text(place.value).text(.bodyStrong)
        }
        .contentShape(.rect)
        .spokenAsOne()
    }
}
