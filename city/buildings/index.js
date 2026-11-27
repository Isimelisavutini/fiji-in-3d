/*
  The building catalogue: every building model, grouped by storeys. Each model lives in its own file
  in single-storey/, double-storey/ or multi-storey/ and exports meta and build({ w, d, seed, storeys }).
  Add a new model by adding its file and one line here.
*/
import * as raisedTimberHouse from './single-storey/raised-timber-house.js';
import * as concreteBlockHouse from './single-storey/concrete-block-house.js';
import * as cornerShop from './single-storey/corner-shop.js';
import * as bure from './single-storey/bure.js';
import * as warehouse from './single-storey/warehouse.js';
import * as marketShed from './single-storey/market-shed.js';
import * as busTerminalShelter from './suva/transport/suva-bus-station/shelter.js';
import * as verandahShophouse from './double-storey/verandah-shophouse.js';
import * as colonialVilla from './double-storey/colonial-villa.js';
import * as damodarCity from './suva/shopping/damodar-city/model.js';
import * as walkUpFlats from './double-storey/walk-up-flats.js';
import * as smallOffice from './double-storey/small-office.js';
import * as resortHotel from './suva/hotels/holiday-inn-suva/model.js';
import * as heritageHotel from './suva/hotels/grand-pacific-hotel/model.js';
import * as civicStoneBlock from './suva/government/government-buildings/model.js';
import * as officeTower from './multi-storey/office-tower.js';
import * as governmentBlock from './multi-storey/government-block.js';
import * as harbourHotel from './multi-storey/harbour-hotel.js';
import * as apartmentTower from './multi-storey/apartment-tower.js';
import * as stadiumGrandstand from './suva/sport/hfc-bank-stadium/grandstand.js';
import * as hospitalBlock from './suva/hospitals/cwm-hospital/model.js';

export const BUILDINGS = {
  'single-storey': [raisedTimberHouse, concreteBlockHouse, cornerShop, bure, warehouse, marketShed, busTerminalShelter],
  'double-storey': [verandahShophouse, colonialVilla, walkUpFlats, smallOffice, damodarCity, resortHotel, heritageHotel, civicStoneBlock],
  'multi-storey': [officeTower, governmentBlock, harbourHotel, apartmentTower, stadiumGrandstand, hospitalBlock]
};
export const ALL_BUILDINGS = Object.values(BUILDINGS).flat();
