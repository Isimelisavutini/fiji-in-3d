import XCTest
@testable import VirtualCityCore

final class ClusteringTests: XCTestCase {
    let proj = CityProjection.suva
    func place(_ n: String, _ x: Double, _ z: Double) -> Place {
        Place(name: n, tag: "shop:test", point: CityPoint(x: x, z: z), projection: proj)
    }

    func testNearbyPlacesGroupAndFarOnesDont() {
        let ps = [place("A", 10, 10), place("B", 30, 20), place("C", 5000, 5000)]
        let cs = Clustering.clusters(ps, cellMetres: 200, projection: proj)
        XCTAssertEqual(cs.count, 2)
        XCTAssertEqual(cs.first { $0.count == 2 }?.centre, CityPoint(x: 20, z: 15))
    }

    func testEveryPlaceInExactlyOneCluster() throws {
        let ps = try CityMap.decode(fixture("suva-businesses.json")).places
        for cell in [0.0, 50, 400, 3000] {
            let cs = Clustering.clusters(ps, cellMetres: cell, projection: proj)
            XCTAssertEqual(cs.map(\.count).reduce(0, +), ps.count, "cell \(cell)")
            XCTAssertEqual(Set(cs.flatMap { $0.places.map(\.id) }).count, ps.count, "cell \(cell)")
        }
    }

    func testSameInputSameClusters() throws {
        let ps = try CityMap.decode(fixture("suva-businesses.json")).places
        XCTAssertEqual(Clustering.clusters(ps, cellMetres: 400, projection: proj),
                       Clustering.clusters(ps.reversed(), cellMetres: 400, projection: proj))
    }

    func testZoomedInShowsEveryPlace() {
        XCTAssertEqual(Clustering.cellSize(forVisibleSpan: 300), 0)
        XCTAssertEqual(Clustering.cellSize(forVisibleSpan: 12_000), 1000)
    }
}
