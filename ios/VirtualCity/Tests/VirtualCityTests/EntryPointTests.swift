import XCTest
@testable import VirtualCity

/// The pieces behind search, Directions and the Suva-only message, checked without the 3D city.
@MainActor
final class EntryPointTests: XCTestCase {
    // Shaped like the place list the app reads from the live city's "Go to…" menu
    let places: [CityPlace] = [
        CityPlace(id: "Downtown: Victoria Parade", name: "Downtown: Victoria Parade", isCity: true),
        CityPlace(id: "biz:Colonial War Memorial Hospital", name: "Colonial War Memorial Hospital", isCity: false),
        CityPlace(id: "biz:CWM HOSPITAL (Maternity Unit)", name: "CWM HOSPITAL (Maternity Unit)", isCity: false),
        CityPlace(id: "showcase:mhcc", name: "MHCC Mall · 3D showcase", isCity: false),
        CityPlace(id: "town:nadi:-103512.4:-37190.2", name: "Nadi town centre", isCity: true),
        CityPlace(id: "street:Victoria Parade", name: "Victoria Parade", isCity: false),
    ]

    func search(_ text: String) -> [String] { PlaceSearch.rank(places, query: text, limit: 10) { $0.name }.map(\.name) }

    func testSearchFindsTheHospitalByInitialsAndByName() {
        XCTAssertEqual(Set(search("cwm").prefix(2)), ["Colonial War Memorial Hospital", "CWM HOSPITAL (Maternity Unit)"])
        XCTAssertEqual(search("colonial war").first, "Colonial War Memorial Hospital")
        XCTAssertEqual(search("Nadi").first, "Nadi town centre")
        XCTAssertTrue(search("parade").contains("Victoria Parade"))
        XCTAssertTrue(search("  ").isEmpty)
    }

    func testPlaceKinds() {
        XCTAssertTrue(places[3].isShowcase)          // no Directions button on showcases
        XCTAssertFalse(places[1].isShowcase)
        XCTAssertTrue(places[4].isTown)
        XCTAssertNil(places[1].townPoint)
    }

    func testNadiIsOutsideTheSuvaDrivingArea() throws {
        // CityMapScreen.select: Directions on a town outside Suva shows the coverage message instead of a route
        let nadi = try XCTUnwrap(places[4].townPoint)
        XCTAssertEqual(nadi, CityPoint(x: -103512.4, z: -37190.2))
        XCTAssertFalse(nadi.inSuva)
        XCTAssertTrue(CityPoint(x: -10.7, z: -546).inSuva)  // CWM Hospital
    }

    func testBadTownIDsHaveNoPoint() {
        for id in ["town:nadi", "town:nadi:abc:1", "town:nadi:1:nan", "town:a:b:1:2"] {
            XCTAssertNil(CityPlace(id: id, name: "x", isCity: false).townPoint, id)
        }
    }

    func testPlaceListDecodesFromThePage() throws {
        let json = #"[{"id":"town:nadi:-1:2","name":"Nadi town centre","isCity":true}]"#
        let decoded = try JSONDecoder().decode([CityPlace].self, from: Data(json.utf8))
        XCTAssertEqual(decoded.first?.townPoint, CityPoint(x: -1, z: 2))
    }

    func testBundledRouterAndTripPlan() async throws {
        // Directions from Suva Bus Station (the default start) to CWM Hospital, on the road data inside the app
        let trip = DriveTrip(destination: TripDestination(place: places[1], point: CityPoint(x: -10.7, z: -546)))
        trip.stage = .plan
        await trip.calculate(from: CityPoint(x: -1040, z: -568))
        XCTAssertNil(trip.error)
        let route = try XCTUnwrap(trip.route)
        XCTAssertGreaterThan(route.distance, 1000)
        XCTAssertEqual(trip.remainingSeconds, route.seconds)
    }

    func testDisplayFormats() {
        XCTAssertEqual(TripDisplay.metres(44), "40 m")
        XCTAssertEqual(TripDisplay.metres(1260), "1.3 km")
        XCTAssertEqual(TripDisplay.time(30), "1 min")
        XCTAssertEqual(TripDisplay.time(3700), "1 hr 2 min")
    }
}
