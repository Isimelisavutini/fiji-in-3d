import CoreLocation
@testable import VirtualCity

/// A CLLocationManager that never touches the real GPS: tests set the permission and feed simulated fixes.
final class FakeLocationManager: CLLocationManager {
    var status: CLAuthorizationStatus = .authorizedWhenInUse
    var accuracy: CLAccuracyAuthorization = .fullAccuracy
    private(set) var updating = false
    private(set) var permissionRequests = 0

    override var authorizationStatus: CLAuthorizationStatus { status }
    override var accuracyAuthorization: CLAccuracyAuthorization { accuracy }
    override func startUpdatingLocation() { updating = true }
    override func stopUpdatingLocation() { updating = false }
    override func requestWhenInUseAuthorization() { permissionRequests += 1 }
}

enum Sim {
    static let busStation = CityPoint(x: -1040, z: -568)
    static let cwmHospital = CityPoint(x: -10.7, z: -546)
    static let albertPark = CityPoint(x: -953.1, z: 786.4)
    static let nadi = CityPoint(x: -103512.4, z: -37190.2)

    /// A simulated GPS fix at a city point. Each call gets a fresh timestamp (`age` seconds ago).
    static func fix(_ point: CityPoint, accuracy: Double = 8, age: TimeInterval = 0) -> CLLocation {
        let ll = CityProjection.suva.latLon(point)
        return CLLocation(coordinate: CLLocationCoordinate2D(latitude: ll.lat, longitude: ll.lon), altitude: 0,
                          horizontalAccuracy: accuracy, verticalAccuracy: 5, course: -1, speed: -1,
                          timestamp: Date().addingTimeInterval(-age))
    }

    /// The point `distance` metres along a route.
    static func along(_ route: TripRoute, _ distance: Double) -> CityPoint {
        let d = min(max(0, distance), route.distance)
        guard let i = route.distances.indices.dropLast().first(where: { route.distances[$0 + 1] >= d }) else {
            return route.points.last!
        }
        let span = route.distances[i + 1] - route.distances[i]
        return route.points[i].between(route.points[i + 1], fraction: span > 0 ? (d - route.distances[i]) / span : 0)
    }

    /// Shortest distance from a point to the route line.
    static func offset(_ point: CityPoint, from route: TripRoute) -> Double {
        route.points.indices.dropLast().map { i in
            point.distance(to: route.points[i].between(route.points[i + 1],
                                                       fraction: point.projection(from: route.points[i], to: route.points[i + 1])))
        }.min() ?? .infinity
    }
}
