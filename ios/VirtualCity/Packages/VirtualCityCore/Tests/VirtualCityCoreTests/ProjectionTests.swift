import XCTest
@testable import VirtualCityCore

/// The phone must put places where the web game puts them (city/map/projection.js).
final class ProjectionTests: XCTestCase {
    struct Landmark: Decodable { let name: String; let x: Double; let z: Double; let lat: Double; let lon: Double }

    func testSuvaLandmarksMatchTheWeb() throws {
        let landmarks = try JSONDecoder().decode([Landmark].self, from: fixture("landmarks-web.json"))
        XCTAssertEqual(landmarks.count, 5)
        for l in landmarks {
            let ll = CityProjection.suva.latLon(CityPoint(x: l.x, z: l.z))
            XCTAssertEqual(ll.lat, l.lat, accuracy: 1e-6, l.name)
            XCTAssertEqual(ll.lon, l.lon, accuracy: 1e-6, l.name)
        }
    }

    func testLatLonToMetresMatchesTheWeb() {
        // node: toXZ(-18.2, 178.6) -> { x: 17454.89475266697, z: 6634.439999999859 }
        let p = CityProjection.suva.point(LatLon(lat: -18.2, lon: 178.6))
        XCTAssertEqual(p.x, 17454.89475266697, accuracy: 1e-6)
        XCTAssertEqual(p.z, 6634.44, accuracy: 1e-6)
    }

    func testRoundTrip() {
        let start = CityPoint(x: -4321.5, z: 987.25)
        let back = CityProjection.suva.point(CityProjection.suva.latLon(start))
        XCTAssertEqual(back.x, start.x, accuracy: 1e-6)
        XCTAssertEqual(back.z, start.z, accuracy: 1e-6)
    }

    func testNorthIsMinusZ() {
        let north = CityProjection.suva.point(LatLon(lat: -18.13, lon: 178.435))
        XCTAssertLessThan(north.z, 0)
        XCTAssertEqual(north.x, 0, accuracy: 1e-9)
    }
}
