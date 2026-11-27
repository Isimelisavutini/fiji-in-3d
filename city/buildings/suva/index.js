/*
  Suva's named places, one folder each, grouped by kind:

    hotels/holiday-inn-suva/        model.js (the resort hotel) + site.js (grounds, pool, palms)
    hotels/grand-pacific-hotel/     model.js (the heritage hotel) + site.js (portico facing Victoria Parade)
    government/government-buildings/  model.js (civic stone block) + site.js (entrance and clock tower facing Victoria Parade)
    hospitals/cwm-hospital/         model.js (hospital block) + site.js (main block, maternity unit)
    sport/hfc-bank-stadium/         grandstand.js + site.js (track, pitch, terraces, floodlights)
    shopping/damodar-city/          model.js + site.js (car park, cinema, shops)
    transport/suva-bus-station/     shelter.js + site.js (yard, stops, buses, passengers)
    parks/<park>/                   one folder per named park
    schools/<school>/               one folder per school (school.js); schools/site.js puts up each gate

  A model.js exports meta and build() like every other building, and is also listed by storey in
  ../index.js so the showroom shows it. A site.js places that model on its real OpenStreetMap
  outline in the Suva map. Shared parts (props, vehicles, characters, trees) stay in their own folders.
*/
export { buildHolidayInn } from './hotels/holiday-inn-suva/site.js';
export { buildGPH } from './hotels/grand-pacific-hotel/site.js';
export { buildGovernmentBuildings } from './government/government-buildings/site.js';
export { buildCWM } from './hospitals/cwm-hospital/site.js';
export { buildStadium } from './sport/hfc-bank-stadium/site.js';
export { buildDamodar } from './shopping/damodar-city/site.js';
export { buildBusStand } from './transport/suva-bus-station/site.js';
export { buildSchools } from './schools/site.js';
export { SCHOOLS } from './schools/index.js';
