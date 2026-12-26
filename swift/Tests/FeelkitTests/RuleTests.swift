import SwiftUI
import XCTest
@testable import Feelkit

/// The same cases are in `react-native/tests/rules.test.ts`, read from one file.
final class RuleTests: XCTestCase {
    private struct Cases: Decodable {
        struct Sheet: Decodable { let y, speed, travel: CGFloat; let stops: [CGFloat]; let stop: CGFloat? }
        struct Resist: Decodable { let pull, room, shown: CGFloat }
        struct Slot: Decodable { let y, step: CGFloat; let count, slot: Int }
        struct Roll: Decodable { let from, to: Int; let isRising: Bool; let roll: Int }
        struct Wait: Decodable { let index: Int; let ms: Double }
        let sheet: [Sheet], resist: [Resist], slot: [Slot], roll: [Roll], wait: [Wait]
    }

    private func cases() throws -> Cases {
        let url = URL(fileURLWithPath: #filePath).deletingLastPathComponent()
            .appendingPathComponent("../../../tokens/rule-cases.json")
        return try JSONDecoder().decode(Cases.self, from: Data(contentsOf: url))
    }

    func testEveryRuleMatchesTheSharedCases() throws {
        let all = try cases()
        for c in all.sheet {
            XCTAssertEqual(DragRule.sheetStop(y: c.y, speed: c.speed, stops: c.stops, travel: c.travel), c.stop, "\(c)")
        }
        for c in all.resist {
            let shown = DragRule.resisted(c.pull, room: c.room)
            XCTAssertEqual(shown, c.shown, accuracy: 0.01, "\(c)")
            XCTAssertEqual(DragRule.pull(shownAs: shown, room: c.room), c.pull, accuracy: 0.01, "\(c)")
        }
        for c in all.slot { XCTAssertEqual(DragRule.slot(y: c.y, step: c.step, count: c.count), c.slot, "\(c)") }
        for c in all.roll { XCTAssertEqual(DragRule.roll(from: c.from, to: c.to, isRising: c.isRising), c.roll, "\(c)") }
        for c in all.wait { XCTAssertEqual(DragRule.wait(index: c.index) * 1000, c.ms, accuracy: 0.001, "\(c)") }
    }

    @MainActor
    func testAMoverCanBeCaughtPartWay() async throws {
        let mover = Mover()
        var arrivals = 0
        mover.go(to: 400, spring: MotionTokens.Springs.calm) { arrivals += 1 }
        try await Task.sleep(for: .milliseconds(150))
        let caught = mover.grab()
        XCTAssertGreaterThan(caught, 0)
        XCTAssertLessThan(caught, 400)
        XCTAssertNil(mover.glide)
        try await Task.sleep(for: .milliseconds(100))
        XCTAssertEqual(mover.value(), caught, "It must stay where it was caught")

        mover.go(to: 0, spring: MotionTokens.Springs.return) { arrivals += 10 }
        try await Task.sleep(for: .milliseconds(700))
        XCTAssertEqual(mover.value(), 0)
        XCTAssertEqual(arrivals, 10, "The move that was caught must not report an arrival")
    }

    @MainActor
    func testAKickMovesAndComesHome() {
        let kick = Glide(from: 0, to: 0, speed: MotionTokens.Kicks.shake, spring: MotionTokens.Springs.shake, began: .now)
        let places = (0..<60).map { kick.value(at: kick.began.addingTimeInterval(Double($0) / 120)) }
        XCTAssertEqual(places.max() ?? 0, 10, accuracy: 1.5)
        XCTAssertLessThan(places.min() ?? 0, -4)
        XCTAssertEqual(kick.value(at: kick.began.addingTimeInterval(1)), 0, accuracy: 0.1)
    }

    func testEveryFeelLeavesFasterThanItArrives() {
        for feel in Feel.allCases {
            XCTAssertLessThan(feel.leave.settlingDuration, feel.move.settlingDuration, "\(feel)")
        }
    }
}
