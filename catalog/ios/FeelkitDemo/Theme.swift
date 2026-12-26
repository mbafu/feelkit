import SwiftUI

// Colours, type and glass from the Feelkit design system. The Expo app has the same values in src/theme.ts.
// Springs are not here. They come from MotionTokens.

enum Colour {
    static let canvas = Color(dark: 0x0B0C0C, light: 0xF1F3F2)
    static let surface = Color(dark: 0x161818, light: 0xFFFFFF)
    static let surfaceRaised = Color(dark: 0x232626, light: 0xE4E8E6)
    static let line = Color(dark: 0x373B3B, light: 0xD0D5D3)
    static let ink = Color(dark: 0xF5F7F6, light: 0x101212)
    static let inkSoft = Color(dark: 0xA3A9A8, light: 0x565C5B)
    static let picked = Color(dark: 0xFFFFFF, 0.16, light: 0x101212, 0.09)
    static let photoInk = Color(dark: 0xFFFFFF, light: 0xFFFFFF)
    static let photoScrim = Color(dark: 0x0B0C0C, 0.72, light: 0x0B0C0C, 0.72)

    static let glassTint = Color(dark: 0x14560A, 0.72, light: 0x125402, 0.88)
    static let glassTintSolid = Color(dark: 0x14560A, light: 0x125402)
    static let glassTintLight = Color(dark: 0x7DFF38, 0.48, light: 0x68E824, 0.36)
    static let glassTintEdge = Color(dark: 0xD8FFC2, 0.85, light: 0xC4FFA3, 0.95)
    static let glassTintCast = Color(dark: 0x7DFF38, 0.20, light: 0x3FA80F, 0.34)
    static let glassClear = Color(dark: 0xFFFFFF, 0.09, light: 0xFFFFFF, 0.58)
    static let glassClearEdge = Color(dark: 0xFFFFFF, 0.34, light: 0x101212, 0.16)
    static let glassSheet = Color(dark: 0x161818, 0.80, light: 0xFFFFFF, 0.86)
}

enum Radius {
    static let control: CGFloat = 14
    static let card: CGFloat = 28
}

extension Color {
    init(dark: UInt32, _ darkAlpha: CGFloat = 1, light: UInt32, _ lightAlpha: CGFloat = 1) {
        self.init(uiColor: UIColor { traits in
            let isDark = traits.userInterfaceStyle == .dark
            let hex = isDark ? dark : light
            return UIColor(
                red: CGFloat((hex >> 16) & 0xFF) / 255,
                green: CGFloat((hex >> 8) & 0xFF) / 255,
                blue: CGFloat(hex & 0xFF) / 255,
                alpha: isDark ? darkAlpha : lightAlpha
            )
        })
    }
}

enum TextStyle {
    case number, title, name, heading, body, bodyStrong, small, label, code

    struct Spec {
        let font: Face
        let size: CGFloat
        /// Line height and letter spacing are shares of the size, as they are in the design system.
        let lineHeight: CGFloat
        let spacing: CGFloat
        let scale: Font.TextStyle
    }

    var spec: Spec {
        switch self {
        case .number: Spec(font: .display, size: 44, lineHeight: 1.00, spacing: -0.02, scale: .largeTitle)
        case .title: Spec(font: .display, size: 30, lineHeight: 1.08, spacing: -0.015, scale: .title)
        case .name: Spec(font: .display, size: 20, lineHeight: 1.15, spacing: -0.01, scale: .title3)
        case .heading: Spec(font: .sansSemiBold, size: 20, lineHeight: 1.25, spacing: -0.005, scale: .title3)
        case .body: Spec(font: .sans, size: 17, lineHeight: 1.40, spacing: 0, scale: .body)
        case .bodyStrong: Spec(font: .sansSemiBold, size: 17, lineHeight: 1.30, spacing: 0, scale: .headline)
        case .small: Spec(font: .sansMedium, size: 14, lineHeight: 1.35, spacing: 0, scale: .subheadline)
        case .label: Spec(font: .monoMedium, size: 12, lineHeight: 1.30, spacing: 0.04, scale: .caption)
        case .code: Spec(font: .mono, size: 12, lineHeight: 1.65, spacing: -0.03, scale: .caption)
        }
    }
}

enum Face {
    case display, sans, sansMedium, sansSemiBold, mono, monoMedium

    var name: String {
        switch self {
        case .display: "SpecialGothicExpandedOne-Regular"
        case .sans: "InstrumentSans-Regular"
        case .sansMedium: "InstrumentSans-Medium"
        case .sansSemiBold: "InstrumentSans-SemiBold"
        case .mono: "MartianMono-Regular"
        case .monoMedium: "MartianMono-Medium"
        }
    }

    /// Ascent plus descent from the font file, as a share of the size.
    var naturalLineHeight: CGFloat {
        switch self {
        case .display: 1.30
        case .sans, .sansMedium, .sansSemiBold: 1.22
        case .mono, .monoMedium: 1.20
        }
    }
}

extension Text {
    func text(_ style: TextStyle, _ colour: Color = Colour.ink) -> some View {
        modifier(TextStyleModifier(spec: style.spec, colour: colour))
    }
}

private struct TextStyleModifier: ViewModifier {
    @ScaledMetric private var size: CGFloat
    private let spec: TextStyle.Spec
    private let colour: Color

    init(spec: TextStyle.Spec, colour: Color) {
        _size = ScaledMetric(wrappedValue: spec.size, relativeTo: spec.scale)
        self.spec = spec
        self.colour = colour
    }

    func body(content: Content) -> some View {
        content
            .font(.custom(spec.font.name, fixedSize: size))
            .tracking(size * spec.spacing)
            .lineHeight(.multiple(factor: spec.lineHeight))
            .foregroundStyle(colour)
            // SwiftUI adds or trims line height below the letters only. This centres them in the line.
            .offset(y: size * (spec.lineHeight - spec.font.naturalLineHeight) / 2)
    }
}

enum GlassKind {
    /// Second buttons and round buttons.
    case clear
    /// The mini player and the message field.
    case bar
}

extension View {
    func glass(_ kind: GlassKind) -> some View { modifier(GlassSurface(kind: kind)) }
    func greenGlass() -> some View { modifier(GreenGlass()) }
}

private struct GlassSurface: ViewModifier {
    @Environment(\.accessibilityReduceTransparency) private var isSolid
    let kind: GlassKind

    func body(content: Content) -> some View {
        if isSolid {
            content
                .background(kind == .clear ? Colour.surfaceRaised : Colour.surface, in: .capsule)
                .overlay(Capsule().strokeBorder(Colour.inkSoft))
        } else {
            content
                .background(kind == .clear ? Colour.glassClear : Colour.glassSheet, in: .capsule)
                .glassEffect(.regular, in: .capsule)
                .overlay(Capsule().strokeBorder(Colour.glassClearEdge))
                .shadow(color: .black.opacity(0.1), radius: 8, y: 4)
        }
    }
}

/// The main button. One on a screen, never on anything else.
private struct GreenGlass: ViewModifier {
    @Environment(\.accessibilityReduceTransparency) private var isSolid

    func body(content: Content) -> some View {
        if isSolid {
            content
                .background(Colour.glassTintSolid, in: .capsule)
                .overlay(Capsule().strokeBorder(Colour.glassTintEdge, lineWidth: 1.25))
        } else {
            content
                .background { layers.clipShape(.capsule) }
                .glassEffect(.clear, in: .capsule)
                .overlay(Capsule().strokeBorder(edge, lineWidth: 1.25))
                .shadow(color: Colour.glassTintCast, radius: 9, y: 8)
        }
    }

    private var layers: some View {
        GeometryReader { proxy in
            let size = proxy.size
            ZStack {
                Colour.glassTint
                glow(Colour.glassTintLight, centre: CGPoint(x: 0.5, y: 1.15), reach: CGSize(width: 0.81, height: 0.625), in: size)
                glow(Color(dark: 0xE6FFD6, 0.26, light: 0xE6FFD6, 0.26), centre: CGPoint(x: 0.18, y: 0), reach: CGSize(width: 0.49, height: 0.79), in: size)
                Capsule()
                    .stroke(Colour.glassTintLight, lineWidth: 6)
                    .blur(radius: 4.5)
                    .offset(y: -3)
            }
        }
    }

    private func glow(_ colour: Color, centre: CGPoint, reach: CGSize, in size: CGSize) -> some View {
        EllipticalGradient(colors: [colour, colour.opacity(0)])
            .frame(width: size.width * reach.width * 2, height: size.height * reach.height * 2)
            .position(x: size.width * centre.x, y: size.height * centre.y)
    }

    private var edge: LinearGradient {
        let lit = Color(dark: 0xD8FFC2, light: 0xD8FFC2)
        return LinearGradient(stops: [
            .init(color: Colour.glassTintEdge, location: 0),
            .init(color: lit.opacity(0.12), location: 0.40),
            .init(color: lit.opacity(0.12), location: 0.62),
            .init(color: lit.opacity(0.60), location: 1),
        ], startPoint: .topLeading, endPoint: .bottomTrailing)
    }
}
