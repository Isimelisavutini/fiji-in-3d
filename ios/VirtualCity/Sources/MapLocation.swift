import CoreLocation
import Foundation

@MainActor
@Observable
final class MapLocation: NSObject, @preconcurrency CLLocationManagerDelegate {
    enum Mode { case once, follow, drive }
    enum Issue { case permission, weakSignal }

    @ObservationIgnored private let manager = CLLocationManager()
    @ObservationIgnored private var requesting = false
    @ObservationIgnored private var watchdog: Task<Void, Never>?
    @ObservationIgnored private var foreground = true
    private(set) var mode: Mode?
    private(set) var fix: CLLocation?
    private(set) var issue: Issue?
    private(set) var isLocating = false

    var needsPermission: Bool { manager.authorizationStatus == .notDetermined }
    var denied: Bool { manager.authorizationStatus == .denied || manager.authorizationStatus == .restricted }

    var recentFix: CLLocation? {
        guard let fix, fix.timestamp.timeIntervalSinceNow > -20 else { return nil }
        return fix
    }

    override init() {
        super.init()
        manager.desiredAccuracy = kCLLocationAccuracyBest
        manager.distanceFilter = kCLDistanceFilterNone
        manager.pausesLocationUpdatesAutomatically = false
        manager.delegate = self
    }

    func request(_ requested: Mode) {
        stop()
        mode = requested
        isLocating = true
        if needsPermission { manager.requestWhenInUseAuthorization() }
        else { startIfAuthorized() }
    }

    func stop(clear: Bool = false) {
        manager.stopUpdatingLocation()
        watchdog?.cancel()
        watchdog = nil
        requesting = false
        mode = nil
        issue = nil
        isLocating = false
        if clear { fix = nil }
    }

    func setForeground(_ active: Bool) {
        foreground = active
        if active {
            startIfAuthorized()
        } else {
            manager.stopUpdatingLocation()
            watchdog?.cancel()
            watchdog = nil
            requesting = false
            fix = nil
        }
    }

    func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) {
        startIfAuthorized()
    }

    private func startIfAuthorized() {
        guard foreground, let mode else { return }
        switch manager.authorizationStatus {
        case .authorizedWhenInUse, .authorizedAlways:
            guard !requesting else { return }
            requesting = true
            manager.activityType = mode == .drive ? .automotiveNavigation : .other
            manager.startUpdatingLocation()
            watchForSignal()
        case .notDetermined:
            break
        default:
            stop(clear: true)
            issue = .permission
        }
    }

    private func watchForSignal() {
        watchdog?.cancel()
        watchdog = Task { [weak self] in
            do {
                try await Task.sleep(for: .seconds(14))
                guard let self, self.requesting else { return }
                if self.mode == .once { self.stop() }
                self.isLocating = false
                self.issue = .weakSignal
            } catch {}
        }
    }

    func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
        guard requesting, let mode, let candidate = locations.last,
              CLLocationCoordinate2DIsValid(candidate.coordinate),
              candidate.horizontalAccuracy >= 0, abs(candidate.timestamp.timeIntervalSinceNow) < 10 else { return }
        if mode == .once {
            stop()
        } else {
            watchForSignal()
        }
        isLocating = false
        issue = candidate.horizontalAccuracy > 50 && mode == .drive ? .weakSignal : nil
        fix = candidate
    }

    func locationManager(_ manager: CLLocationManager, didFailWithError error: Error) {
        guard requesting else { return }
        if (error as? CLError)?.code == .denied {
            stop(clear: true)
            issue = .permission
        } else if (error as? CLError)?.code != .locationUnknown {
            if mode == .once { stop() }
            isLocating = false
            issue = .weakSignal
        }
    }
}
