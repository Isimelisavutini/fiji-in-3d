/*
  Vercel Serverless Function: /api/fiji-rivers
  Proxies live Viti Levu hydrological telemetry directly from Fiji Meteorological & Hydrological
  Services (https://www.met.gov.fj/view-river-level-chart/<id>/) with 5-minute edge caching so
  the browser can read official real-time river water levels, Alert/Warning thresholds, and gauge
  rainfall without CORS issues.
*/
const STATIONS = [
  { id: 62, name: 'Nadi Bridge', basin: 'nadi' },
  { id: 61, name: 'Nadi Back Road', basin: 'nadi' },
  { id: 79, name: 'Votualevu', basin: 'nadi' },
  { id: 71, name: 'Nawaka', basin: 'nadi' },
  { id: 59, name: 'Mulomulo', basin: 'nadi' },
  { id: 81, name: 'Yavuna', basin: 'nadi' },
  { id: 56, name: 'FSC Ba', basin: 'ba' },
  { id: 76, name: 'Toge', basin: 'ba' },
  { id: 52, name: 'Balevuto', basin: 'ba' },
  { id: 69, name: 'Navala', basin: 'ba' },
  { id: 68, name: 'Natawa', basin: 'ba' },
  { id: 80, name: 'Waimanu', basin: 'rewa' },
  { id: 70, name: 'Navolau', basin: 'rewa' },
  { id: 72, name: 'Nayavu', basin: 'rewa' },
  { id: 63, name: 'Nairukuruku', basin: 'rewa' },
  { id: 60, name: 'Nabukaluka', basin: 'rewa' },
  { id: 75, name: 'Sigatoka Town Bridge', basin: 'sigatoka' },
  { id: 57, name: 'Keiyasi', basin: 'sigatoka' },
  { id: 74, name: 'Rakiraki Town', basin: 'rakiraki' },
  { id: 78, name: 'Vatukacevaceva', basin: 'rakiraki' },
  { id: 65, name: 'Narara', basin: 'rakiraki' },
  { id: 67, name: 'Nasivi', basin: 'tavua' },
  { id: 66, name: 'Naseyani', basin: 'tavua' },
  { id: 77, name: 'Tuva', basin: 'tuva' },
  { id: 83, name: 'Emuri', basin: 'tuva' },
];

function parseChart(html, meta) {
  const alertM = html.match(/var\s+alertLevel\s*=\s*\[\[\d+,\s*([-\d.]+)\]/);
  const warnM = html.match(/var\s+warningLevel\s*=\s*\[\[\d+,\s*([-\d.]+)\]/);
  const levelBlock = html.match(/var\s+level\s*=\s*\[(.*?)\];/s);
  const rainBlock = html.match(/var\s+rain\s*=\s*\[(.*?)\];/s);
  let latestM = null, latestAt = null, status = 'offline', rainMm = null;
  if (levelBlock) {
    const pts = [...levelBlock[1].matchAll(/\[(\d+),\s*([-\d.]+)\]/g)];
    if (pts.length) {
      const last = pts[pts.length - 1];
      const ts = Number(last[1]);
      latestM = Math.round(Number(last[2])) / 1000;
      latestAt = new Date(ts).toISOString();
      const ageDays = (Date.now() - ts) / 86400000;
      status = ageDays < 3 ? 'live' : 'stale';
    }
  }
  if (rainBlock) {
    const rpts = [...rainBlock[1].matchAll(/\[(\d+),\s*([-\d.]+)\]/g)];
    if (rpts.length) {
      rainMm = Math.round(rpts.reduce((s, m) => s + Number(m[2]), 0) * 10) / 10;
    }
  }
  return {
    id: meta.id,
    name: meta.name,
    basin: meta.basin,
    alertM: alertM ? Math.round(Number(alertM[1])) / 1000 : null,
    warningM: warnM ? Math.round(Number(warnM[1])) / 1000 : null,
    latestM,
    latestAt,
    rainMm,
    status,
  };
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
  const basinFilter = typeof req.query?.basin === 'string' ? req.query.basin.toLowerCase() : '';
  const targets = basinFilter ? STATIONS.filter(s => s.basin === basinFilter) : STATIONS;

  const settled = await Promise.allSettled(
    targets.map(async meta => {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 7000);
      try {
        const r = await fetch(`https://www.met.gov.fj/view-river-level-chart/${meta.id}/`, {
          signal: ctrl.signal,
          headers: { 'User-Agent': 'virtual-city-fiji-live/1.0' },
        });
        if (!r.ok) return null;
        return parseChart(await r.text(), meta);
      } finally {
        clearTimeout(timer);
      }
    })
  );

  const readings = settled
    .filter(r => r.status === 'fulfilled' && r.value)
    .map(r => r.value);

  res.status(200).json({
    source: 'Fiji Meteorological and Hydrological Services (met.gov.fj)',
    fetchedAt: new Date().toISOString(),
    count: readings.length,
    liveCount: readings.filter(r => r.status === 'live').length,
    stations: readings,
  });
}
