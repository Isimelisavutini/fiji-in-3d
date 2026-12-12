import CoreLocation
import XCTest
@testable import VirtualCity

/// MapLocation (foreground location only) with a fake CLLocationManager and simulated fixes.
@MainActor
final class LocationTests: XCTestCase {
    var manager: FakeLocationManager!
    var location: MapLocation!

    override func setUp() async throws {
        manager = FakeLocationManager()
        location = MapLocation(manager: manager, signalTimeout: .milliseconds(300))
    }

    func deliver(_ fix: CLLocation) { location.locationManager(manager, didUpdateLocations: [fix]) }

    func testAsksIOSOnlyWhenUndecidedAndStartsAfterAllow() {
        manager.status = .notDetermined
        XCTAssertTrue(location.needsPermission)
        location.request(.follow)
        XCTAssertEqual(manager.permissionRequests, 1)
        XCTAssertFalse(manager.updating, "no updates before the person answers")
        XCTAssertTrue(location.isLocating)
        manager.status = .authorizedWhenInUse
        location.locationManagerDidChangeAuthorization(manager)
        XCTAssertTrue(manager.updating)
        XCTAssertEqual(manager.activityType, .other)
    }

    func testDriveUsesNavigationActivity() {
        location.request(.drive)
        XCTAssertEqual(manager.activityType, .automotiveNavigation)
        XCTAssertEqual(manager.permissionRequests, 0)
    }

    func testDeniedOrRestrictedNeverStartsUpdates() {
        for status in [CLAuthorizationStatus.denied, .restricted] {
            manager.status = status
            XCTAssertTrue(location.denied)
            location.request(.drive)
            XCTAssertFalse(manager.updating)
            XCTAssertNil(location.mode)
            XCTAssertEqual(location.issue, .permission)
        }
    }

    func testPermissionWithdrawnMidTripStopsAndForgetsTheFix() {
        location.request(.drive)
        deliver(Sim.fix(Sim.busStation))
        XCTAssertNotNil(location.fix)
        manager.status = .denied
        location.locationManagerDidChangeAuthorization(manager)
        XCTAssertFalse(manager.updating)
        XCTAssertNil(location.fix)
        XCTAssertEqual(location.issue, .permission)
        deliver(Sim.fix(Sim.busStation))  // a late fix after the stop
        XCTAssertNil(location.fix)
    }

    func testApproximateLocationIsFlaggedAndTooCoarseToDrive() {
        manager.accuracy = .reducedAccuracy
        XCTAssertTrue(location.isApproximate)
        location.request(.drive)
        deliver(Sim.fix(Sim.busStation, accuracy: 1800))
        XCTAssertEqual(location.issue, .weakSignal)
        XCTAssertEqual(location.fix?.horizontalAccuracy, 1800)
        XCTAssertTrue(manager.updating, "updates keep running in case Precise Location comes back")
    }

    func testStaleAndOutOfOrderFixesAreIgnored() {
        location.request(.follow)
        deliver(Sim.fix(Sim.busStation, age: 15))
        XCTAssertNil(location.fix, "a 15 s old fix is not your position")
        let newer = Sim.fix(Sim.cwmHospital)
        let older = Sim.fix(Sim.busStation, age: 3)
        deliver(newer)
        deliver(older)
        XCTAssertEqual(location.fix, newer)
        deliver(Sim.fix(Sim.busStation, accuracy: -1))
        XCTAssertEqual(location.fix, newer, "invalid accuracy is ignored")
    }

    func testOneOffFixStopsUpdates() {
        location.request(.once)
        deliver(Sim.fix(Sim.busStation))
        XCTAssertNotNil(location.fix)
        XCTAssertFalse(manager.updating)
        XCTAssertNil(location.mode)
        XCTAssertFalse(location.isUpdating)
    }

    func testGPSLossThenRecovery() async throws {
        location.request(.drive)
        deliver(Sim.fix(Sim.busStation))
        XCTAssertNil(location.issue)
        try await Task.sleep(for: .milliseconds(600))  // no fixes for longer than the signal wait
        XCTAssertEqual(location.issue, .weakSignal)
        XCTAssertTrue(manager.updating, "while driving, updates keep running through a GPS gap")
        deliver(Sim.fix(Sim.busStation))
        XCTAssertNil(location.issue)
    }

    func testOneOffRequestGivesUpWithoutASignal() async throws {
        location.request(.once)
        try await Task.sleep(for: .milliseconds(600))
        XCTAssertEqual(location.issue, .weakSignal)
        XCTAssertFalse(manager.updating)
        XCTAssertFalse(location.isLocating)
    }

    func testLeavingTheAppStopsUpdatesAndReturningResumes() {
        location.request(.drive)
        deliver(Sim.fix(Sim.busStation))
        location.setForeground(false)
        XCTAssertFalse(manager.updating, "no background tracking")
        XCTAssertNil(location.fix)
        deliver(Sim.fix(Sim.busStation))
        XCTAssertNil(location.fix, "a fix delivered while away is ignored")
        XCTAssertEqual(location.mode, .drive)
        location.setForeground(true)
        XCTAssertTrue(manager.updating)
        deliver(Sim.fix(Sim.cwmHospital))
        XCTAssertNotNil(location.fix)
    }

    func testStopIgnoresLateFixesAndErrors() async throws {
        location.request(.follow)
        location.stop(clear: true)
        deliver(Sim.fix(Sim.busStation))
        location.locationManager(manager, didFailWithError: CLError(.network))
        XCTAssertNil(location.fix)
        XCTAssertNil(location.issue)
        try await Task.sleep(for: .milliseconds(600))
        XCTAssertNil(location.issue, "the weak-signal wait was cancelled")
    }

    func testErrors() {
        location.request(.drive)
        location.locationManager(manager, didFailWithError: CLError(.locationUnknown))
        XCTAssertNil(location.issue, "iOS is still trying")
        location.locationManager(manager, didFailWithError: CLError(.network))
        XCTAssertEqual(location.issue, .weakSignal)
        location.locationManager(manager, didFailWithError: CLError(.denied))
        XCTAssertEqual(location.issue, .permission)
        XCTAssertFalse(manager.updating)
    }
}
