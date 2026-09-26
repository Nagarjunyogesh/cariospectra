// Persisting scans + their images so History and report re-downloads work.
// Camera/gallery images live in a temp cache that can be cleared; we copy the
// image into the app's document directory and store that permanent path.
import * as FileSystem from 'expo-file-system/legacy';
import { createScan } from './db/database';

const SCAN_DIR = `${FileSystem.documentDirectory}scans/`;
const DISCLAIMER =
  'CarioSpectra provides a preliminary screening result only and is not a ' +
  'medical diagnosis. Please consult a qualified dentist for confirmation and treatment.';

async function ensureDir() {
  try {
    await FileSystem.makeDirectoryAsync(SCAN_DIR, { intermediates: true });
  } catch (e) {
    /* already exists */
  }
}

function newPath(mime) {
  const ext = mime && mime.includes('png') ? 'png' : 'jpg';
  return `${SCAN_DIR}scan-${Date.now()}.${ext}`;
}

async function persistImage(base64, mime) {
  if (!base64) return null;
  await ensureDir();
  const path = newPath(mime);
  await FileSystem.writeAsStringAsync(path, base64, {
    encoding: FileSystem.EncodingType.Base64,
  });
  return path;
}

// Fallback when we only have a (temporary) file uri: copy it into permanent
// storage now, while the temp file still exists.
async function copyToStore(uri, mime) {
  if (!uri) return null;
  await ensureDir();
  const path = newPath(mime);
  await FileSystem.copyAsync({ from: uri, to: path });
  return path;
}

/** Read a stored image file back into a data: URI (for the PDF report). */
export async function readImageDataUri(uri) {
  if (!uri) return null;
  try {
    const base64 = await FileSystem.readAsStringAsync(uri, {
      encoding: FileSystem.EncodingType.Base64,
    });
    const mime = uri.endsWith('.png') ? 'image/png' : 'image/jpeg';
    return `data:${mime};base64,${base64}`;
  } catch (e) {
    return null;
  }
}

/** Save a completed scan (with a permanent copy of its image). Returns scan id. */
export async function saveScan(userId, result, image) {
  let imagePath = null;
  try {
    if (image?.base64) imagePath = await persistImage(image.base64, image.mime);
    else if (image?.uri) imagePath = await copyToStore(image.uri, image.mime);
  } catch (e) {
    imagePath = image?.uri ?? null; // still save the scan even if the copy fails
  }
  return createScan(userId, {
    model: result.model,
    verdict: result.verdict,
    count: result.count,
    detections: result.detections,
    image_uri: imagePath,
    image_width: result.image_width,
    image_height: result.image_height,
  });
}

/** Rebuild a result-shaped object from a stored scan row (for the detail view). */
export function scanToResult(row) {
  let detections = [];
  try {
    detections = JSON.parse(row.detections_json || '[]');
  } catch (e) {
    detections = [];
  }
  return {
    model: row.model,
    model_type: 'caries',
    verdict: row.verdict,
    count: row.count ?? detections.length,
    detections,
    image_width: row.image_width,
    image_height: row.image_height,
    disclaimer: DISCLAIMER,
  };
}
