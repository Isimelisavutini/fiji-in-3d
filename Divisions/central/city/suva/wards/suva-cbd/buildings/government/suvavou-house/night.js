/*
  Suvavou House after dark: the warm ceiling panels of the recessed lobby glow brighter, as the
  scene's lobby light does. Follows the game's time-of-day setting.
*/
import { getTimeOfDay, onTimeOfDayChange, timeOfDayProfile } from '../../../../../../../../../city/graphics/time-of-day.js';

export function lightUp(parts) {
  const apply = minutes => {
    const night = timeOfDayProfile(minutes).night || 0;
    parts.warmGlowMat.emissiveIntensity = 0.85 + night * 1.6;
  };
  apply(getTimeOfDay());
  onTimeOfDayChange(apply);
}
