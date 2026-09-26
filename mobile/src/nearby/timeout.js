export function withTimeout(promise, ms, label = 'Request') {
  let t;
  const timeout = new Promise((_, reject) => {
    t = setTimeout(() => reject(new Error(`${label} timed out`)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(t));
}

/** Do not pass AbortSignal — Expo fetch treats abort as "request has been cancelled". */
export function fetchWithTimeout(url, options = {}, ms = 15000) {
  return withTimeout(fetch(url, options), ms, 'Clinic search');
}

export function friendlyNearbyError(err) {
  const msg = String(err?.message || err || '');
  if (/denied|permission/i.test(msg)) return msg;
  if (/cancel|abort|timed out/i.test(msg)) {
    return 'Clinic search is taking too long. Check your internet and try again.';
  }
  return msg || 'Could not find nearby clinics.';
}
