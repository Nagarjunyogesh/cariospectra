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

function toPlace(f, lat, lng, includeEmergency) {
  const props = f.properties || {};
  const [plng, plat] = f.geometry?.coordinates || [];
  if (plat == null || !props.name) return null;
  const kind = /hospital/i.test(props.name) ? 'dental hospital' : 'dentist';
  return {
    id: String(props.osm_id || `${props.name}-${plat}`),
    name: props.name,
    kind,
    lat: plat,
    lng: plng,
    distance_km: Math.round(haversineKm(lat, lng, plat, plng) * 100) / 100,
    rating: null,
    reviews: null,
    phone: null,
    address: [props.street, props.city].filter(Boolean).join(', ') || null,
    open_now: null,
    why:
      kind === 'dental hospital'
        ? 'Dental hospital — can handle more advanced caries care'
        : includeEmergency
          ? 'General dentist — diagnoses and treats cavities'
          : 'General dentist — routine exam and hygiene',
    emergency: /emerg|24/i.test(props.name),
  };
}

export async function queryPhotonDentists(lat, lng, { includeEmergency = false } = {}) {
  const url =
    `https://photon.komoot.io/api/?q=${encodeURIComponent('dentist')}` +
    `&lat=${lat}&lon=${lng}&limit=15` +
    `&osm_tag=amenity:dentist&osm_tag=healthcare:dentist`;
  const res = await fetchWithTimeout(url, { headers: { Accept: 'application/json' } }, 15000);
  if (!res.ok) throw new Error(`Clinic search failed (${res.status})`);
  const data = await res.json();
  const seen = new Set();
  const places = [];
  for (const f of data.features || []) {
    const p = toPlace(f, lat, lng, includeEmergency);
    if (!p || p.distance_km > 40) continue;
    const key = `${p.name.toLowerCase()}|${p.lat.toFixed(4)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    places.push(p);
  }
  places.sort((a, b) => a.distance_km - b.distance_km);
  return { source: 'photon', include_emergency: includeEmergency, places: places.slice(0, 8) };
}
