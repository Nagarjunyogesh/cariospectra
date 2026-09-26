import { Platform } from 'react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system/legacy';

import { getGuidance, LEVEL_COLORS } from './guidance';
import { computeAge, formatDateTime } from '../utils';
import { getSetting, setSetting } from '../db/database';

const DOWNLOAD_DIR_KEY = 'download_dir_uri';

/** Build a friendly, filesystem-safe base name: patient name + date + time.
 *  Time is included so multiple reports on the same day don't collide. */
function reportBaseName(profile) {
  const name = (profile?.full_name || 'Patient')
    .trim()
    .replace(/[^\w]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40) || 'Patient';
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  const date = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  const time = `${p(d.getHours())}-${p(d.getMinutes())}-${p(d.getSeconds())}`;
  return `CarioSpectra-Report-${name}-${date}_${time}`;
}

const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

function row(label, value) {
  if (value == null || value === '') return '';
  return `<tr><td class="k">${esc(label)}</td><td class="v">${esc(value)}</td></tr>`;
}

function patientTable(profile) {
  if (!profile) return '<p class="muted">No patient details on file.</p>';
  const age = computeAge(profile.dob);
  return `<table class="kv">
    ${row('Name', profile.full_name)}
    ${row('Date of birth', profile.dob)}
    ${row('Age', age != null ? `${age} years` : null)}
    ${row('Sex', profile.sex)}
    ${row('Phone', profile.phone)}
    ${row('Main symptoms', profile.symptoms)}
    ${row('Brushing', profile.brushing)}
    ${row('Tobacco use', profile.tobacco)}
    ${row('Frequent sugary intake', profile.sugar)}
    ${row('Last dental visit', profile.last_visit)}
  </table>`;
}

function imageBlock(imageDataUri, detections) {
  if (!imageDataUri) return '';
  const boxes = (detections || [])
    .map((d) => {
      const b = d.box_norm;
      const left = (b.x1 * 100).toFixed(2);
      const top = (b.y1 * 100).toFixed(2);
      const w = ((b.x2 - b.x1) * 100).toFixed(2);
      const h = ((b.y2 - b.y1) * 100).toFixed(2);
      return `<div class="box" style="left:${left}%;top:${top}%;width:${w}%;height:${h}%">
                <span class="tag">${esc(d.label)} ${(d.confidence * 100).toFixed(0)}%</span>
              </div>`;
    })
    .join('');
  return `<div class="imgwrap"><img src="${imageDataUri}" />${boxes}</div>`;
}

function detectionsTable(detections) {
  if (!detections || detections.length === 0) {
    return '<p class="muted">No caries regions were detected.</p>';
  }
  const rows = detections
    .map(
      (d, i) =>
        `<tr><td>${i + 1}</td><td>${esc(d.label)}</td><td>${(d.confidence * 100).toFixed(1)}%</td></tr>`,
    )
    .join('');
  return `<table class="grid">
    <thead><tr><th>#</th><th>Finding</th><th>Confidence</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>`;
}

function list(items) {
  return `<ul>${items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>`;
}

function buildHtml({ profile, result, imageDataUri }) {
  const g = getGuidance(result);
  const now = new Date();
  const reportId =
    'CS-' +
    now.getFullYear() +
    String(now.getMonth() + 1).padStart(2, '0') +
    String(now.getDate()).padStart(2, '0') +
    '-' +
    String(now.getHours()).padStart(2, '0') +
    String(now.getMinutes()).padStart(2, '0') +
    String(now.getSeconds()).padStart(2, '0');
  const verdictColor =
    result.verdict === 'Caries Detected'
      ? '#E5484D'
      : result.verdict === 'Not a dental image'
        ? '#B8770B'
        : '#2E9E5B';
  const levelColor = LEVEL_COLORS[g.level] || '#2E90FA';

  return `<!DOCTYPE html><html><head><meta charset="utf-8"/>
  <style>
    * { box-sizing: border-box; }
    body { font-family: -apple-system, Roboto, Helvetica, Arial, sans-serif;
           color: #0F2733; margin: 0; padding: 28px; font-size: 13px; }
    h1 { font-size: 22px; margin: 0; color: #1B6FD6; }
    h2 { font-size: 14px; text-transform: uppercase; letter-spacing: .5px;
         color: #5B7280; border-bottom: 1px solid #E1E9EE; padding-bottom: 4px;
         margin: 22px 0 10px; }
    .head { display: flex; justify-content: space-between; align-items: flex-start;
            border-bottom: 2px solid #2E90FA; padding-bottom: 12px; }
    .muted { color: #5B7280; }
    .meta { text-align: right; font-size: 11px; color: #5B7280; }
    table.kv { width: 100%; border-collapse: collapse; }
    table.kv td { padding: 4px 6px; vertical-align: top; }
    table.kv td.k { color: #5B7280; width: 42%; }
    table.kv td.v { font-weight: 600; }
    table.grid { width: 100%; border-collapse: collapse; }
    table.grid th, table.grid td { border: 1px solid #E1E9EE; padding: 6px 8px; text-align: left; }
    table.grid th { background: #F5F9FB; }
    .verdict { display: inline-block; padding: 6px 14px; border-radius: 999px;
               color: #fff; font-weight: 700; background: ${verdictColor}; }
    .imgwrap { position: relative; display: inline-block; max-width: 100%; margin-top: 8px; }
    .imgwrap img { max-width: 320px; width: 100%; border-radius: 8px; display: block; }
    .box { position: absolute; border: 2px solid #E5484D; box-sizing: border-box; }
    .tag { position: absolute; top: -15px; left: 0; background: #E5484D; color: #fff;
           font-size: 8px; padding: 1px 3px; white-space: nowrap; border-radius: 2px; }
    .assess { border-left: 4px solid ${levelColor}; background: #FAFDFE;
              padding: 10px 14px; border-radius: 4px; }
    ul { margin: 6px 0; padding-left: 18px; }
    li { margin: 3px 0; }
    .disclaimer { margin-top: 22px; font-size: 11px; color: #7A5B10;
                  background: #FFF7E6; border: 1px solid #F2D28B; border-radius: 6px; padding: 10px; }
    .foot { margin-top: 18px; font-size: 10px; color: #9AA7B0; text-align: center; }
  </style></head><body>
    <div class="head">
      <div>
        <h1>CarioSpectra</h1>
        <div class="muted">Dental Caries Screening Report</div>
      </div>
      <div class="meta">
        Report ID: <b>${reportId}</b><br/>
        Generated: ${esc(formatDateTime(now))}
      </div>
    </div>

    <h2>Patient Details</h2>
    ${patientTable(profile)}

    <h2>Screening Result</h2>
    <p><span class="verdict">${esc(result.verdict)}</span>
       &nbsp;<span class="muted">Model: ${esc(result.model || result.model_name || '—')}</span></p>
    ${imageBlock(imageDataUri, result.detections)}
    <div style="margin-top:12px">${detectionsTable(result.detections)}</div>

    <h2>Assessment</h2>
    <div class="assess">
      <b>${esc(g.title)}</b>
      <p style="margin:6px 0 0">${esc(g.summary)}</p>
    </div>

    <h2>Precautions</h2>
    ${list(g.precautions)}

    <h2>Recommended Next Steps</h2>
    ${list(g.nextSteps)}

    <div class="disclaimer">
      <b>Disclaimer:</b> ${esc(
        result.disclaimer ||
          'CarioSpectra provides a preliminary screening result only and is not a medical diagnosis. Please consult a qualified dentist.',
      )}
    </div>
    <div class="foot">Generated by CarioSpectra — AI dental caries screening. Not a substitute for professional dental care.</div>
  </body></html>`;
}

/**
 * Build the report PDF and open the share/save sheet.
 * @param {{profile, result, imageDataUri}} args
 * @returns {Promise<string>} the PDF file uri
 */
/**
 * Save the report PDF to a real folder.
 *  - Android: writes straight into a user-chosen folder (Downloads) via the
 *    Storage Access Framework. Prompts once for the folder, then remembers it.
 *  - iOS: opens "Save to Files" (iOS has no public Downloads folder).
 *
 * @returns {{method: 'saved'|'shared', fileName: string}}
 */
export async function downloadReport({ profile, result, imageDataUri }) {
  const html = buildHtml({ profile, result, imageDataUri });
  // base64 avoids ever *reading* expo-print's cache file (Android blocks that).
  const { base64 } = await Print.printToFileAsync({ html, base64: true });
  if (!base64) throw new Error('Could not generate the PDF.');

  const base = reportBaseName(profile);
  const fileName = `${base}.pdf`;

  // Always keep a file:// copy in app documents — this is what we share from
  // (a location the share sheet is allowed to read).
  const docUri = `${FileSystem.documentDirectory}${fileName}`;
  await FileSystem.writeAsStringAsync(docUri, base64, {
    encoding: FileSystem.EncodingType.Base64,
  });

  if (Platform.OS === 'android') {
    const SAF = FileSystem.StorageAccessFramework;

    const ensureDir = async () => {
      const dirUri = await getSetting(DOWNLOAD_DIR_KEY);
      if (dirUri) return dirUri;
      const perm = await SAF.requestDirectoryPermissionsAsync();
      if (!perm.granted) throw new Error('Folder permission was not granted.');
      await setSetting(DOWNLOAD_DIR_KEY, perm.directoryUri);
      return perm.directoryUri;
    };

    const dirUri = await ensureDir();
    let fileUri;
    try {
      fileUri = await SAF.createFileAsync(dirUri, base, 'application/pdf');
    } catch (e) {
      // Saved folder may have been revoked/moved — ask again once.
      const perm = await SAF.requestDirectoryPermissionsAsync();
      if (!perm.granted) throw new Error('Folder permission was not granted.');
      await setSetting(DOWNLOAD_DIR_KEY, perm.directoryUri);
      fileUri = await SAF.createFileAsync(perm.directoryUri, base, 'application/pdf');
    }
    await FileSystem.writeAsStringAsync(fileUri, base64, {
      encoding: FileSystem.EncodingType.Base64,
    });
    return { method: 'saved', fileName, shareUri: docUri };
  }

  // iOS — no public Downloads folder; open Save to Files / share sheet directly.
  if (!(await Sharing.isAvailableAsync())) {
    throw new Error('Saving is not available on this device.');
  }
  await Sharing.shareAsync(docUri, {
    UTI: 'com.adobe.pdf',
    mimeType: 'application/pdf',
    dialogTitle: 'Save CarioSpectra report',
  });
  return { method: 'shared', fileName, shareUri: docUri };
}

/** Open the share sheet for an already-generated report (e.g. email a dentist). */
export async function shareReport(uri) {
  if (!(await Sharing.isAvailableAsync())) {
    throw new Error('Sharing is not available on this device.');
  }
  await Sharing.shareAsync(uri, {
    UTI: 'com.adobe.pdf',
    mimeType: 'application/pdf',
    dialogTitle: 'Share CarioSpectra report',
  });
}
