export interface FijiTownPreset {
  id: string;
  name: string;
  lat: number;
  lon: number;
  mapUrl: string;
  description: string;
}

export const FIJI_TOWN_PRESETS: FijiTownPreset[] = [
  {
    id: 'suva',
    name: 'Suva Waterfront & CBD',
    lat: -18.14561,
    lon: 178.4230,
    mapUrl: '/cities/suva/map.json',
    description: 'Holiday Inn, Grand Pacific Hotel, Government Buildings, HFC Stadium & Damodar City',
  },
  {
    id: 'hfc-stadium',
    name: 'Suva — HFC Bank Stadium',
    lat: -18.14998,
    lon: 178.44956,
    mapUrl: '/cities/suva/map.json',
    description: 'Laucala Bay National Stadium pitch, 8-lane track & main grandstand',
  },
  {
    id: 'damodar-city',
    name: 'Suva — Damodar City',
    lat: -18.14585,
    lon: 178.44785,
    mapUrl: '/cities/suva/map.json',
    description: 'Grantham Road shopping wings, V-Max Cinemas & courtyard plaza',
  },
  {
    id: 'navua',
    name: 'Navua Town',
    lat: -18.2192,
    lon: 178.1651,
    mapUrl: '/towns/navua/map.json',
    description: 'Queens Road corridor & Thompson Park',
  },
  {
    id: 'pacificharbour',
    name: 'Pacific Harbour',
    lat: -18.2558,
    lon: 178.0620,
    mapUrl: '/towns/pacificharbour/map.json',
    description: 'Resort canals, villas & coastal road network',
  },
  {
    id: 'sigatoka',
    name: 'Sigatoka Town',
    lat: -18.1419,
    lon: 177.5067,
    mapUrl: '/towns/sigatoka/map.json',
    description: 'Sigatoka River bridge, Lawaqa Park & market precinct',
  },
  {
    id: 'nadi',
    name: 'Nadi Town',
    lat: -17.8007,
    lon: 177.4165,
    mapUrl: '/towns/nadi/map.json',
    description: 'Queens Road commercial strip, Nadi Market & Bus Station',
  },
  {
    id: 'denarau',
    name: 'Denarau Island',
    lat: -17.7755,
    lon: 177.3812,
    mapUrl: '/towns/denarau/map.json',
    description: 'Denarau marina, golf course & beachfront resort circuit',
  },
  {
    id: 'lautoka',
    name: 'Lautoka City',
    lat: -17.6122,
    lon: 177.4526,
    mapUrl: '/cities/lautoka/map.json',
    description: 'Sugar City grid, Churchill Park & wharf precinct',
  },
  {
    id: 'ba',
    name: 'Ba Town',
    lat: -17.5342,
    lon: 177.6742,
    mapUrl: '/towns/ba/map.json',
    description: 'Kings Road river crossing & Govind Park',
  },
  {
    id: 'tavua',
    name: 'Tavua Town',
    lat: -17.4418,
    lon: 177.8623,
    mapUrl: '/towns/tavua/map.json',
    description: 'North coast Kings Road commercial corridor',
  },
  {
    id: 'vatukoula',
    name: 'Vatukoula',
    lat: -17.5128,
    lon: 177.855,
    mapUrl: '/towns/vatukoula/map.json',
    description: 'Vatukoula gold mining town',
  },
  {
    id: 'rakiraki',
    name: 'Rakiraki Town',
    lat: -17.3612,
    lon: 178.1583,
    mapUrl: '/towns/rakiraki/map.json',
    description: 'Vaileka town centre & Suncoast junction',
  },
  {
    id: 'korovou',
    name: 'Korovou Town',
    lat: -17.8132,
    lon: 178.5321,
    mapUrl: '/towns/korovou/map.json',
    description: 'Tailevu dairy & Kings Road hub',
  },
  {
    id: 'nausori',
    name: 'Nausori Town',
    lat: -18.0243,
    lon: 178.5416,
    mapUrl: '/towns/nausori/map.json',
    description: 'Rewa Bridge gateway, Ratu Cakobau Park & Nausori Market',
  },
];
