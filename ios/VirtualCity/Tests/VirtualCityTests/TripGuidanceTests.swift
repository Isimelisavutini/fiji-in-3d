import CoreLocation
import XCTest
@testable import VirtualCity

/// DriveTrip guidance on the bundled Suva roads, Suva Bus Station -> CWM Hospital, driven with simulated fixes.
@MainActor
final class TripGuidanceTests: XCTestCase {
    var trip: DriveTrip!
    var route: TripRoute!

    override func setUp() async throws {
        let place = CityPlace(id: "biz:Colonial War Memorial Hospital", name: "Colonial War Memorial Hospital", isCity: false)
        trip = DriveTrip(destination: TripDestination(place: place, point: Sim.cwmHospital))
        trip.stage = .plan
        await trip.calculate(from: Sim.busStation)
        route = try XCTUnwrap(trip.route, trip.error ?? "no route")
        trip.start()
    }

    @discardableResult
    func drive(to distance: Double, accuracy: Double = 8) async -> Bool {
        await trip.update(Sim.fix(Sim.along(route, distance), accuracy: accuracy))
    }

    /// Drives along the route in 100 m steps (guidance only looks a little ahead of where you were).
    func driveAlong(until distance: Double) async {
        var d = max(0, trip.travelled)
        while d < distance {
            await drive(to: d)
            d += 100
        }
    }

    /// A point on another Suva road, at least 60 m from this route: where a missed turn takes you.
    func offRoutePoint() async throws -> CityPoint {
        let other = try SuvaRoadRouter.bundled().route(from: Sim.busStation, to: Sim.albertPark)
        let point = stride(from: 0, to: other.distance, by: 10).lazy.map { Sim.along(other, $0) }
            .first { Sim.offset($0, from: self.route) > 60 }
        return try XCTUnwrap(point, "the Albert Park route never leaves the CWM route")
    }

    func testWaitsForGPSThenGuides() async {
        XCTAssertEqual(trip.stage, .drive)
        XCTAssertTrue(trip.waitingForGPS)
        await drive(to: 0)
        XCTAssertFalse(trip.waitingForGPS)
        XCTAssertNil(trip.error)
        await drive(to: 120)
        XCTAssertEqual(trip.travelled, 120, accuracy: 1)
        XCTAssertEqual(trip.remaining, route.distance - 120, accuracy: 1)
        XCTAssertLessThan(trip.remainingSeconds, route.seconds)
    }

    func testProgressNeverRunsBackwards() async {
        await drive(to: 200)
        await drive(to: 150)   // GPS jitter or a short reverse
        XCTAssertEqual(trip.travelled, 200, accuracy: 1)
    }

    func testSkippingAheadAlongTheRouteIsAccepted() async throws {
        await drive(to: 0)
        let first = try XCTUnwrap(trip.nextStep)
        await drive(to: 180)
        XCTAssertEqual(trip.travelled, 180, accuracy: 1)
        XCTAssertFalse(trip.offRoute)
        if first.at < 160 { XCTAssertNotEqual(trip.nextStep?.at, first.at, "a passed turn is no longer the next step") }
    }

    func testInaccurateFixPausesThenGuidanceResumes() async {
        await drive(to: 50)
        await drive(to: 60, accuracy: 120)
        XCTAssertTrue(trip.waitingForGPS, "guidance pauses on a poor fix")
        XCTAssertEqual(trip.travelled, 50, accuracy: 1)
        await drive(to: 80)
        XCTAssertFalse(trip.waitingForGPS)
        XCTAssertEqual(trip.travelled, 80, accuracy: 1)
    }

    func testGPSPauseWhenLeavingTheAppThenResume() async {
        await drive(to: 100)
        trip.pauseGPS()   // CityMapScreen calls this when the app goes to the background or the map reloads
        XCTAssertTrue(trip.waitingForGPS)
        await drive(to: 130)
        XCTAssertFalse(trip.waitingForGPS)
        XCTAssertEqual(trip.travelled, 130, accuracy: 1)
    }

    func testStaleOrRepeatedFixesAreIgnored() async {
        _ = await trip.update(Sim.fix(Sim.along(route, 40), age: 15))
        XCTAssertTrue(trip.waitingForGPS, "a 15 s old fix does not start guidance")
        // the map re-sends its last fix after a reload; two copies of one fix must not finish the trip
        await driveAlong(until: route.distance - 40)
        let nearEnd = Sim.fix(Sim.along(route, route.distance - 8))
        _ = await trip.update(nearEnd)
        _ = await trip.update(nearEnd)
        XCTAssertEqual(trip.stage, .drive)
        await drive(to: route.distance - 5)
        XCTAssertEqual(trip.stage, .arrived)
    }

    func testArrivalNeedsTwoGoodFixesAndThenStaysFinished() async throws {
        await driveAlong(until: route.distance - 40)
        await drive(to: route.distance - 10)
        XCTAssertEqual(trip.stage, .drive, "one fix is not enough")
        await drive(to: route.distance - 6, accuracy: 40)
        XCTAssertEqual(trip.stage, .drive, "a ±40 m fix can't confirm arrival")
        await drive(to: route.distance - 4)
        await drive(to: route.distance - 2)
        XCTAssertEqual(trip.stage, .arrived)
        // late events after arrival: more fixes, an off-route fix, a GPS pause
        let points = trip.route?.points
        let away = try await offRoutePoint()
        for _ in 0..<4 {
            let repaint = await trip.update(Sim.fix(away))
            XCTAssertFalse(repaint)
        }
        await drive(to: 10)
        trip.pauseGPS()
        XCTAssertEqual(trip.stage, .arrived, "a delayed event must not reopen a finished trip")
        XCTAssertEqual(trip.route?.points, points)
    }

    func testMissedTurnReroutesAfterThreeFixes() async throws {
        await drive(to: 100)
        let away = try await offRoutePoint()
        let one = await trip.update(Sim.fix(away))
        let two = await trip.update(Sim.fix(away))
        XCTAssertFalse(one || two)
        XCTAssertFalse(trip.offRoute, "two stray fixes are not yet off route")
        let rerouted = await trip.update(Sim.fix(away))
        XCTAssertTrue(rerouted, trip.error ?? "no new route")
        let fresh = try XCTUnwrap(trip.route)
        XCTAssertLessThan(try XCTUnwrap(fresh.points.first).distance(to: away), 90, "the new route starts where you are")
        XCTAssertFalse(trip.offRoute)
        XCTAssertEqual(trip.travelled, 0)
        XCTAssertEqual(trip.stage, .drive)
    }

    func testReroutingWaitsTwentySecondsBetweenTries() async throws {
        let away = try await offRoutePoint()
        for _ in 0..<3 { _ = await trip.update(Sim.fix(away)) }
        let first = try XCTUnwrap(trip.route)
        // now leave the new route too, straight away
        route = first
        let further = try await offRoutePoint()
        var repainted = false
        for _ in 0..<4 { repainted = await trip.update(Sim.fix(further)) || repainted }
        XCTAssertFalse(repainted, "no second reroute within 20 s")
        XCTAssertTrue(trip.offRoute)
        XCTAssertEqual(trip.route?.points, first.points)
    }

    func testOutsideSuvaPausesWithAMessage() async {
        _ = await trip.update(Sim.fix(Sim.nadi))
        XCTAssertTrue(trip.waitingForGPS)
        XCTAssertEqual(trip.error, "You’re outside the Suva trip area.")
        await drive(to: 30)
        XCTAssertNil(trip.error)
    }

    func testEndingMidRerouteDiscardsTheLateRoute() async throws {
        await drive(to: 100)
        let away = try await offRoutePoint()
        _ = await trip.update(Sim.fix(away))
        _ = await trip.update(Sim.fix(away))
        let before = route.points
        let reroute = Task { await trip.update(Sim.fix(away)) }
        for _ in 0..<200 {
            if trip.calculating { break }
            await Task.yield()
        }
        XCTAssertTrue(trip.calculating, "reroute did not start")
        trip.stop()   // End trip while the new route is being worked out
        let repaint = await reroute.value
        XCTAssertFalse(repaint, "no repaint for an ended trip")
        XCTAssertEqual(trip.route?.points, before)
        XCTAssertFalse(trip.calculating)
    }
}
