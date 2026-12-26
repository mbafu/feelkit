// swift-tools-version: 6.0
import PackageDescription

// At the top of the repo because Xcode only installs a package from a Git link when this file is here.
let package = Package(
    name: "Feelkit",
    platforms: [.iOS(.v17), .macOS(.v14)],
    products: [.library(name: "Feelkit", targets: ["Feelkit"])],
    targets: [
        .target(name: "Feelkit", path: "swift/Sources/Feelkit"),
        .testTarget(name: "FeelkitTests", dependencies: ["Feelkit"], path: "swift/Tests/FeelkitTests"),
    ],
    swiftLanguageModes: [.v5]
)
