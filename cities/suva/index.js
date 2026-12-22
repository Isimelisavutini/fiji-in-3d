export * from './landmarks.js';
export { tappooSite, connectTappooShowcase } from './wards/suva-cbd/buildings/shopping/tappoo-city/showcase.js';
export * as wards from './wards/index.js';
export * as bridges from './bridges/index.js';
export * as waterfront from './waterfront/index.js';
export * as roads from './roads/index.js';
export const mapUrl = new URL('./map.json', import.meta.url);
