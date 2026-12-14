// swift-tools-version:5.9
// The iPhone app's logic that needs no screen: Suva data decoding, the city projection (same as the web's
// city/map/projection.js), search, clustering and the cached data loader. Tested on GitHub's macOS runners
// with `swift test` (see .github/workflows/ios.yml) and used by the app target in ios/VirtualCity.
import PackageDescription

let package = Package(
    name: "VirtualCityCore",
    platforms: [.iOS(.v17), .macOS(.v14)],
    products: [.library(name: "VirtualCityCore", targets: ["VirtualCityCore"])],
    targets: [
        .target(name: "VirtualCityCore"),
        .testTarget(
            name: "VirtualCityCoreTests",
            dependencies: ["VirtualCityCore"],
            resources: [.copy("Fixtures")]
        ),
    ]
)
