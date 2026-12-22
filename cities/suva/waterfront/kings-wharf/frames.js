/*
  The port's mapped outlines (© OpenStreetMap contributors, ODbL) and the straight frames its models
  are laid out in: x along `yaw`'s right, z towards its front, in metres from `o`.
    shed     the long wharf shed, seen from the road: origin at the foot of its gable end, front to Harris Road
    customs  the customs shed: origin on its Harris Road wall, x north along the road, front to the road
    quay     King's Wharf: origin at the bend in the quay, x north along the edge, z inland
*/
const frame = (x, z, yaw) => {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  return { o: { x, z }, yaw, toMap: (u, v) => ({ x: x + u * c + v * s, z: z - u * s + v * c }), toLocal: (X, Z) => ({ x: (X - x) * c - (Z - z) * s, z: (X - x) * s + (Z - z) * c }) };
};
export const SHED = frame(-1166, -428.7, Math.atan2(0.792, 0.61));
export const CUSTOMS = frame(-1157.1, -486.1, Math.atan2(0.937, 0.35));
export const QUAY = frame(-1280.7, -480.8, Math.atan2(0.92, 0.391));

/* a point inside each outline this site builds itself, and the name it is tagged with */
export const LOTS = {
  shed: { id: 'suva-wharf-shed', in: { x: -1202, z: -456 } },
  customs: { id: 'suva-customs-shed', in: { x: -1155, z: -530 } },
  terminal: { id: 'suva-ports-terminal', in: { x: -1207, z: -580 } },
};
/* small port buildings, kept as plain iron sheds on their outlines: a point inside each */
export const SMALL = [{ x: -1189, z: -631 }, { x: -1124, z: -588 }, { x: -1120, z: -579.5 }, { x: -1197.7, z: -518 }];
