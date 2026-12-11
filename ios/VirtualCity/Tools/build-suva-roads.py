"""Build the bundled Suva pilot data from a Geofabrik Fiji OSM PBF. Requires pyosmium."""
import argparse
import json
import math
from pathlib import Path

import osmium

BOUNDS = (-2644.7, -2211.5, 2644.7, 2211.5)
SPEEDS = {
    'motorway': 60, 'trunk': 50, 'primary': 40, 'secondary': 35,
    'tertiary': 30, 'unclassified': 25, 'residential': 25,
    'living_street': 15, 'service': 15,
}
SPEEDS.update({road + '_link': 25 for road in ('motorway', 'trunk', 'primary', 'secondary', 'tertiary')})
ALLOWED = {'yes', 'permissive', 'designated'}


def point(node):
    return [round((node.lon - 178.435) * 111320 * math.cos(math.radians(-18.140)), 2),
            round((-18.140 - node.lat) * 110574, 2)]


def inside(p):
    return BOUNDS[0] <= p[0] <= BOUNDS[2] and BOUNDS[1] <= p[1] <= BOUNDS[3]


class Roads(osmium.SimpleHandler):
    def __init__(self):
        super().__init__()
        self.indices = {}
        self.nodes = []
        self.ways = set()
        self.edges = []
        self.restrictions = []
        self.barriers = set()

    def node(self, node):
        tags = node.tags
        if not node.location.valid() or not inside(point(node)):
            return
        access = car_access(tags)
        if access not in ALLOWED or tags.get('barrier') in {
            'bollard', 'block', 'cycle_barrier', 'gate', 'lift_gate',
            'swing_gate', 'jersey_barrier', 'chain', 'bus_trap', 'sump_buster',
        } and not any(tags.get(key) in ALLOWED for key in ('motorcar', 'motor_vehicle', 'vehicle', 'access')):
            self.barriers.add(node.id)

    def index(self, node_id, coordinates):
        if node_id not in self.indices:
            self.indices[node_id] = len(self.nodes)
            self.nodes.append(dict(x=coordinates[0], z=coordinates[1]))
        return self.indices[node_id]

    def way(self, way):
        tags = way.tags
        kind = tags.get('highway')
        if kind not in SPEEDS or tags.get('area') == 'yes':
            return
        if car_access(tags) not in ALLOWED or tags.get('service') in ('parking_aisle', 'driveway', 'drive-through', 'emergency_access'):
            return
        if any(tags.get(key + ':conditional') for key in ('access', 'motor_vehicle', 'motorcar', 'vehicle', 'oneway')):
            return
        if not all(node.location.valid() for node in way.nodes):
            return
        junction = tags.get('junction') in ('roundabout', 'circular')
        direction = tags.get('oneway:motorcar') or tags.get('oneway:motor_vehicle') or tags.get('oneway')
        if not direction and (junction or kind == 'motorway'):
            direction = 'yes'
        if direction in ('reversible', 'alternating'):
            return
        speed = SPEEDS[kind]
        limit = tags.get('maxspeed', '').strip().split()
        if limit and limit[0].isdigit():
            limit_kmh = int(limit[0]) * (1.609344 if limit[1:] == ['mph'] else 1)
            if limit_kmh > 0:
                speed = min(speed, limit_kmh)
        points = [(node.ref, point(node)) for node in way.nodes]
        for (first_id, first), (second_id, second) in zip(points, points[1:]):
            if first_id == second_id or first == second or not inside(first) or not inside(second):
                continue
            first_index = self.index(first_id, first)
            second_index = self.index(second_id, second)
            shared = dict(way=way.id, name=tags.get('name', ''), speed=speed, circle=junction)
            if direction != '-1':
                self.edges.append(dict(a=first_index, b=second_index, **shared))
            if direction not in ('yes', '1', 'true', '-1'):
                self.edges.append(dict(a=second_index, b=first_index, **shared))
            self.ways.add(way.id)

    def relation(self, relation):
        tags = relation.tags
        if tags.get('type') != 'restriction':
            return
        exceptions = tags.get('except', '').replace(';', ' ').split()
        if set(exceptions) & {'motorcar', 'motor_vehicle', 'vehicle'}:
            return
        kind = tags.get('restriction:motorcar') or tags.get('restriction:motor_vehicle') or tags.get('restriction')
        if not kind:
            conditional = tags.get('restriction:motorcar:conditional') or tags.get('restriction:conditional')
            if not conditional:
                return
            kind = conditional.split('@')[0].strip()
        members = {}
        for member in relation.members:
            members.setdefault(member.role, []).append((member.type, member.ref))
        from_ways = [ref for kind_, ref in members.get('from', []) if kind_ == 'w' and ref in self.ways]
        to_ways = [ref for kind_, ref in members.get('to', []) if kind_ == 'w']
        via = members.get('via', [])
        if not from_ways or not to_ways or not via:
            return
        if len(via) == 1 and via[0][0] == 'n':
            node = self.indices.get(via[0][1])
            if node is not None:
                for from_ in from_ways:
                    self.restrictions.append(dict(node=node, fromWay=from_, toWays=to_ways,
                                                  only=kind.startswith('only_'), uTurn=kind == 'no_u_turn'))
            return
        # For pilot coverage, disallow entering a via-way maneuver whose full chain
        # cannot be represented as a single intersection rule.
        for from_ in from_ways:
            via_ways = {ref for type_, ref in via if type_ == 'w'}
            from_nodes = {edge['b'] for edge in self.edges if edge['way'] == from_}
            for node in {e['a'] for e in self.edges if e['way'] in via_ways} & from_nodes:
                self.restrictions.append(dict(node=node, fromWay=from_, toWays=sorted(via_ways),
                                              only=False, uTurn=False))


def car_access(tags):
    return next((tags[key] for key in ('motorcar', 'motor_vehicle', 'vehicle', 'access') if key in tags), 'yes')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('pbf', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    dataset = Roads()
    with osmium.io.Reader(str(args.pbf)) as reader:
        timestamp = reader.header().get('osmosis_replication_timestamp')
    dataset.apply_file(str(args.pbf), locations=True)
    barriers = {dataset.indices[ref] for ref in dataset.barriers & dataset.indices.keys()}
    edges = [e for e in dataset.edges if e['a'] not in barriers and e['b'] not in barriers]
    assert edges, 'No Suva roads extracted'
    result = dict(source='OpenStreetMap contributors via Geofabrik Fiji', timestamp=timestamp,
                  license='https://opendatacommons.org/licenses/odbl/1-0/',
                  nodes=dataset.nodes, edges=edges, restrictions=dataset.restrictions)
    args.output.write_text(json.dumps(result, ensure_ascii=False, separators=(',', ':')) + '\n')
    print(f'{len(dataset.nodes)} nodes, {len(edges)} directed edges, {len(dataset.restrictions)} restrictions, {timestamp}')


if __name__ == '__main__':
    main()
