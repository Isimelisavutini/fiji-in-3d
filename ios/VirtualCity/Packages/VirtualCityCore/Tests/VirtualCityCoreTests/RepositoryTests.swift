import XCTest
@testable import VirtualCityCore

/// Loading, offline, bad answers and the cache, with a pretend network.
final class RepositoryTests: XCTestCase {
    let fixed = Date(timeIntervalSince1970: 1_765_000_000)

    func repo(_ t: FakeTransport, _ c: MemoryCache) -> PlacesRepository {
        let at = fixed
        return PlacesRepository(url: URL(string: "https://example.test/map.json")!, transport: t, cache: c, now: { at })
    }

    func testGoodAnswerIsShownAndCached() async throws {
        let cache = MemoryCache()
        let r = await repo(FakeTransport(data: try fixture("suva-businesses.json")), cache).load()
        let load = try r.get()
        XCTAssertEqual(load.source, .network)
        XCTAssertNil(load.problem)
        XCTAssertEqual(load.map.places.count, 317)
        XCTAssertEqual(cache.saves, 1)
        XCTAssertEqual(cache.stored?.savedAt, fixed)
    }

    func testOfflineFallsBackToTheCache() async throws {
        let old = Date(timeIntervalSince1970: 1_700_000_000)
        let cache = MemoryCache(CachedPayload(data: try fixture("suva-businesses.json"), savedAt: old))
        let load = try await repo(FakeTransport(fails: true), cache).load().get()
        XCTAssertEqual(load.source, .cache)
        XCTAssertEqual(load.problem, .offline)
        XCTAssertEqual(load.savedAt, old)
        XCTAssertEqual(cache.saves, 0)
    }

    func testOfflineWithNoCacheFails() async {
        let r = await repo(FakeTransport(fails: true), MemoryCache()).load()
        XCTAssertEqual(r.failure, .offline)
    }

    func testServerErrorIsReported() async {
        let r = await repo(FakeTransport(data: Data("oops".utf8), status: 503), MemoryCache()).load()
        XCTAssertEqual(r.failure, .http(503))
    }

    func testMalformedAnswerKeepsTheGoodCache() async throws {
        let good = CachedPayload(data: try fixture("suva-businesses.json"), savedAt: fixed)
        let cache = MemoryCache(good)
        let load = try await repo(FakeTransport(data: try fixture("malformed.json")), cache).load().get()
        XCTAssertEqual(load.source, .cache)
        XCTAssertEqual(load.problem, .malformed)
        XCTAssertEqual(cache.stored, good, "a bad answer must not replace the last good one")
    }

    func testEmptyAnswerDoesNotReplaceTheCache() async throws {
        let cache = MemoryCache()
        let r = await repo(FakeTransport(data: try fixture("empty.json")), cache).load()
        XCTAssertEqual(r.failure, .empty)
        XCTAssertEqual(cache.saves, 0)
    }
}

extension Result {
    var failure: Failure? { if case .failure(let f) = self { return f } else { return nil } }
}
