import CoreGraphics

/// The sums behind every drag, with no views in them, so they can be tested.
/// The React Native package has the same functions in `src/rules.ts`.
enum DragRule {
    /// Where it would be a moment from now. One number for slow drags and for flicks.
    static func projected(_ place: CGFloat, speed: CGFloat) -> CGFloat {
        place + speed * MotionTokens.Drags.lookAhead
    }

    /// Past an edge, the further you pull the less it moves. `room` is the size of the thing being pulled.
    static func resisted(_ pull: CGFloat, room: CGFloat) -> CGFloat {
        guard room > 0 else { return 0 }
        let part = room * (1 - 1 / (1 + abs(pull) * MotionTokens.Drags.resist / room))
        return pull < 0 ? -part : part
    }

    /// The other way round: the pull that would show as `shown`. Needed when it is caught past the edge.
    static func pull(shownAs shown: CGFloat, room: CGFloat) -> CGFloat {
        guard room > 0 else { return 0 }
        let part = min(abs(shown) / room, 0.99)
        let pull = room / MotionTokens.Drags.resist * (1 / (1 - part) - 1)
        return shown < 0 ? -pull : pull
    }

    /// Where a sheet goes when the finger lifts. Nil means it closes.
    /// `stops` are how far down it may rest, from 0 at fully open. `travel` is how far down closed is.
    static func sheetStop(y: CGFloat, speed: CGFloat, stops: [CGFloat], travel: CGFloat) -> CGFloat? {
        let lowest = stops.max() ?? 0
        let next = projected(y, speed: speed)
        if next >= lowest + (travel - lowest) * MotionTokens.Drags.closeAt { return nil }
        return stops.min { abs($0 - next) < abs($1 - next) } ?? 0
    }

    /// Which row a dragged row is over.
    static func slot(y: CGFloat, step: CGFloat, count: Int) -> Int {
        guard step > 0, count > 0 else { return 0 }
        return min(max(Int((y / step).rounded()), 0), count - 1)
    }

    /// How far a digit rolls to get from one figure to the next, the way the number is going.
    static func roll(from old: Int, to new: Int, isRising: Bool) -> Int {
        let up = ((new - old) % 10 + 10) % 10
        return isRising || up == 0 ? up : up - 10
    }

    /// When an item in a list starts. Past the last step they all arrive together.
    static func wait(index: Int) -> Double {
        Double(min(max(index, 0), Int(MotionTokens.Staggers.most) - 1)) * MotionTokens.Staggers.item
    }
}
