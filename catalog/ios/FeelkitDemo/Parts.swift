import SwiftUI

// Pieces used on more than one tab. Drawn controls that do nothing yet are hidden from VoiceOver
// or read as plain text. Make each one a real button when its recipe arrives.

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
struct TabPage<Content: View>: View {
    @Environment(\.feel) private var feel
    @State private var isPickingFeel = false
    let title: String
    let action: String
    @ViewBuilder let content: Content

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 0) {
                HStack(spacing: 12) {
                    Button { isPickingFeel = true } label: {
                        Text(title).text(.number).frame(minHeight: 44).contentShape(.rect)
                    }
                    .buttonStyle(.plain)
                    .accessibilityAddTraits(.isHeader)
                    .accessibilityValue("\(feel.wrappedValue.title) feel")
                    .accessibilityHint("Opens the feel switch")
                    Spacer()
                    RoundIcon(name: action)
                }
                .frame(minHeight: 60)
                .padding(.horizontal, 20)
                content
            }
            .padding(.bottom, 24)
        }
        .background(Colour.canvas)
        .sheet(isPresented: $isPickingFeel) { FeelSheet() }
    }
}

struct Heading: View {
    let title: String

    var body: some View {
        Text(title).text(.heading).padding(.horizontal, 20).accessibilityAddTraits(.isHeader)
    }
}

struct Place: Identifiable {
    let photo: String
    let name: String
    let detail: String
    let value: String
    var id: String { name }
}

struct PlaceRows: View {
    let places: [Place]

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            ForEach(places) { PlaceRow(place: $0) }
        }
        .padding(.horizontal, 20)
    }
}

private struct PlaceRow: View {
    @Environment(\.dynamicTypeSize) private var typeSize
    let place: Place

    var body: some View {
        let layout = typeSize.isAccessibilitySize
            ? AnyLayout(VStackLayout(alignment: .leading, spacing: 8))
            : AnyLayout(HStackLayout(spacing: 12))
        layout {
            Photo(name: place.photo)
                .frame(width: 72, height: 72)
                .clipShape(.rect(cornerRadius: Radius.control, style: .continuous))
            VStack(alignment: .leading, spacing: 4) {
                Text(place.name).text(.name)
                Text(place.detail).text(.small, Colour.inkSoft)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            Text(place.value).text(.bodyStrong)
        }
        .spokenAsOne()
    }
}
