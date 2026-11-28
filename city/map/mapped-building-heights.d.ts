export const MAPPED_BUILDING_HEIGHTS: Record<string, Record<string, number>>;
export function mappedBuildingHeight(
  building: { p: number[]; h?: number; v?: string },
  placeId?: string
): number | null;
