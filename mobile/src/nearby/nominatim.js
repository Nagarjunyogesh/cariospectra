import { fetchWithTimeout } from './timeout';

function haversineKm(lat1, lon1, lat2, lon2) {
  const r = 6371;
  const p1 = (lat1 * Math.PI) / 180;
  const p2 = (lat2 * Math.PI) / 180;
  const dphi = ((lat2 - lat1) * Math.PI) / 180;
  const dl = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dphi / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2;
  return 2 * r * Math.asin(Math.min(1, Math.sqrt(a)));
}

export async function queryNominatimDentists(lat, lng, { includeEmergency = false } = {}) {
  const delta = 0.2;
  const viewbox = `${lng - delta},${lat + delta},${lng + delta},${lat - delta}`;
  const url =
    `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=12` +
    `&q=${encodeURIComponent('dentist')}` +
    `&viewbox=${viewbox}&bounded=1`;
  const res = await fetchWithTimeout(
    url,
    {
      headers: {
        Accept: 'application/json',
        'User-Agent': 'CarioSpectra/1.0 (dental screening app)',
      },
    },
    15000,
  );
  if (!res.ok) throw new Error(`Clinic search failed (${res.status})`);
  const rows = await res.json();
  const seen = new Set();
  const places = [];
  for (const row of rows || []) {
    const name = row.display_name?.split(',')[0]?.trim();
    const plat = Number(row.lat);
    const plng = Number(row.lon);
    if (!name || Number.isNaN(plat)) continue;
    const key = `${name.toLowerCase()}|${plat.toFixed(4)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    places.push({
      id: String(row.place_id || key),
      name,
      kind: /hospital/i.test(row.display_name) ? 'dental hospital' : 'dentist',
      lat: plat,
      lng: plng,
      distance_km: Math.round(haversineKm(lat, lng, plat, plng) * 100) / 100,
      rating: null,
      reviews: null,
      phone: null,
      address: row.display_name || null,
      open_now: null,
      why: includeEmergency
        ? 'General dentist — diagnoses and treats cavities'
        : 'General dentist — routine exam and hygiene',
      emergency: /emerg|24/i.test(name),
    });
  }
  places.sort((a, b) => a.distance_km - b.distance_km);
  return {
    source: 'nominatim',
    include_emergency: includeEmergency,
    places: places.filter((p) => p.distance_km <= 40).slice(0, 8),
  };
}
