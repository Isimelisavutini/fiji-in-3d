import Foundation

/// A group of nearby places shown as one pin; tapping it zooms in.
public struct PlaceCluster: Identifiable, Hashable, Sendable {
    public let id: String
    public let places: [Place]
    /// The middle of its places, in city metres and lat/lon.
    public let centre: CityPoint
    public let coordinate: LatLon

    public var count: Int { places.count }
    public var isSingle: Bool { places.count == 1 }
}

public enum Clustering {
    /// Groups places on a square grid `cellMetres` wide. Every place lands in exactly one cluster,
    /// and the result is the same every time for the same input (sorted, so pins don't jump about).
    public static func clusters(_ places: [Place], cellMetres: Double, projection: CityProjection) -> [PlaceCluster] {
        guard cellMetres > 0 else {
            return places.map { PlaceCluster(id: $0.id, places: [$0], centre: $0.point, coordinate: $0.coordinate) }
        }
        var cells: [String: [Place]] = [:]
        for p in places {
            let key = "\(Int((p.point.x / cellMetres).rounded(.down))),\(Int((p.point.z / cellMetres).rounded(.down)))"
            cells[key, default: []].append(p)
        }
        return cells.keys.sorted().map { key in
            let members = cells[key]!.sorted { ($0.name, $0.id) < ($1.name, $1.id) }
            let cx = members.map(\.point.x).reduce(0, +) / Double(members.count)
            let cz = members.map(\.point.z).reduce(0, +) / Double(members.count)
            let centre = CityPoint(x: cx, z: cz)
            return PlaceCluster(id: members.count == 1 ? members[0].id : "cell:\(key):\(members.count)",
                                places: members, centre: centre, coordinate: projection.latLon(centre))
        }
    }

    /// Grid size for a map showing `spanMetres` across: about 12 cells across the screen.
    /// Tight enough that zoomed in on a street every place shows on its own.
    public static func cellSize(forVisibleSpan spanMetres: Double) -> Double {
        let size = spanMetres / 12
        return size < 40 ? 0 : size
    }
}
