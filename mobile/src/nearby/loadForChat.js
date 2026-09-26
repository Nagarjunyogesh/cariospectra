import { careNeed } from '../report/guidance';
import { getUserCoords, searchNearbyClinics } from './search';

/** Latest real screening, skipping "not a dental image" frames. */
export function resultFromScans(scans, profile) {
  const row = (scans || []).find((s) => s.verdict && s.verdict !== 'Not a dental image');
  if (!row) {
    return { verdict: 'No Caries', count: 0, detections: [] };
  }
  let detections = [];
  try {
    detections = row.detections_json ? JSON.parse(row.detections_json) : [];
  } catch {
    detections = [];
  }
  return {
    verdict: row.verdict,
    count: row.count || detections.length || 0,
    detections,
  };
}

export async function loadNearbyForChat(scans, profile) {
  const need = careNeed(resultFromScans(scans, profile), profile);
  if (!need.show) return null;
  try {
    const { lat, lng } = await getUserCoords();
    return await searchNearbyClinics(lat, lng, need.level);
  } catch {
    return null;
  }
}
