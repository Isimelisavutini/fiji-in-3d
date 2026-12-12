import Foundation

/// A real-world position.
public struct LatLon: Equatable, Hashable, Sendable {
    public var lat: Double
    public var lon: Double
    public init(lat: Double, lon: Double) { self.lat = lat; self.lon = lon }
}

/// A position in the city's own metres: x runs east, z runs south (north is -z), from the map's origin.
public struct CityPoint: Equatable, Hashable, Codable, Sendable {
    public var x: Double
    public var z: Double
    public init(x: Double, z: Double) { self.x = x; self.z = z }

    public func distance(to other: CityPoint) -> Double { hypot(x - other.x, z - other.z) }
}

/// Converts between lat/lon and city metres exactly as the web game does (city/map/projection.js),
/// so a place is in the same spot on the phone and in the 3D city.
public struct CityProjection: Equatable, Sendable {
    public let origin: LatLon
    private let kx: Double
    private let kz: Double = 110_574

    /// The origin the web game uses, near Albert Park in central Suva.
    public static let suva = CityProjection(origin: LatLon(lat: -18.140, lon: 178.435))

    public init(origin: LatLon) {
        self.origin = origin
        self.kx = 111_320 * cos(origin.lat * .pi / 180)
    }

    public func point(_ p: LatLon) -> CityPoint {
        CityPoint(x: (p.lon - origin.lon) * kx, z: (origin.lat - p.lat) * kz)
    }

    public func latLon(_ p: CityPoint) -> LatLon {
        LatLon(lat: origin.lat - p.z / kz, lon: origin.lon + p.x / kx)
    }
}
