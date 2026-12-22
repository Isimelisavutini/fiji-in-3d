/*
  After dark the lit fascia signs (McDonald's, FinanceHub) glow brighter. Follows the game's
  time-of-day setting. The corner LED screen is always lit (as in the scene).
*/
import { getTimeOfDay, onTimeOfDayChange, timeOfDayProfile } from '../../../../../../../../city/graphics/time-of-day.js';

export function lightUp(mats) {
  const base = mats.map(m => m.emissiveIntensity);
  const apply = minutes => {
    const night = timeOfDayProfile(minutes).night || 0;
    mats.forEach((m, i) => { m.emissiveIntensity = base[i] + night * 1.4; });
  };
  apply(getTimeOfDay());
  onTimeOfDayChange(apply);
}
