import AVFoundation
import CoreLocation
import SwiftUI

struct TripDestination: Equatable {
    let place: CityPlace
    let point: CityPoint

    var name: String { place.name }
}

@MainActor
@Observable
final class DriveTrip {
    enum Stage { case place, plan, drive, arrived }
    enum Origin: String, CaseIterable, Identifiable {
        case current = "My Location"
        case busStation = "Suva Bus Station"
        var id: Self { self }
    }

    private(set) var destination: TripDestination
    var origin: Origin = .busStation
    var stage: Stage = .place
    private(set) var route: TripRoute?
    private(set) var error: String?
    private(set) var calculating = false
    private(set) var waitingForGPS = true
    private(set) var offRoute = false
    private(set) var travelled = 0.0
    private(set) var remainingSeconds = 0.0
    var voiceEnabled = false {
        didSet {
            if !voiceEnabled { speech.stopSpeaking(at: .immediate) }
        }
    }

    @ObservationIgnored private var router: SuvaRoadRouter?
    @ObservationIgnored private var routeRevision = 0
    @ObservationIgnored private var misses = 0
    @ObservationIgnored private var finishFixes = 0
    @ObservationIgnored private var lastReroute = Date.distantPast
    @ObservationIgnored private var lastFix = Date.distantPast
    @ObservationIgnored private var announcedDistance: Double?
    @ObservationIgnored private let speech = AVSpeechSynthesizer()

    init(destination: TripDestination) {
        self.destination = destination
    }

    var nextStep: TripRoute.Step? {
        route?.steps.first { $0.at > travelled + 12 } ?? route?.steps.last
    }

    var remaining: Double { max(0, (route?.distance ?? 0) - travelled) }

    func calculate(from point: CityPoint) async {
        routeRevision += 1
        let revision = routeRevision
        let goal = destination.point
        let cached = router
        calculating = true
        error = nil
        if stage != .drive { route = nil }
        let result = await Task.detached(priority: .userInitiated) {
            Result {
                let router = try cached ?? SuvaRoadRouter.bundled()
                return (router, try router.route(from: point, to: goal))
            }
        }.value
        guard revision == routeRevision else { return }
        calculating = false
        switch result {
        case .success(let (router, route)):
            self.router = router
            self.route = route
            remainingSeconds = route.seconds
            travelled = 0
            announcedDistance = nil
            finishFixes = 0
            misses = 0
            offRoute = false
        case .failure(let problem):
            error = problem.localizedDescription
        }
    }

    func start() {
        stage = .drive
        waitingForGPS = true
        finishFixes = 0
        misses = 0
        lastReroute = .distantPast
        lastFix = .distantPast
    }

    func pauseGPS() {
        waitingForGPS = true
        misses = 0
        finishFixes = 0
        speech.stopSpeaking(at: .immediate)
    }

    // Returns true when a new route needs to be painted in the 3D view.
    func update(_ fix: CLLocation) async -> Bool {
        guard stage == .drive, let route, !calculating else { return false }
        // Each fix counts once and only while fresh: the map re-sends the last fix after it reloads, and
        // counting it again could finish the trip (two fixes near the end) without the car moving.
        guard fix.timestamp > lastFix, fix.timestamp.timeIntervalSinceNow > -10 else { return false }
        lastFix = fix.timestamp
        guard fix.horizontalAccuracy <= 50 else {
            pauseGPS()
            return false
        }
        let position = CityPoint(fix.coordinate)
        guard position.inSuva else {
            pauseGPS()
            error = "You’re outside the Suva trip area."
            return false
        }
        waitingForGPS = false
        if let progress = route.progress(at: position, near: travelled),
           progress.offset <= max(24, fix.horizontalAccuracy * 1.3) {
            misses = 0
            offRoute = false
            error = nil
            if progress.travelled >= travelled {
                travelled = min(progress.travelled, route.distance)
                remainingSeconds = progress.remainingSeconds
            }
            if remaining < 35, let end = route.points.last, position.distance(to: end) < 34,
               fix.horizontalAccuracy <= 25 {
                finishFixes += 1
                if finishFixes >= 2 {
                    if voiceEnabled { speak("You’ve arrived near \(destination.name)") }
                    stage = .arrived
                    return false
                }
            } else {
                finishFixes = 0
            }
            if let step = nextStep, voiceEnabled, step.at - travelled < 140,
               step.at - travelled > 12, announcedDistance != step.at {
                announcedDistance = step.at
                let rounded = max(25, Int((step.at - travelled) / 25) * 25)
                speak("In \(rounded) metres, \(step.text)")
            }
            return false
        }
        finishFixes = 0
        misses += 1
        guard misses >= 3 else { return false }
        offRoute = true
        guard Date().timeIntervalSince(lastReroute) >= 20 else { return false }
        lastReroute = .now
        let revision = routeRevision
        await calculate(from: position)
        // false when the trip was ended (stop()) or replanned while the new route was being worked out
        return routeRevision == revision + 1 && error == nil && stage == .drive
    }

    func stop() {
        routeRevision += 1
        calculating = false
        speech.stopSpeaking(at: .immediate)
    }

    private func speak(_ text: String) {
        speech.stopSpeaking(at: .immediate)
        let utterance = AVSpeechUtterance(string: text)
        utterance.voice = AVSpeechSynthesisVoice(language: "en-AU")
        speech.speak(utterance)
    }
}

enum TripDisplay {
    static func metres(_ distance: Double) -> String {
        if distance < 1000 { return "\(max(0, Int((distance / 10).rounded()) * 10)) m" }
        return "\((distance / 1000).formatted(.number.precision(.fractionLength(1)))) km"
    }

    static func time(_ seconds: Double) -> String {
        let minutes = max(1, Int((seconds / 60).rounded(.up)))
        return minutes < 60 ? "\(minutes) min" : "\(minutes / 60) hr \(minutes % 60) min"
    }
}
