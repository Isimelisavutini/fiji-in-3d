// Grand Pacific Hotel's Victoria Parade verge, in Suva map metres.
export function hotelFrontage(x, z) {
  return x >= -1274 && x <= -1243 && z >= 698 && z <= 863;
}

// Three runs with breaks at the mapped driveway mouths. Positions are visual approximations.
export const hotelPalms = [716, 729, 742, 768, 781, 794, 807, 819, 840, 852]
  .map((z, i) => ({ x: -1249 - (z - 755) * 0.02, z, scale: [0.94, 1, 0.97][i % 3] }));
