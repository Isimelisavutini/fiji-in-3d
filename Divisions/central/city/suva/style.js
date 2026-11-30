/*
  Suva's look: only what differs from the global look (../../../../styles/global.js).
  Aim: a real tropical harbour city in the morning, not a bright toy town:
    - a little more exposure, a deeper blue sky fading to a warm, humid haze over the hills
    - warmer, stronger sun; sky light from above and a dull olive bounce from the ground
    - sky reflections on office glass, car paint and the harbour
    - weathered grey asphalt with grain and patches, concrete footpath slabs with joints
    - deeper tropical greens for parks and pitches, darker car parks
*/
export const SUVA = {
  exposure: 1.05,
  sky: {
    background: '#a9d4ec',
    fog: { color: '#cfdfe4', near: 800, far: 5200 },
    dome: { top: '#2f7cc4', bottom: '#e3eef0' },
    hemi: { sky: '#d6ecff', ground: '#77704f', intensity: 0.85 },
    // Morning light reaches the east-facing Victoria Parade frontage.
    sun: { color: '#ffe8c4', intensity: 2.65, offset: [430, 520, 270] }
  },
  reflections: { on: true, intensity: 0.55 },
  ground: {
    city: '#bcc29a',
    cover: { park: '#5f8f3f', grass: '#77a24c', pitch: '#4f8f3a', wood: '#355f2e', parking: '#86868a', commercial: '#c8c0b1' }
  },
  roads: {
    asphalt: '#4b4f53', service: '#6d7074', footpath: '#d0cbbf', kerb: '#d9d5cb', lines: '#f4f2ea',
    textures: true
  }
};
