import { frontCoordinates, frontPoint } from './layout.js';

const ROAD_SETBACK = 11.5;
const VERGE_EDGE_GAP = 5.0;
const FRONTAGE_MARGIN = 5.5;
// Fractions of the site frontage with gaps at the driveways and front walk.
const PALM_POSITIONS = [0.03, 0.08, 0.25, 0.31, 0.37, 0.50, 0.56, 0.68, 0.75, 0.86];

export function hotelPlanting(layout) {
  if (!layout?.front) return null;
  const { front, outline } = layout;
  const ends = outline.map(p => frontCoordinates(front, p.x, p.z).along);
  const start = Math.min(...ends), width = Math.max(...ends) - start;
  const palms = PALM_POSITIONS.map((t, i) => ({
    ...frontPoint(front, start + width * t, front.roadDepth - ROAD_SETBACK),
    scale: [0.94, 1, 0.97][i % 3],
  }));
  function hotelFrontage(x, z) {
    const { along, depth } = frontCoordinates(front, x, z);
    return along >= start - FRONTAGE_MARGIN && along <= start + width + FRONTAGE_MARGIN &&
      depth >= -FRONTAGE_MARGIN && depth <= front.roadDepth - VERGE_EDGE_GAP;
  }
  return { palms, hotelFrontage };
}
