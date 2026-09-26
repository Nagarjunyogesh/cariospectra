// Small shared helpers.

/** Compute integer age from a YYYY-MM-DD date-of-birth string. */
export function computeAge(dob) {
  if (!dob) return null;
  const d = new Date(dob);
  if (isNaN(d.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - d.getFullYear();
  const m = now.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age--;
  return age >= 0 && age < 130 ? age : null;
}

/** True if a string looks like a valid YYYY-MM-DD date. */
export function isValidDob(dob) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dob || '')) return false;
  const d = new Date(dob);
  return !isNaN(d.getTime()) && d < new Date();
}

/** Basic email shape check. */
export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email || '');
}

/** Human-readable timestamp, e.g. "23 Jul 2026, 14:05". */
export function formatDateTime(date = new Date()) {
  return date.toLocaleString(undefined, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
