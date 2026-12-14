import XCTest
@testable import VirtualCityCore

/// The Suva pilot router on the real road data the app bundles (ios/VirtualCity/Sources/RouteData).
final class RouterTests: XCTestCase {
    static let busStation = CityPoint(x: -1040, z: -568)          // the app's "Suva Bus Station" start
    static let cwmHospital = CityPoint(x: -10.7, z: -546)         // web game position, landmarks-web.json
    static let albertPark = CityPoint(x: -953.1, z: 786.4)
    static let nadi = CityProjection.suva.point(LatLon(lat: -17.8031, lon: 177.4162))

    static let router: SuvaRoadRouter? = try? SuvaRoadRouter(dataURL: suvaRoadsURL)

    func router() throws -> SuvaRoadRouter { try XCTUnwrap(Self.router, "suva-roads.json did not load") }

    func testBusStationToCWMHospital() throws {
        let route = try router().route(from: Self.busStation, to: Self.cwmHospital)
        let straight = Self.busStation.distance(to: Self.cwmHospital)
        XCTAssertGreaterThan(route.distance, straight)
        XCTAssertLessThan(route.distance, straight * 2.5, "a detour far longer than the streets need")
        XCTAssertGreaterThan(route.seconds, 0)
        XCTAssertEqual(route.steps.first?.at, 0)
        XCTAssertEqual(route.steps.last?.icon, "flag.fill")
        XCTAssertLessThan(try XCTUnwrap(route.points.last).distance(to: Self.cwmHospital), 110)
        // distances and times only ever grow along the route
        XCTAssertEqual(route.distances, route.distances.sorted())
        XCTAssertEqual(route.times, route.times.sorted())
        XCTAssertEqual(route.steps.map(\.at), route.steps.map(\.at).sorted())
    }

    func testReverseTripAlsoWorks() throws {
        let route = try router().route(from: Self.cwmHospital, to: Self.busStation)
        XCTAssertGreaterThan(route.distance, Self.busStation.distance(to: Self.cwmHospital))
    }

    func testSameRouteEveryTime() throws {
        let a = try router().route(from: Self.busStation, to: Self.albertPark)
        let b = try router().route(from: Self.busStation, to: Self.albertPark)
        XCTAssertEqual(a.points, b.points)
    }

    func testNadiIsOutsideTheSuvaPilot() throws {
        XCTAssertFalse(Self.nadi.inSuva)
        XCTAssertThrowsError(try router().route(from: Self.busStation, to: Self.nadi)) {
            XCTAssertEqual($0 as? SuvaRoadRouter.Issue, .outsideSuva)
            XCTAssertEqual(($0 as? LocalizedError)?.errorDescription, "Driving trips are available within Suva for this test.")
        }
    }

    func testTooCloseAndOffRoad() throws {
        XCTAssertThrowsError(try router().route(from: Self.busStation, to: CityPoint(x: -1035, z: -566))) {
            XCTAssertEqual($0 as? SuvaRoadRouter.Issue, .samePlace)
        }
        // far out in Suva Harbour, well away from any mapped road
        XCTAssertThrowsError(try router().route(from: Self.busStation, to: CityPoint(x: -2400, z: 1800))) {
            XCTAssertEqual($0 as? SuvaRoadRouter.Issue, .awayFromRoad)
        }
    }

    func testMissingDataIsAClearError() {
        XCTAssertThrowsError(try SuvaRoadRouter(dataURL: nil)) { XCTAssertEqual($0 as? SuvaRoadRouter.Issue, .missingData) }
        XCTAssertThrowsError(try SuvaRoadRouter(dataURL: URL(fileURLWithPath: "/nonexistent/suva-roads.json")))
    }

    func testProgressAlongTheRoute() throws {
        let route = try router().route(from: Self.busStation, to: Self.cwmHospital)
        let i = route.points.count / 2
        let p = try XCTUnwrap(route.progress(at: route.points[i], near: route.distances[i] - 10))
        XCTAssertEqual(p.travelled, route.distances[i], accuracy: 0.5)
        XCTAssertLessThan(p.offset, 0.5)
        XCTAssertEqual(p.remainingSeconds, route.seconds - route.times[i], accuracy: 0.5)
        // the far end of the route is outside the search window near the start, so a fix can't jump there
        let end = try XCTUnwrap(route.points.last)
        if route.distance > 400, let early = route.progress(at: end, near: 0) {
            XCTAssertLessThan(early.travelled, 300)
        }
    }

    func testProjectionMatchesTheOldAppFormula() {
        // the app used this inline formula before it moved to CityProjection.suva
        let lat = -18.1350621, lon = 178.4348989
        let old = CityPoint(x: (lon - 178.435) * 111320 * cos(-18.140 * .pi / 180), z: (-18.140 - lat) * 110574)
        let new = CityProjection.suva.point(LatLon(lat: lat, lon: lon))
        XCTAssertEqual(old.x, new.x, accuracy: 1e-9)
        XCTAssertEqual(old.z, new.z, accuracy: 1e-9)
    }
}

/// ios/VirtualCity/Sources/RouteData/suva-roads.json, found from this file so the tests use the app's own copy.
let suvaRoadsURL = URL(fileURLWithPath: #filePath)
    .deletingLastPathComponent()  // .../Tests/VirtualCityCoreTests
    .deletingLastPathComponent()  // .../VirtualCityCore/Tests
    .deletingLastPathComponent()  // .../Packages/VirtualCityCore
    .deletingLastPathComponent()  // .../VirtualCity/Packages
    .deletingLastPathComponent()  // ios/VirtualCity
    .appendingPathComponent("Sources/RouteData/suva-roads.json")
