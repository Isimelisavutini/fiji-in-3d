import CoreLocation
import Foundation

struct CityPoint: Codable, Equatable, Sendable {
    let x: Double
    let z: Double

    init(x: Double, z: Double) {
        self.x = x
        self.z = z
    }

    init(_ coordinate: CLLocationCoordinate2D) {
        // Same metre-based projection as the live city's map/projection.js.
        x = (coordinate.longitude - 178.435) * 111320 * cos(-18.140 * .pi / 180)
        z = (-18.140 - coordinate.latitude) * 110574
    }

    var inSuva: Bool { abs(x) <= 2644.7 && abs(z) <= 2211.5 }

    func distance(to other: Self) -> Double { hypot(x - other.x, z - other.z) }

    func between(_ other: Self, fraction: Double) -> Self {
        .init(x: x + (other.x - x) * fraction, z: z + (other.z - z) * fraction)
    }

    func projection(from a: Self, to b: Self) -> Double {
        let dx = b.x - a.x, dz = b.z - a.z
        let squared = dx * dx + dz * dz
        return squared == 0 ? 0 : min(1, max(0, ((x - a.x) * dx + (z - a.z) * dz) / squared))
    }

    static func turn(from a: Self, through b: Self, to c: Self) -> Double {
        let incoming = atan2(b.z - a.z, b.x - a.x)
        let outgoing = atan2(c.z - b.z, c.x - b.x)
        let delta = outgoing - incoming
        return atan2(sin(delta), cos(delta)) * 180 / .pi
    }
}

struct TripRoute: Sendable {
    struct Step: Identifiable, Sendable {
        let at: Double
        let icon: String
        let text: String
        var id: Double { at }
    }
    struct Progress {
        let travelled: Double
        let offset: Double
        let remainingSeconds: Double
    }

    let points: [CityPoint]
    let distances: [Double]
    let times: [Double]
    let steps: [Step]
    let destinationOffset: Double

    var distance: Double { distances.last ?? 0 }
    var seconds: Double { times.last ?? 0 }

    func progress(at point: CityPoint, near travelled: Double) -> Progress? {
        var best: Progress?
        for i in points.indices.dropLast() {
            guard distances[i + 1] >= travelled - 55, distances[i] <= travelled + 220 else { continue }
            let fraction = point.projection(from: points[i], to: points[i + 1])
            let projected = points[i].between(points[i + 1], fraction: fraction)
            let offset = point.distance(to: projected)
            if let best, best.offset <= offset { continue }
            let metres = distances[i] + (distances[i + 1] - distances[i]) * fraction
            let elapsed = times[i] + (times[i + 1] - times[i]) * fraction
            best = Progress(travelled: metres, offset: offset, remainingSeconds: seconds - elapsed)
        }
        return best
    }
}

struct SuvaRoadRouter: Sendable {
    enum Issue: LocalizedError {
        case missingData, outsideSuva, awayFromRoad, noRoute, samePlace
        var errorDescription: String? {
            switch self {
            case .missingData: "Suva road data couldn’t be loaded."
            case .outsideSuva: "Driving trips are available within Suva for this test."
            case .awayFromRoad: "Choose a start and destination closer to a mapped road."
            case .noRoute: "No connected driving route was found."
            case .samePlace: "Choose a destination farther from the start."
            }
        }
    }

    private struct Edge: Decodable, Sendable {
        let a, b, way: Int
        let name: String
        let speed: Double
        let circle: Bool
    }
    private struct Restriction: Decodable, Sendable {
        let node, fromWay: Int
        let toWays: [Int]
        let only, uTurn: Bool

        func permits(_ from: Edge, _ to: Edge) -> Bool {
            let matches = toWays.contains(to.way) && (!uTurn || to.b == from.a)
            return only ? matches : !matches
        }
    }
    private struct Dataset: Decodable, Sendable {
        let nodes: [CityPoint]
        let edges: [Edge]
        let restrictions: [Restriction]
    }
    private struct Pair: Hashable, Sendable {
        let first, second: Int
        init(_ a: Int, _ b: Int) { first = min(a, b); second = max(a, b) }
    }
    private struct Snap {
        let pair: Pair
        let point: CityPoint
        let distance: Double
    }

    private let data: Dataset
    private let outgoing: [Int: [Int]]
    private let segmentEdges: [Pair: [Int]]
    private let restrictions: [Int: [Restriction]]

    init(dataURL: URL? = Bundle.main.url(forResource: "suva-roads", withExtension: "json")) throws {
        guard let url = dataURL else {
            throw Issue.missingData
        }
        let dataset = try JSONDecoder().decode(Dataset.self, from: Data(contentsOf: url))
        data = dataset
        outgoing = Dictionary(grouping: dataset.edges.indices, by: { dataset.edges[$0].a })
        segmentEdges = Dictionary(grouping: dataset.edges.indices, by: { Pair(dataset.edges[$0].a, dataset.edges[$0].b) })
        restrictions = Dictionary(grouping: dataset.restrictions, by: \.node)
    }

    func route(from start: CityPoint, to destination: CityPoint) throws -> TripRoute {
        guard start.inSuva, destination.inSuva else { throw Issue.outsideSuva }
        guard let origin = closest(to: start), let goal = closest(to: destination),
              origin.distance <= 85, goal.distance <= 110 else { throw Issue.awayFromRoad }
        guard origin.point.distance(to: goal.point) > 25 else { throw Issue.samePlace }

        var costs: [Int: Double] = [:]
        var previous: [Int: Int] = [:]
        var queue = RouteQueue()
        var bestCost = Double.infinity
        var lastEdge: Int?
        var goalEdge: Int?
        let startEdges = segmentEdges[origin.pair] ?? []
        let endEdges = segmentEdges[goal.pair] ?? []

        if origin.pair == goal.pair {
            for id in startEdges {
                let edge = data.edges[id]
                if origin.point.distance(to: data.nodes[edge.a]) <= goal.point.distance(to: data.nodes[edge.a]) {
                    return assemble([id], origin: origin, goal: goal)
                }
            }
        }

        func enqueue(_ id: Int, cost: Double, after parent: Int?) {
            guard cost < costs[id, default: .infinity] else { return }
            costs[id] = cost
            previous[id] = parent
            queue.insert(.init(id: id, cost: cost))
        }
        for id in startEdges {
            let edge = data.edges[id]
            let distance = origin.point.distance(to: data.nodes[edge.b])
            enqueue(id, cost: travelTime(distance, on: edge), after: nil)
        }
        while let next = queue.pop() {
            if next.cost >= bestCost { break }
            guard next.cost == costs[next.id] else { continue }
            let incoming = data.edges[next.id]
            for id in endEdges where data.edges[id].a == incoming.b {
                let edge = data.edges[id]
                guard permits(incoming, edge) else { continue }
                let total = next.cost + travelTime(goal.point.distance(to: data.nodes[edge.a]), on: edge)
                if total < bestCost {
                    bestCost = total
                    lastEdge = next.id
                    goalEdge = id
                }
            }
            for id in outgoing[incoming.b, default: []] {
                let edge = data.edges[id]
                guard permits(incoming, edge) else { continue }
                let distance = data.nodes[edge.a].distance(to: data.nodes[edge.b])
                enqueue(id, cost: next.cost + travelTime(distance, on: edge), after: next.id)
            }
        }
        guard let goalEdge, let lastEdge else { throw Issue.noRoute }
        var path = [goalEdge]
        var step: Int? = lastEdge
        while let id = step {
            path.append(id)
            step = previous[id]
        }
        return assemble(path.reversed(), origin: origin, goal: goal)
    }

    private func closest(to point: CityPoint) -> Snap? {
        var best: Snap?
        for pair in segmentEdges.keys {
            let a = data.nodes[pair.first], b = data.nodes[pair.second]
            let snapped = a.between(b, fraction: point.projection(from: a, to: b))
            let distance = point.distance(to: snapped)
            if let best, best.distance < distance || best.distance == distance
                && (best.pair.first, best.pair.second) < (pair.first, pair.second) { continue }
            best = Snap(pair: pair, point: snapped, distance: distance)
        }
        return best
    }

    private func permits(_ from: Edge, _ to: Edge) -> Bool {
        guard from.a != to.b else { return false }
        return restrictions[from.b, default: []].allSatisfy { $0.fromWay != from.way || $0.permits(from, to) }
    }

    private func travelTime(_ distance: Double, on edge: Edge) -> Double {
        distance / (edge.speed / 3.6)
    }

    private func assemble(_ path: [Int], origin: Snap, goal: Snap) -> TripRoute {
        var points = [origin.point], distances = [0.0], times = [0.0]
        var traversedEdges: [Edge] = []
        for (i, id) in path.enumerated() {
            let edge = data.edges[id]
            let end = i == path.count - 1 ? goal.point : data.nodes[edge.b]
            let length = points.last!.distance(to: end)
            if length < 0.01 { continue }
            traversedEdges.append(edge)
            points.append(end)
            distances.append(distances.last! + length)
            times.append(times.last! + travelTime(length, on: edge))
        }
        var steps: [TripRoute.Step] = []
        if let first = traversedEdges.first {
            steps.append(.init(at: 0, icon: "arrow.up", text: first.name.isEmpty ? "Head toward the route" : "Start on \(first.name)"))
        }
        for i in traversedEdges.indices.dropFirst() {
            let previous = traversedEdges[i - 1], next = traversedEdges[i]
            let angle = CityPoint.turn(from: points[i - 1], through: points[i], to: points[i + 1])
            let road = next.name.isEmpty ? "" : " onto \(next.name)"
            let at = distances[i]
            if !previous.circle && next.circle {
                steps.append(.init(at: at, icon: "arrow.triangle.2.circlepath", text: "Enter the roundabout"))
            } else if previous.circle && !next.circle {
                steps.append(.init(at: at, icon: "arrow.turn.up.right", text: "Exit the roundabout" + road))
            } else if !next.circle && abs(angle) >= 38 && previous.way != next.way {
                let right = angle > 0
                steps.append(.init(at: at, icon: right ? "arrow.turn.up.right" : "arrow.turn.up.left",
                                   text: "Turn " + (right ? "right" : "left") + road))
            } else if !next.circle && !next.name.isEmpty && previous.name != next.name {
                steps.append(.init(at: at, icon: "arrow.up", text: "Continue" + road))
            }
        }
        steps.append(.init(at: distances.last!, icon: "flag.fill", text: "Arrive near your destination"))
        return TripRoute(points: points, distances: distances, times: times, steps: steps,
                         destinationOffset: goal.distance)
    }
}

private struct RouteQueue {
    struct Entry {
        let id: Int
        let cost: Double
    }
    private var heap: [Entry] = []

    mutating func insert(_ entry: Entry) {
        heap.append(entry)
        var child = heap.count - 1
        while child > 0 {
            let parent = (child - 1) / 2
            guard heap[child].cost < heap[parent].cost else { break }
            heap.swapAt(child, parent)
            child = parent
        }
    }

    mutating func pop() -> Entry? {
        guard let first = heap.first else { return nil }
        let last = heap.removeLast()
        if heap.isEmpty { return first }
        heap[0] = last
        var parent = 0
        while parent * 2 + 1 < heap.count {
            let left = parent * 2 + 1, right = left + 1
            let child = right < heap.count && heap[right].cost < heap[left].cost ? right : left
            guard heap[child].cost < heap[parent].cost else { break }
            heap.swapAt(child, parent)
            parent = child
        }
        return first
    }
}
