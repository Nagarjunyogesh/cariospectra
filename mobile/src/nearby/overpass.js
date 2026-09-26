/** Client fallback if the Lightning API is still on an older build. */

import { fetchWithTimeout } from './timeout';

const ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
];

function haversineKm(lat1, lon1, lat2, lon2) {
  const r = 6371;
  const p1 = (lat1 * Math.PI) / 180;
  const p2 = (lat2 * Math.PI) / 180;
  const dphi = ((lat2 - lat1) * Math.PI) / 180;
  const dl = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dphi / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2;
  return 2 * r * Math.asin(Math.sqrt(Math.min(1, a)));
}

function coords(el) {
  if (el.lat != null && el.lon != null) return { lat: el.lat, lng: el.lon };
  if (el.center?.lat != null) return { lat: el.center.lat, lng: el.center.lon };
  return null;
}

export async function queryOverpassDentists(lat, lng, { includeEmergency = false } = {}) {
  const radius = includeEmergency ? 12000 : 8000;
  const extra = includeEmergency
    ? `nwr["amenity"="hospital"]["name"~"dent|oral",i](around:${radius},${lat},${lng});`
    : '';
  const q = `[out:json][timeout:20];(
    nwr["amenity"="dentist"](around:${radius},${lat},${lng});
    nwr["healthcare"="dentist"](around:${radius},${lat},${lng});
    ${extra}
  );out center tags;`;

  let lastErr = new Error('Map search failed');
  for (const url of ENDPOINTS) {
    try {
      const res = await fetchWithTimeout(
        url,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: `data=${encodeURIComponent(q)}`,
        },
        15000,
      );
      if (!res.ok) {
        lastErr = new Error(`Map search failed (${res.status})`);
        continue;
      }
      const data = await res.json();
      const seen = new Set();
      const places = [];
      for (const el of data.elements || []) {
        const name = el.tags?.name || el.tags?.['name:en'];
        const c = coords(el);
        if (!name || !c) continue;
        const key = `${name.toLowerCase()}|${c.lat.toFixed(4)}|${c.lng.toFixed(4)}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const isHospital = el.tags?.amenity === 'hospital';
        places.push({
          id: String(el.id),
          name,
          kind: isHospital ? 'dental hospital' : 'dentist',
          lat: c.lat,
          lng: c.lng,
          distance_km: Math.round(haversineKm(lat, lng, c.lat, c.lng) * 100) / 100,
          rating: el.tags?.stars ? Number(el.tags.stars) : null,
          reviews: null,
          phone: el.tags?.phone || el.tags?.['contact:phone'] || null,
          address: el.tags?.['addr:street'] || null,
          open_now: null,
          why: isHospital
            ? 'Dental hospital — can handle more advanced caries care'
            : includeEmergency
              ? 'General dentist — diagnoses and treats cavities'
              : 'General dentist — routine exam and hygiene',
          emergency: /emerg|24/i.test(name),
        });
      }
      places.sort((a, b) => a.distance_km - b.distance_km);
      return { source: 'openstreetmap', include_emergency: includeEmergency, places: places.slice(0, 8) };
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr;
}
