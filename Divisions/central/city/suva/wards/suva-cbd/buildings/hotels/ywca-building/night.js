/* The YWCA building after dark: about a third of its windows light up with the game's time of day. */
import { getTimeOfDay, onTimeOfDayChange, timeOfDayProfile } from '../../../../../../../../../city/graphics/time-of-day.js';

export function lightUp(materials) {
  const apply = minutes => { materials.lit.emissiveIntensity = (timeOfDayProfile(minutes).night || 0) * 0.9; };
  apply(getTimeOfDay());
  onTimeOfDayChange(apply);
}
