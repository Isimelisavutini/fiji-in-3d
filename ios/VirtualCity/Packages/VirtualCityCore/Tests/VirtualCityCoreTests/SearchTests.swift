import XCTest
@testable import VirtualCityCore

final class SearchTests: XCTestCase {
    var search: PlaceSearch!
    var places: [Place] = []

    override func setUpWithError() throws {
        places = try CityMap.decode(fixture("suva-businesses.json")).places
        search = PlaceSearch(places)
    }

    func top(_ q: String) -> String? { search.search(q).first?.name }

    func testInitials() {
        // "cwm" is both the hospital's initials and the start of "CWM HOSPITAL (Maternity Unit)"; both belong at the top
        let names = search.search("cwm", limit: 2).map(\.name)
        XCTAssertTrue(names.contains("Colonial War Memorial Hospital"), "\(names)")
        XCTAssertTrue(names.contains("CWM HOSPITAL (Maternity Unit)"), "\(names)")
    }
    func testExactShortName() { XCTAssertEqual(top("mhcc"), "MHCC") }
    func testWordStarts() { XCTAssertEqual(top("col war mem"), "Colonial War Memorial Hospital") }
    func testShorterNamesFirst() { XCTAssertEqual(top("albert park"), "Albert Park") }
    func testCaseAndAccentsIgnored() { XCTAssertEqual(top("ALBÉRT PARK"), "Albert Park") }
    func testShortForms() { XCTAssertEqual(PlaceSearch.words("Ratu Sukuna Rd."), ["ratu", "sukuna", "road"]) }
    func testNothingForNonsenseOrBlank() {
        XCTAssertTrue(search.search("zzqxw").isEmpty)
        XCTAssertTrue(search.search("   ").isEmpty)
    }
    func testLimit() { XCTAssertEqual(search.search("a", limit: 5).count, 5) }

    func testEveryPlaceCanBeFoundByItsOwnName() {
        let missing = places.filter { p in !search.search(p.name, limit: 30).contains(where: { $0.id == p.id }) }
        XCTAssertTrue(missing.isEmpty, "not found: \(missing.prefix(5).map(\.name))")
    }
}

/// The ranking the app's search box uses on the 3D city's place list.
final class RankTests: XCTestCase {
    let names = ["Suva", "Nadi", "Colonial War Memorial Hospital", "CWM HOSPITAL (Maternity Unit)", "MHCC",
                 "Albert Park", "Suva Bus Station", "Lautoka"]

    func rank(_ q: String, limit: Int = 10) -> [String] { PlaceSearch.rank(names, query: q, limit: limit) { $0 } }

    func testExactNameFirst() { XCTAssertEqual(rank("suva").first, "Suva") }
    func testInitials() { XCTAssertEqual(Set(rank("cwm", limit: 2)), ["Colonial War Memorial Hospital", "CWM HOSPITAL (Maternity Unit)"]) }
    func testOldContainsHitsStillThere() {
        // the old search was a plain "name contains text"; every one of those hits must still come back
        for q in ["uva", "ospital", "di", "us St", "Park"] {
            let old = names.filter { $0.localizedStandardContains(q) }
            XCTAssertTrue(Set(old).isSubset(of: Set(rank(q))), "\(q): \(rank(q)) misses some of \(old)")
        }
    }
    func testNadi() { XCTAssertEqual(rank("Nadi"), ["Nadi"]) }
    func testBlankAndLimit() {
        XCTAssertTrue(rank("  ").isEmpty)
        XCTAssertEqual(rank("a", limit: 2).count, 2)
    }
}
