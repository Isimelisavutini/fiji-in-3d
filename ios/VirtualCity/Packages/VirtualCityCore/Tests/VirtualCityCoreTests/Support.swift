import Foundation
import XCTest
@testable import VirtualCityCore

/// Reads a file from Tests/VirtualCityCoreTests/Fixtures.
func fixture(_ name: String) throws -> Data {
    let url = try XCTUnwrap(Bundle.module.url(forResource: name, withExtension: nil, subdirectory: "Fixtures"),
                            "missing fixture \(name)")
    return try Data(contentsOf: url)
}

/// A pretend network: returns what it is told to, or fails like a dropped connection.
struct FakeTransport: HTTPTransport {
    var data = Data()
    var status = 200
    var fails = false
    func get(_ url: URL) async throws -> (Data, Int) {
        if fails { throw URLError(.notConnectedToInternet) }
        return (data, status)
    }
}

/// A cache in memory.
final class MemoryCache: PlacesCache, @unchecked Sendable {
    var stored: CachedPayload?
    var saves = 0
    init(_ stored: CachedPayload? = nil) { self.stored = stored }
    func load() -> CachedPayload? { stored }
    func save(_ payload: CachedPayload) { stored = payload; saves += 1 }
}
