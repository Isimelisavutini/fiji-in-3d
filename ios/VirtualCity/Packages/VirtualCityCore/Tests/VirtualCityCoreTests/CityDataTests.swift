import XCTest
@testable import VirtualCityCore

final class CityDataTests: XCTestCase {
    func testTheRealSuvaPlacesAllDecode() throws {
        let map = try CityMap.decode(fixture("suva-businesses.json"))
        XCTAssertEqual(map.places.count, 317)
        XCTAssertEqual(map.origin, LatLon(lat: -18.14, lon: 178.435))
        XCTAssertEqual(map.projection, CityProjection.suva, "the deployed origin should match the web game's")
        XCTAssertNotNil(map.attribution)
        let cwm = try XCTUnwrap(map.places.first { $0.name == "Colonial War Memorial Hospital" })
        XCTAssertEqual(cwm.coordinate.lat, -18.1350621, accuracy: 1e-6)
    }

    func testBadEntriesAreSkippedNotFatal() throws {
        let map = try CityMap.decode(fixture("partly-bad.json"))
        // two good entries; no position, empty name, not an object and text coordinates are skipped
        XCTAssertEqual(map.places.count, 2)
    }

    func testMalformedJSONIsRefused() throws {
        XCTAssertThrowsError(try CityMap.decode(fixture("malformed.json"))) { XCTAssertEqual($0 as? CityDataError, .malformed) }
    }

    func testMissingOriginIsRefused() throws {
        XCTAssertThrowsError(try CityMap.decode(fixture("missing-origin.json"))) { XCTAssertEqual($0 as? CityDataError, .malformed) }
    }

    func testNotJSONAtAllIsRefused() {
        XCTAssertThrowsError(try CityMap.decode(Data("<html>Gateway timeout</html>".utf8)))
    }

    func testEmptyListDecodes() throws {
        XCTAssertEqual(try CityMap.decode(fixture("empty.json")).places.count, 0)
    }

    func testCategoryNames() {
        XCTAssertEqual(Place.categoryName("amenity:fast_food"), "Fast food")
        XCTAssertEqual(Place.categoryName("shop:supermarket"), "Supermarket")
        XCTAssertEqual(Place.categoryName(nil), "Place")
    }
}
