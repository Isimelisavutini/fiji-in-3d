/*
  Suva's named places, one folder each, grouped by kind:

    hotels/holiday-inn-suva/        model.js (the resort hotel) + site.js (grounds, pool, palms)
    hotels/ywca-building/           model.js (YWCA building, De Vos on the Park) + site.js (lot, car park and garden wall beside Sukuna Park)
    hotels/grand-pacific-hotel/     model.js (the heritage hotel) + site.js (portico facing Victoria Parade)
    government/government-buildings/  model.js (civic stone block) + site.js (entrance and clock tower facing Victoria Parade)
    government/tltb/                model.js (TLTB Building) + site.js (canopy, fence, palms on Victoria Parade)
    government/suvavou-house/       model.js (Suvavou House) + site.js (lot, palms on Victoria Parade, opposite TLTB)
    restaurants/tikos-floating-restaurant/  model.js (the floating restaurant ship) + site.js (berth on the seawall, arch, gangway)
    restaurants/mcdonalds-suva/, shopping/regal-building/, offices/fiji-airways-building/
                                    model.js each; ../../blocks/victoria-parade-central-street/ (scene.js port + site.js) puts the three on Victoria Parade
    media/fbc/                      model.js (FBC Building) + site.js (studios, mast, corner planter, car park on Thurston St)
    hospitals/cwm-hospital/         model.js (hospital block) + site.js (main block, maternity unit)
    sport/hfc-bank-stadium/         grandstand.js + site.js (track, pitch, terraces, floodlights)
    shopping/damodar-city/          model.js + site.js (car park, cinema, shops)
    transport/suva-bus-station/     shelter.js + site.js (yard, stops, buses, passengers)
    transport/central-street-car-park/  site.js (the car park between Central Street, Stinson Parade and the YWCA building)
    transport/stinson-parade-car-park/   model.js (the multi-storey car park with the Suva Handicraft Market under it)
    shopping/suva-handicraft-centre/     model.js (Suva Curio & Handicraft Centre)
    offices/post-fiji-building/          model.js; blocks/stinson-parade-handicraft/site.js places all three and their grounds
    offices/anz-house/              model.js, parts/deck.js + site.js (ANZ House, Renwick Road)
    offices/westpac-building/, shopping/chands-clothing-building/, offices/suva-general-post-office/
                                    model.js each; ../../blocks/scott-street-central-street/site.js stands the row on Scott Street
    ../../bridges/unnamed-crossing-way-275127659/   the Stinson Parade bridge; ../../waterfront/creek-mouth/ the water, banks and boats round it
    parks/<park>/                   one folder per named park
    ../nabua/                       Nabua town centre: site.js, structure.js (one building on its outline) and blocks/<block>/site.js (Ratu Mara Road, Shop N Save, SPC campus, Fletcher Road)
    schools/<school>/               one folder per school (school.js); schools/site.js puts up each gate

  A model.js exports meta and build() like every other building, and is also listed by storey in
  ../index.js so the showroom shows it. A site.js places that model on its real OpenStreetMap
  outline in the Suva map. Shared parts (props, vehicles, characters, trees) stay in their own folders.
*/
export { buildHolidayInn } from './wards/suva-cbd/buildings/hotels/holiday-inn-suva/site.js';
export { buildYwca, markYwca } from './wards/suva-cbd/buildings/hotels/ywca-building/site.js';
export { buildGPH } from './wards/suva-cbd/buildings/hotels/grand-pacific-hotel/site.js';
export { buildGovernmentBuildings } from './wards/suva-cbd/buildings/government/government-buildings/site.js';
export { buildTltb, markTltb } from './wards/suva-cbd/buildings/government/tltb/site.js';
export { buildFbc, markFbc } from './wards/suva-cbd/buildings/media/fbc/site.js';
export { buildSuvavou, markSuvavou } from './wards/suva-cbd/buildings/government/suvavou-house/site.js';
export { buildVictoriaParadeBlock, markVictoriaParadeBlock } from './wards/suva-cbd/blocks/victoria-parade-central-street/site.js';
export { buildTikos, markTikos } from './wards/suva-cbd/buildings/restaurants/tikos-floating-restaurant/site.js';
export { buildAlbertPark, markAlbertPark } from './wards/suva-cbd/buildings/parks/albert-park/site.js';
export { buildCWM } from './wards/tamavua/buildings/hospitals/cwm-hospital/site.js';
export { buildStadium } from './wards/muanikau/buildings/sport/hfc-bank-stadium/site.js';
export { buildDamodar } from './wards/muanikau/buildings/shopping/damodar-city/site.js';
export { buildBusStand } from './wards/suva-cbd/buildings/transport/suva-bus-station/site.js';
export { buildAnzHouse, markAnzHouse } from './wards/suva-cbd/buildings/offices/anz-house/site.js';
export { buildCarPark, markCarPark } from './wards/suva-cbd/buildings/transport/central-street-car-park/site.js';
export { buildHandicraftBlock, markHandicraftBlock } from './wards/suva-cbd/blocks/stinson-parade-handicraft/site.js';
export { buildBridge, markBridge, raiseDeck } from './bridges/unnamed-crossing-way-275127659/site.js';
export { buildCreekMouth, markCreekMouth } from './waterfront/creek-mouth/site.js';
export { buildKingsWharf, markKingsWharf } from './waterfront/kings-wharf/site.js';
export { buildScottStreetCorner, markScottStreetCorner } from './wards/suva-cbd/buildings/shopping/scott-street-corner-building/site.js';
export { buildRodwellBlock, markRodwellBlock } from './wards/suva-cbd/blocks/rodwell-road-usher-street/site.js';
export { buildScottStreetRow, markScottStreetRow } from './wards/suva-cbd/blocks/scott-street-central-street/site.js';
export { buildSchools } from './shared/schools/site.js';
export { SCHOOLS } from './shared/schools/index.js';
export { buildGasStations, REPLACED_GAS_FOOTPRINTS } from './shared/gas-stations/site.js';
export { SUVA_GAS_STATIONS } from './shared/gas-stations/index.js';
export { buildSuvaCentralSdaChurch, SDA_CHURCH_OSM_INDICES } from './wards/suva-cbd/buildings/churches/suva-central-sda-church/site.js';
export { buildNabua, markNabua, tuneRoundabout } from './wards/nabua/index.js';
