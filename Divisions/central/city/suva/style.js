/*
  Suva's look: only what differs from the global look (../../../../styles/global.js).
  Aim: crisp architectural daylight over a real tropical harbour city:
    - deep Pacific cobalt zenith fading to a luminous sunlit coastal horizon
    - strong warm sun casting clean shadows; rich GPU cloud-sky reflections on glass, cars & harbour
    - weathered grained asphalt and concrete footpath slabs with joints
    - lush natural tropical foliage greens and realistic Suva CBD paving tones
*/
export const SUVA = {
  exposure: 1.08,
  sky: {
    background: '#b4d8ee',
    fog: { color: '#cde0ea', near: 900, far: 5800 },
    dome: { top: '#1f66b5', bottom: '#dfebf2' },
    hemi: { sky: '#d8edff', ground: '#5e6b4f', intensity: 0.94 },
    // Crisp afternoon-morning tropical sun sculpting FHL Tower, TappooCity & Victoria Parade.
    sun: { color: '#fff1d6', intensity: 2.75, offset: [430, 540, 270] }
  },
  reflections: { on: true, intensity: 0.95 },
  ground: {
    city: '#aeb892',
    cover: { park: '#4f8239', grass: '#639143', pitch: '#448436', wood: '#2d572a', parking: '#7a7d82', commercial: '#c5beb0' }
  },
  roads: {
    asphalt: '#42474c', service: '#666a6f', footpath: '#cdc8bc', kerb: '#dad6cc', lines: '#f4f2ea',
    textures: true
  }
};
