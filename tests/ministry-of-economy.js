import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const component = readFileSync(
  new URL('../src/components/suva/government/ministry-of-economy/MinistryOfEconomySuva.tsx', import.meta.url),
  'utf8'
);
const scene = readFileSync(
  new URL('../src/components/suva/SuvaCityScene.tsx', import.meta.url),
  'utf8'
);
const osm = readFileSync(
  new URL('../src/components/suva/map/SuvaOsmCityLayer.tsx', import.meta.url),
  'utf8'
);

assert.match(component, /MINISTRY_OF_ECONOMY_SUVA_GPS/);
assert.match(component, /ministry-spiral-stair-tower/);
assert.match(component, /CurvedStairLanding/);
assert.match(component, /MINISTRY OF ECONOMY/);
assert.match(component, /MINISTRY_TELEPORT_ANCHORS/);
assert.match(scene, /<MinistryOfEconomySuva/);
assert.match(osm, /Ministry of Economy/);
console.log('Ministry of Economy landmark checks passed.');
