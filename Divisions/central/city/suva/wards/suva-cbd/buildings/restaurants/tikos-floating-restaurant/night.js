/*
  Tiko's after dark: the restaurant windows glow warm, the string of bulbs from bow to mast to stern
  lights up, and so do the stern door and the lamps on the arch. Follows the game's time of day.
*/
import { getTimeOfDay, onTimeOfDayChange, timeOfDayProfile } from '../../../../../../../../../city/graphics/time-of-day.js';
import { lampMat } from './entrance.js';

export function lightUp(parts) {
  const apply = minutes => {
    const night = timeOfDayProfile(minutes).night || 0;
    parts.glass.emissiveIntensity = 0.12 + night * 1.3;
    parts.bulb.emissiveIntensity = 0.3 + night * 3.2;
    parts.door.emissiveIntensity = 0.25 + night * 1.4;
    lampMat.emissiveIntensity = 0.3 + night * 2.2;
  };
  apply(getTimeOfDay());
  onTimeOfDayChange(apply);
}
