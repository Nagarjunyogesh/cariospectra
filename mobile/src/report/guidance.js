// Turns a detection result into patient-friendly precautions and next steps.
// Informational only — not medical advice. Appointment booking / contacting a
// doctor is intentionally out of scope; we only *suggest* seeing a dentist.

const PREVENTIVE = [
  'Brush twice daily with fluoride toothpaste.',
  'Clean between teeth daily (floss or interdental brush).',
  'Limit sugary foods and drinks, especially between meals.',
  'Avoid tobacco, which raises the risk of oral disease.',
];

/**
 * @param {object} result  DetectResponse from the backend
 * @returns {{level, title, summary, precautions, nextSteps}}
 */
export function verdictTone(verdict) {
  if (verdict === 'Caries Detected') return 'danger';
  if (verdict === 'Not a dental image') return 'warn';
  return 'clear';
}

export function getGuidance(result) {
  const positive = result?.verdict === 'Caries Detected';
  const count = result?.count || 0;
  const maxConf = (result?.detections || []).reduce(
    (m, d) => Math.max(m, d.confidence || 0),
    0,
  );

  if (result?.verdict === 'Not a dental image') {
    return {
      level: 'warn',
      title: 'This is not a dental image',
      summary:
        'The photo does not look like a close-up of teeth or a dental X-ray, ' +
        'so it was not analysed for caries. Point the camera at the tooth ' +
        '(or import a radiograph) and try again.',
      precautions: PREVENTIVE,
      nextSteps: [
        'Take a close-up of the tooth or gums, or import a dental X-ray.',
        'Avoid photos of screens, rooms, or other objects.',
        'Hold the camera steady and fill the frame with the tooth.',
      ],
    };
  }

  if (!positive) {
    return {
      level: 'clear',
      title: 'No caries detected',
      summary:
        'This screening did not find signs of caries in the image. Screening ' +
        'is not a substitute for a professional dental exam.',
      precautions: PREVENTIVE,
      nextSteps: [
        'Keep up your routine oral hygiene.',
        'Visit a dentist for a routine check-up every 6 months.',
        'Re-scan or see a dentist if you notice pain, sensitivity, or spots.',
      ],
    };
  }

  // Caries found — grade urgency by confidence / number of regions.
  let level = 'low';
  if (maxConf >= 0.7 || count >= 3) level = 'high';
  else if (maxConf >= 0.5 || count >= 2) level = 'moderate';

  const urgency = {
    low: 'Consider booking a dental check-up in the coming weeks.',
    moderate: 'It is advisable to see a dentist soon for a clinical evaluation.',
    high:
      'A dental visit is strongly recommended — please see a dentist promptly ' +
      'for confirmation and treatment.',
  }[level];

  return {
    level,
    title: 'Possible caries detected',
    summary:
      `The screening highlighted ${count} region${count === 1 ? '' : 's'} that ` +
      `may indicate caries (highest confidence ${(maxConf * 100).toFixed(0)}%). ` +
      'This is a preliminary result and needs a dentist to confirm.',
    precautions: [
      ...PREVENTIVE,
      'Avoid very hot, cold, or sugary items if you feel sensitivity.',
      'Do not attempt to treat or pick at the affected area yourself.',
    ],
    nextSteps: [
      urgency,
      'Take this report with you to your dental appointment.',
      'Seek prompt care if you develop pain, swelling, or fever.',
    ],
  };
}

/**
 * What kind of nearby facility to suggest after a screening.
 * Non-dental photos get nothing. Pain symptoms raise urgency to emergency-capable care.
 */
export function careNeed(result, profile) {
  if (result?.verdict === 'Not a dental image') {
    return { show: false, level: 'none', headline: '', mapsQuery: '' };
  }

  const symptoms = String(profile?.symptoms || '').toLowerCase();
  const urgentSymptom = /pain|swell|fever|abscess|throb/.test(symptoms);
  const guidance = getGuidance(result);
  let level = guidance.level;

  if (result?.verdict === 'No Caries') {
    return {
      show: true,
      level: 'routine',
      headline: 'Dentists near you for a routine check-up',
      blurb: 'No caries was flagged. Ranked by how close they are and whether they do routine dental exams.',
      mapsQuery: 'dentist',
    };
  }

  if (urgentSymptom) level = 'high';
  if (level === 'clear') level = 'low';

  const emergency = level === 'high';
  return {
    show: true,
    level: emergency ? 'high' : level === 'moderate' ? 'moderate' : 'low',
    headline: emergency
      ? 'Nearby clinics that can treat this now'
      : 'Nearby dentists who treat cavities',
    blurb: emergency
      ? 'Ranked by who can treat caries or pain, then by distance. Prefer same-day or emergency dental care if you have swelling.'
      : 'Only dentists and dental clinics — not general hospitals. Ranked by who treats cavities, then by how close they are.',
    mapsQuery: emergency ? 'emergency dentist' : 'dentist',
  };
}

export const LEVEL_COLORS = {
  clear: '#2E9E5B',
  warn: '#B8770B',
  low: '#C98A00',
  moderate: '#E08600',
  high: '#E5484D',
};
