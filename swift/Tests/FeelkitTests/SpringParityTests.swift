import Feelkit
import SwiftUI
import XCTest

final class SpringParityTests: XCTestCase {
    private struct Fixtures: Decodable {
        struct Expected: Decodable {
            let stiffness, damping, mass: Double
            let positions: [Double]
        }
        let stepSeconds, tolerance: Double
        let springs: [String: Expected]
    }

    private let shipped: [String: Spring] = [
        "calm": MotionTokens.Springs.calm,
        "snappy": MotionTokens.Springs.snappy,
        "playful": MotionTokens.Springs.playful,
        "lively": MotionTokens.Springs.lively,
        "return": MotionTokens.Springs.return,
        "shake": MotionTokens.Springs.shake,
    ]

    func testAppleSpringMatchesTheSharedCurve() throws {
        let url = URL(fileURLWithPath: #filePath)
            .deletingLastPathComponent()
            .appendingPathComponent("../../../tokens/spring-fixtures.json")
        let fixtures = try JSONDecoder().decode(Fixtures.self, from: Data(contentsOf: url))
        XCTAssertEqual(Set(shipped.keys), Set(fixtures.springs.keys), "Every spring needs a parity check")

        for (name, expected) in fixtures.springs {
            let spring = try XCTUnwrap(shipped[name])
            XCTAssertEqual(spring.stiffness, expected.stiffness, accuracy: 1e-6, "\(name) stiffness")
            XCTAssertEqual(spring.damping, expected.damping, accuracy: 1e-6, "\(name) damping")
            XCTAssertEqual(spring.mass, expected.mass, accuracy: 1e-6, "\(name) mass")

            XCTAssertFalse(expected.positions.isEmpty)
            for (index, position) in expected.positions.enumerated() {
                let time = Double(index) * fixtures.stepSeconds
                let actual = spring.value(target: 1.0, initialVelocity: 0.0, time: time)
                XCTAssertEqual(actual, position, accuracy: fixtures.tolerance, "\(name) at \(time)s")
            }
        }
    }
}
