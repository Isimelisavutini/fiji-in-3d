import CoreLocation
import Foundation
@_exported import VirtualCityCore

// The app's screen-free logic lives in Packages/VirtualCityCore so it can be tested without a phone.
// This file makes it visible to every app file and adds the CoreLocation and bundle pieces.

extension CityPoint {
    /// Same metre projection as the live city's map/projection.js (origin -18.140, 178.435).
    init(_ coordinate: CLLocationCoordinate2D) {
        self = CityProjection.suva.point(LatLon(lat: coordinate.latitude, lon: coordinate.longitude))
    }
}

extension SuvaRoadRouter {
    /// The router on the Suva road data bundled with the app.
    static func bundled() throws -> SuvaRoadRouter {
        try SuvaRoadRouter(dataURL: Bundle.main.url(forResource: "suva-roads", withExtension: "json"))
    }
}
