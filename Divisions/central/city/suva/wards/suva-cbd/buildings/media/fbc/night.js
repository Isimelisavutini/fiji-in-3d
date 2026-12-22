/*
  FBC after dark, as in the user's scene's Night mode: the ON AIR signs burn brighter and the studios,
  monitors and the mast's red beacon stand out. Follows the game's time-of-day setting.
*/
import { getTimeOfDay, onTimeOfDayChange, timeOfDayProfile } from '../../../../../../../../../city/graphics/time-of-day.js';

export function lightUp(parts) {
  const onAir = parts.studioRefs.map(s => s.onAirMat);
  const apply = minutes => {
    const night = timeOfDayProfile(minutes).night || 0;
    for (const m of onAir) m.emissiveIntensity = 0.95 + night * 1.6;
  };
  apply(getTimeOfDay());
  onTimeOfDayChange(apply);
}
