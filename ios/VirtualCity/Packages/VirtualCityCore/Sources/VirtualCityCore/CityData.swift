import Foundation

/// Why a payload could not be used.
public enum CityDataError: Error, Equatable, Sendable {
    /// Not JSON, or JSON without the parts we need (origin, businesses).
    case malformed
}

/// One place you can find on the map (from `businesses` in a city's map.json).
public struct Place: Identifiable, Hashable, Sendable {
    public let id: String
    public let name: String
    /// What kind of place, in words ("Restaurant", "Supermarket"), from OpenStreetMap tags like "shop:supermarket".
    public let category: String
    public let point: CityPoint
    public let coordinate: LatLon

    public init(name: String, tag: String?, point: CityPoint, projection: CityProjection) {
        self.name = name
        self.category = Place.categoryName(tag)
        self.point = point
        self.coordinate = projection.latLon(point)
        self.id = "\(name)|\(point.x)|\(point.z)"
    }

    /// "amenity:fast_food" -> "Fast food"; nil or odd tags -> "Place"
    public static func categoryName(_ tag: String?) -> String {
        guard let tag, let value = tag.split(separator: ":").last, !value.isEmpty else { return "Place" }
        let words = value.replacingOccurrences(of: "_", with: " ")
        return words.prefix(1).uppercased() + words.dropFirst()
    }
}

/// The parts of a city's map.json the phone uses. The deployed file is an interface that can change,
/// so only `origin` is required; a business with a missing or bad field is skipped, not fatal.
public struct CityMap: Sendable {
    public let origin: LatLon
    public let attribution: String?
    public let places: [Place]

    public var projection: CityProjection { CityProjection(origin: origin) }

    public static func decode(_ data: Data) throws -> CityMap {
        let raw: Raw
        do { raw = try JSONDecoder().decode(Raw.self, from: data) } catch { throw CityDataError.malformed }
        guard raw.origin.count == 2, raw.origin[0].isFinite, raw.origin[1].isFinite,
              abs(raw.origin[0]) <= 90, abs(raw.origin[1]) <= 180 else { throw CityDataError.malformed }
        let origin = LatLon(lat: raw.origin[0], lon: raw.origin[1])
        let projection = CityProjection(origin: origin)
        let places = (raw.businesses ?? []).compactMap { $0.value }.compactMap { b -> Place? in
            guard let n = b.n?.trimmingCharacters(in: .whitespacesAndNewlines), !n.isEmpty,
                  let x = b.x, let z = b.z, x.isFinite, z.isFinite else { return nil }
            return Place(name: n, tag: b.k, point: CityPoint(x: x, z: z), projection: projection)
        }
        return CityMap(origin: origin, attribution: raw.attribution, places: places)
    }

    private struct Raw: Decodable {
        let origin: [Double]
        let attribution: String?
        let businesses: [Lossy<RawBusiness>]?
    }
    private struct RawBusiness: Decodable {
        let n: String?
        let k: String?
        let x: Double?
        let z: Double?
    }
    /// Decodes an element if it can, else holds nil, so one bad entry doesn't sink the list.
    private struct Lossy<T: Decodable>: Decodable {
        let value: T?
        init(from decoder: Decoder) throws { value = try? T(from: decoder) }
    }
}
