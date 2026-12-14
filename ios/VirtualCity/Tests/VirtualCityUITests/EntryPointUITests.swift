import XCTest

/// Drives the real app and the live 3D city (virtual-city-kappa.vercel.app), the way QA does on the iPhone:
/// search, Directions from the result list and from the place card, the Suva-only message for Nadi,
/// and saying "Don't Allow" to location when starting a trip.
final class EntryPointUITests: XCTestCase {
    var app: XCUIApplication!

    override func setUpWithError() throws {
        continueAfterFailure = false
        app = XCUIApplication()
        app.launch()
    }

    /// The search box is enabled only after the app has read the city's place list, i.e. the 3D map is ready.
    @discardableResult
    func waitForMap(file: StaticString = #filePath, line: UInt = #line) -> XCUIElement {
        let field = app.textFields["Search places or streets"]
        XCTAssertTrue(field.waitForExistence(timeout: 30), "no search box", file: file, line: line)
        let deadline = Date().addingTimeInterval(180)
        while !field.isEnabled && Date() < deadline {
            let failed = app.staticTexts["Couldn’t load Virtual City"]
            if failed.exists {
                let code = app.staticTexts.matching(NSPredicate(format: "label BEGINSWITH 'VC-MAP'")).firstMatch
                XCTFail("3D map failed to load: \(code.exists ? code.label : "no code")", file: file, line: line)
                return field
            }
            _ = field.waitForExistence(timeout: 2)
        }
        XCTAssertTrue(field.isEnabled, "3D map not ready after 180 s", file: file, line: line)
        return field
    }

    func type(_ text: String) {
        let field = waitForMap()
        field.tap()
        field.typeText(text)
    }

    func element(_ label: String) -> XCUIElement {
        app.descendants(matching: .any).matching(NSPredicate(format: "label == %@", label)).firstMatch
    }

    func testDirectionsFromSearchResults() {
        type("cwm")
        let directions = app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'Directions to '")).firstMatch
        XCTAssertTrue(directions.waitForExistence(timeout: 10), "no Directions button in the results")
        directions.tap()
        XCTAssertTrue(app.buttons["Start trip"].waitForExistence(timeout: 45), "no route preview")
        XCTAssertTrue(element("Suva Bus Station").exists || app.buttons["Starting point, Suva Bus Station"].exists)
        app.buttons["Steps"].tap()
        XCTAssertTrue(app.navigationBars["Driving steps"].waitForExistence(timeout: 5))
        app.buttons["Done"].tap()
    }

    func testDirectionsFromPlaceCard() {
        type("Colonial War Memorial")
        let result = app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'Colonial War Memorial Hospital'")).firstMatch
        XCTAssertTrue(result.waitForExistence(timeout: 10), "hospital not in the results")
        result.tap()
        let card = app.buttons["Directions"]
        XCTAssertTrue(card.waitForExistence(timeout: 30), "no place card")
        card.tap()
        XCTAssertTrue(app.buttons["Start trip"].waitForExistence(timeout: 45), "no route preview")
        app.buttons["Close trip panel"].tap()
        XCTAssertTrue(waitForMap().exists)
    }

    func testNadiShowsTheSuvaCoverageMessage() {
        type("Nadi")
        let directions = app.buttons["Directions to Nadi town centre"]
        XCTAssertTrue(directions.waitForExistence(timeout: 10), "no Directions for Nadi")
        directions.tap()
        XCTAssertTrue(element("Driving directions are available within Suva for this test.").waitForExistence(timeout: 20))
        XCTAssertTrue(app.buttons["View 3D map"].exists)
        XCTAssertFalse(app.buttons["Start trip"].exists)
    }

    func testDontAllowLocationKeepsTheRoutePreview() {
        type("cwm")
        let directions = app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'Directions to '")).firstMatch
        XCTAssertTrue(directions.waitForExistence(timeout: 10))
        directions.tap()
        let start = app.buttons["Start trip"]
        XCTAssertTrue(start.waitForExistence(timeout: 45))
        start.tap()
        let consent = app.alerts["Use your location?"]
        XCTAssertTrue(consent.waitForExistence(timeout: 10), "the app's own Allow / Don't Allow choice did not appear")
        consent.buttons["Don’t Allow"].tap()
        XCTAssertTrue(start.waitForExistence(timeout: 10), "trip did not go back to the preview")
        XCTAssertFalse(app.buttons["End trip"].exists)
    }
}
