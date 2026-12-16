// Floors & suites list for the showcase's floor picker. Unit divisions are not yet known
// (FHL Properties floor plans needed), so only Suite 7B exists, as an illustrative sample tour.
export const FHL_FLOORS = [
  ...Array.from({ length: 13 }, (_, i) => {
    const level = 5 + i;
    return {
      level,
      label: `Level ${level}`,
      use: 'Office floor',
      units: level === 7
        ? [{ id: '7B', name: 'Suite 7B', tour: true, layout: 'illustrative' }]
        : [],
    };
  }),
  { level: 18, label: 'Level 18', use: 'Executive meeting floor', units: [] },
];

// World Y of a level's slab (Levels 5–17 sit on the office stack; Level 18 on its own slab).
export function levelBaseY(level, officeStartY, floorStep) {
  if (level === 18) return 57.3;
  return officeStartY + (level - 5) * floorStep;
}
