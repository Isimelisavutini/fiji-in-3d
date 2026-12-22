/*
  The building catalogue: every building model, grouped by storeys. Each model lives in its own file
  in its own folder (single-storey/<model>/model.js, double-storey/... or multi-storey/...) and exports meta and build({ w, d, seed, storeys }).
  Add a new model by adding its file and one line here.
*/
import * as raisedTimberHouse from './single-storey/raised-timber-house/model.js';
import * as concreteBlockHouse from './single-storey/concrete-block-house/model.js';
import * as cornerShop from './single-storey/corner-shop/model.js';
import * as bure from './single-storey/bure/model.js';
import * as warehouse from './single-storey/warehouse/model.js';
import * as marketShed from './single-storey/market-shed/model.js';
import * as busTerminalShelter from '../../cities/suva/wards/suva-cbd/buildings/transport/suva-bus-station/shelter.js';
import * as verandahShophouse from './double-storey/verandah-shophouse/model.js';
import * as colonialVilla from './double-storey/colonial-villa/model.js';
import * as damodarCity from '../../cities/suva/wards/muanikau/buildings/shopping/damodar-city/model.js';
import * as walkUpFlats from './double-storey/walk-up-flats/model.js';
import * as smallOffice from './double-storey/small-office/model.js';
import * as resortHotel from '../../cities/suva/wards/suva-cbd/buildings/hotels/holiday-inn-suva/model.js';
import * as heritageHotel from '../../cities/suva/wards/suva-cbd/buildings/hotels/grand-pacific-hotel/model.js';
import * as civicStoneBlock from '../../cities/suva/wards/suva-cbd/buildings/government/government-buildings/model.js';
import * as albertParkPavilion from '../../cities/suva/wards/suva-cbd/buildings/parks/albert-park/model.js';
import * as tltbBuilding from '../../cities/suva/wards/suva-cbd/buildings/government/tltb/model.js';
import * as suvavouHouse from '../../cities/suva/wards/suva-cbd/buildings/government/suvavou-house/model.js';
import * as tikosFloatingRestaurant from '../../cities/suva/wards/suva-cbd/buildings/restaurants/tikos-floating-restaurant/model.js';
import * as mcdonaldsSuva from '../../cities/suva/wards/suva-cbd/buildings/restaurants/mcdonalds-suva/model.js';
import * as regalBuilding from '../../cities/suva/wards/suva-cbd/buildings/shopping/regal-building/model.js';
import * as fijiAirwaysBuilding from '../../cities/suva/wards/suva-cbd/buildings/offices/fiji-airways-building/model.js';
import * as fbcBuilding from '../../cities/suva/wards/suva-cbd/buildings/media/fbc/model.js';
import * as ywcaBuilding from '../../cities/suva/wards/suva-cbd/buildings/hotels/ywca-building/model.js';
import * as stinsonCarPark from '../../cities/suva/wards/suva-cbd/buildings/transport/stinson-parade-car-park/model.js';
import * as handicraftCentre from '../../cities/suva/wards/suva-cbd/buildings/shopping/suva-handicraft-centre/model.js';
import * as postFiji from '../../cities/suva/wards/suva-cbd/buildings/offices/post-fiji-building/model.js';
import * as scottStreetCorner from '../../cities/suva/wards/suva-cbd/buildings/shopping/scott-street-corner-building/model.js';
import * as suvaFishMarket from '../../cities/suva/wards/suva-cbd/buildings/shopping/suva-fish-market/model.js';
import * as rbPatelMarketPoint from '../../cities/suva/wards/suva-cbd/buildings/shopping/rb-patel-market-point/model.js';
import * as harbourFront from '../../cities/suva/wards/suva-cbd/buildings/offices/harbour-front-building/model.js';
import * as anzHouse from '../../cities/suva/wards/suva-cbd/buildings/offices/anz-house/model.js';
import * as westpacBuilding from '../../cities/suva/wards/suva-cbd/buildings/offices/westpac-building/model.js';
import * as chandsClothing from '../../cities/suva/wards/suva-cbd/buildings/shopping/chands-clothing-building/model.js';
import * as suvaPostOffice from '../../cities/suva/wards/suva-cbd/buildings/offices/suva-general-post-office/model.js';
import * as officeTower from './multi-storey/office-tower/model.js';
import * as governmentBlock from './multi-storey/government-block/model.js';
import * as harbourHotel from './multi-storey/harbour-hotel/model.js';
import * as apartmentTower from './multi-storey/apartment-tower/model.js';
import * as stadiumGrandstand from '../../cities/suva/wards/muanikau/buildings/sport/hfc-bank-stadium/grandstand.js';
import * as hospitalBlock from '../../cities/suva/wards/tamavua/buildings/hospitals/cwm-hospital/model.js';

export const BUILDINGS = {
  'single-storey': [raisedTimberHouse, concreteBlockHouse, cornerShop, bure, warehouse, marketShed, busTerminalShelter, mcdonaldsSuva],
  'double-storey': [verandahShophouse, colonialVilla, walkUpFlats, smallOffice, damodarCity, resortHotel, heritageHotel, civicStoneBlock, albertParkPavilion, fbcBuilding, tikosFloatingRestaurant, regalBuilding],
  'multi-storey': [officeTower, governmentBlock, harbourHotel, apartmentTower, stadiumGrandstand, hospitalBlock, tltbBuilding, suvavouHouse, fijiAirwaysBuilding]
};
BUILDINGS['multi-storey'].push(anzHouse);              // ANZ House on Renwick Road
BUILDINGS['multi-storey'].push(ywcaBuilding);          // the YWCA building (De Vos on the Park) beside Sukuna Park
BUILDINGS['multi-storey'].push(stinsonCarPark, postFiji);   // the Stinson Parade corner at Central Street
BUILDINGS['single-storey'].push(handicraftCentre, suvaFishMarket);
BUILDINGS['double-storey'].push(scottStreetCorner, rbPatelMarketPoint);
BUILDINGS['multi-storey'].push(harbourFront);           // the 1930 clock tower building on Usher Street
BUILDINGS['double-storey'].push(westpacBuilding, chandsClothing);   // Scott Street, from Central Street
BUILDINGS['multi-storey'].push(suvaPostOffice);         // to the clock tower at Edward Street
export const ALL_BUILDINGS = Object.values(BUILDINGS).flat();
