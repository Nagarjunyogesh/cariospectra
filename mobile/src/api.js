import { fetch } from 'expo/fetch';
import { File } from 'expo-file-system';

import { API_BASE_URL } from './config';
import { fetchWithTimeout } from './nearby/timeout';

/** Extra headers so free ngrok does not block API calls with an HTML interstitial. */
function apiHeaders(extra = {}) {
  const headers = { Accept: 'application/json', ...extra };
  if (API_BASE_URL.includes('ngrok')) {
    headers['ngrok-skip-browser-warning'] = 'true';
  }
  return headers;
}

/**
 * Send an image to the backend. Always uses model=auto so the server
 * classifies X-ray vs photo and picks the right weights.
 */
export async function detectCaries(uri, model = 'auto') {
  // Expo SDK 57+: use expo-file-system File + expo/fetch for multipart uploads.
  const form = new FormData();
  form.append('image', new File(uri));
  if (model) form.append('model', model);

  const res = await fetch(`${API_BASE_URL}/detect`, {
    method: 'POST',
    body: form,
    headers: apiHeaders(),
  });

  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      if (body?.detail) detail = body.detail;
    } catch {
      /* non-JSON error body */
    }
    throw new Error(detail);
  }
  return res.json();
}

/** Check the backend is up. */
export async function checkHealth() {
  const res = await fetch(`${API_BASE_URL}/health`, { headers: apiHeaders() });
  if (!res.ok) throw new Error(`Health check failed (${res.status})`);
  return res.json();
}

/**
 * Ask the chatbot a question, sending the patient's data as context.
 * @param {Array<{role:'user'|'assistant', content:string}>} messages
 * @param {object} patient  the profile row
 * @param {Array<object>} scans  recent scan rows
 * @returns {Promise<string>} the assistant's reply
 */
export async function sendChat(messages, patient, scans, nearby = null) {
  const res = await fetch(`${API_BASE_URL}/chat`, {
    method: 'POST',
    headers: apiHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ messages, patient, scans, nearby }),
  });
  if (!res.ok) {
    let detail = `Chat failed (${res.status})`;
    try {
      const body = await res.json();
      if (body?.detail) detail = body.detail;
    } catch {
      /* ignore */
    }
    throw new Error(detail);
  }
  const data = await res.json();
  return data.reply;
}

/**
 * Dentists / dental clinics near lat,lng, filtered to the screening need.
 */
export async function fetchNearbyCare(lat, lng, level = 'moderate') {
  const qs = new URLSearchParams({
    lat: String(lat),
    lng: String(lng),
    level,
    limit: '8',
  });
  const res = await fetchWithTimeout(
    `${API_BASE_URL}/nearby-care?${qs}`,
    { headers: apiHeaders() },
    15000,
  );
  if (!res.ok) {
    let detail = `Nearby search failed (${res.status})`;
    try {
      const body = await res.json();
      if (body?.detail) detail = body.detail;
    } catch {
      /* ignore */
    }
    throw new Error(detail);
  }
  return res.json();
}
