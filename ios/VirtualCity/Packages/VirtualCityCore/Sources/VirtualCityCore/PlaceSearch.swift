import Foundation

/// Search that forgives the way people type, matching the web's trip search (city/trip/search.js):
/// case, accents and punctuation don't matter, short forms are spelled out ("St", "Rd", "Hosp"),
/// any word can be matched from its start ("col war" finds Colonial War Memorial Hospital),
/// and initials work ("cwm", "mhcc").
public struct PlaceSearch: Sendable {
    private struct Item: Sendable {
        let place: Place
        let words: [String]
        let joined: String
        let initials: String
    }
    private let items: [Item]

    public init(_ places: [Place]) {
        items = places.map { p in
            let w = PlaceSearch.words(p.name)
            return Item(place: p, words: w, joined: w.joined(separator: " "), initials: PlaceSearch.initials(w))
        }
    }

    /// The best `limit` places for `query`, best first. Empty or blank queries give nothing.
    public func search(_ query: String, limit: Int = 20) -> [Place] {
        let q = PlaceSearch.words(query)
        guard !q.isEmpty else { return [] }
        let qj = q.joined(separator: " ")
        var hits: [(Int, Place)] = []
        for item in items {
            let s = PlaceSearch.score(item.words, item.joined, item.initials, q, qj)
            if s > 0 { hits.append((s, item.place)) }
        }
        hits.sort { $0.0 != $1.0 ? $0.0 > $1.0 : $0.1.name.localizedCompare($1.1.name) == .orderedAscending }
        return hits.prefix(limit).map { $0.1 }
    }

    /// Ranks any list of named things (the app's search box uses it on the 3D city's place list).
    /// Best matches by the rules above come first; anything else whose name merely contains the typed
    /// text follows, so every hit the plain "contains" search used to give is still there.
    public static func rank<T>(_ items: [T], query: String, limit: Int = 10, name: (T) -> String) -> [T] {
        let trimmed = query.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmed.isEmpty else { return [] }
        let q = words(trimmed)
        let qj = q.joined(separator: " ")
        var scored: [(score: Int, order: Int)] = []
        var contains: [Int] = []
        for (i, item) in items.enumerated() {
            let w = words(name(item))
            let s = q.isEmpty ? 0 : score(w, w.joined(separator: " "), initials(w), q, qj)
            if s > 0 { scored.append((s, i)) }
            else if name(item).localizedStandardContains(trimmed) { contains.append(i) }
        }
        scored.sort { $0.score != $1.score ? $0.score > $1.score : $0.order < $1.order }
        return (scored.map(\.order) + contains).prefix(limit).map { items[$0] }
    }

    static let short: [String: String] = [
        "st": "street", "str": "street", "rd": "road", "ave": "avenue", "av": "avenue", "dr": "drive", "pde": "parade",
        "pl": "place", "hwy": "highway", "ln": "lane", "hosp": "hospital", "uni": "university", "univ": "university",
        "sch": "school", "coll": "college", "mkt": "market", "apt": "airport", "intl": "international",
        "govt": "government", "mt": "mount", "stn": "station", "ctr": "centre", "center": "centre",
    ]
    static let small: Set<String> = ["of", "the", "and", "a", "at", "on", "in", "for", "de"]

    /// "Ratu Sukuna Rd." -> ["ratu", "sukuna", "road"]
    public static func words(_ text: String) -> [String] {
        let folded = text.folding(options: [.diacriticInsensitive, .caseInsensitive], locale: Locale(identifier: "en"))
            .lowercased()
            .replacingOccurrences(of: "&", with: " and ")
            .replacingOccurrences(of: "'", with: "")
            .replacingOccurrences(of: "\u{2019}", with: "")
        let parts = folded.split { !($0.isASCII && ($0.isLetter || $0.isNumber)) }.map(String.init)
        return parts.map { short[$0] ?? $0 }
    }

    static func initials(_ w: [String]) -> String {
        String(w.filter { !small.contains($0) }.compactMap { $0.first })
    }

    static func score(_ ws: [String], _ joined: String, _ initials: String, _ q: [String], _ qj: String) -> Int {
        if joined == qj { return 1000 - min(joined.count, 60) }
        var s: Int
        if joined.hasPrefix(qj) { s = 800 }
        else if q.count == 1, q[0].count >= 2, initials.hasPrefix(q[0]) { s = 700 }
        else {
            for w in q {
                if ws.contains(where: { $0.hasPrefix(w) }) { continue }
                if w.count >= 4, joined.contains(w) { continue }
                return 0
            }
            s = 450 + (ws.first?.hasPrefix(q[0]) == true ? 100 : 0)
        }
        return s - min(joined.count, 60)   // shorter, more specific names first
    }
}
