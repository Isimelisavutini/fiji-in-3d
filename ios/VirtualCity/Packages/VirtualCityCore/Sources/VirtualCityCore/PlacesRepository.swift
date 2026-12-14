import Foundation
#if canImport(FoundationNetworking)
import FoundationNetworking  // URLSession on Linux, so `swift test` also runs off a Mac
#endif

/// Fetches bytes over HTTPS. Swapped for a fake in tests.
public protocol HTTPTransport: Sendable {
    func get(_ url: URL) async throws -> (Data, Int)
}

public struct URLSessionTransport: HTTPTransport {
    public init() {}
    public func get(_ url: URL) async throws -> (Data, Int) {
        var request = URLRequest(url: url, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 20)
        request.setValue("application/json", forHTTPHeaderField: "Accept")
        let (data, response) = try await URLSession.shared.data(for: request)
        return (data, (response as? HTTPURLResponse)?.statusCode ?? 0)
    }
}

/// The last payload that worked, kept on the phone for poor signal.
public struct CachedPayload: Equatable, Sendable {
    public let data: Data
    public let savedAt: Date
    public init(data: Data, savedAt: Date) { self.data = data; self.savedAt = savedAt }
}

public protocol PlacesCache: Sendable {
    func load() -> CachedPayload?
    func save(_ payload: CachedPayload)
}

/// Keeps the payload in the app's Caches folder (iOS may clear it; we then fetch again).
public final class FileCache: PlacesCache, @unchecked Sendable {
    private let file: URL
    private let stamp: URL

    public init(name: String = "suva-map") {
        let dir = FileManager.default.urls(for: .cachesDirectory, in: .userDomainMask)[0]
        file = dir.appendingPathComponent("\(name).json")
        stamp = dir.appendingPathComponent("\(name).saved-at")
    }

    public func load() -> CachedPayload? {
        guard let data = try? Data(contentsOf: file),
              let s = try? String(contentsOf: stamp, encoding: .utf8), let t = Double(s) else { return nil }
        return CachedPayload(data: data, savedAt: Date(timeIntervalSince1970: t))
    }

    public func save(_ payload: CachedPayload) {
        try? payload.data.write(to: file, options: .atomic)
        try? String(payload.savedAt.timeIntervalSince1970).write(to: stamp, atomically: true, encoding: .utf8)
    }
}

public enum PlacesProblem: Error, Equatable, Sendable {
    /// No connection, or the request timed out.
    case offline
    /// The server answered with something other than 200.
    case http(Int)
    /// The answer wasn't a usable map.json.
    case malformed
    /// A good map.json with no places in it.
    case empty
}

/// What the map shows: places, where they came from, and any problem to mention.
public struct PlacesLoad: Equatable, Sendable {
    public enum Source: Equatable, Sendable { case network, cache }
    public let map: CityMapSummary
    public let source: Source
    /// When the shown data was fetched (now for network, the cache time for cache).
    public let savedAt: Date
    /// Set when we fell back to the cache, so the screen can say "Offline, showing places from <time>".
    public let problem: PlacesProblem?
}

/// The decoded map, kept Equatable for UI state.
public struct CityMapSummary: Equatable, Sendable {
    public let origin: LatLon
    public let attribution: String?
    public let places: [Place]
    public var projection: CityProjection { CityProjection(origin: origin) }
    init(_ m: CityMap) { origin = m.origin; attribution = m.attribution; places = m.places }
}

/// Loads a city's places: network first, then the last good copy. Only a good, non-empty payload replaces the cache.
public struct PlacesRepository: Sendable {
    public static let suvaURL = URL(string: "https://virtual-city-kappa.vercel.app/Divisions/central/city/suva/map.json")!

    let url: URL
    let transport: HTTPTransport
    let cache: PlacesCache
    let now: @Sendable () -> Date

    public init(url: URL = PlacesRepository.suvaURL,
                transport: HTTPTransport = URLSessionTransport(),
                cache: PlacesCache = FileCache(),
                now: @escaping @Sendable () -> Date = { Date() }) {
        self.url = url; self.transport = transport; self.cache = cache; self.now = now
    }

    public func load() async -> Result<PlacesLoad, PlacesProblem> {
        let problem: PlacesProblem
        do {
            let (data, status) = try await transport.get(url)
            if status != 200 { problem = .http(status) }
            else {
                do {
                    let map = try CityMap.decode(data)
                    if map.places.isEmpty { problem = .empty }
                    else {
                        let at = now()
                        cache.save(CachedPayload(data: data, savedAt: at))
                        return .success(PlacesLoad(map: CityMapSummary(map), source: .network, savedAt: at, problem: nil))
                    }
                } catch { problem = .malformed }
            }
        } catch {
            problem = .offline
        }
        if let cached = cache.load(), let map = try? CityMap.decode(cached.data), !map.places.isEmpty {
            return .success(PlacesLoad(map: CityMapSummary(map), source: .cache, savedAt: cached.savedAt, problem: problem))
        }
        return .failure(problem)
    }
}
