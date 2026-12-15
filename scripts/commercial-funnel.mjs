// Offline funnel reporting. Usage: node scripts/commercial-funnel.mjs < nightly-aggregate.json
// Input: JSON array of {source,detailViews,previewClicks,previewViews,applications}.
// Use aggregated, deduplicated counts for one period only. Omit unknown fields
// (or use null); report zero only when measured. Never pass raw form rows.
// Apply the existing TEST exclusion before exporting. No network or storage.
// detailViews/previewViews and CTA clicks require approved first-party analytics;
// applications come only from the verified private intake's source labels.
// Query-level attribution is unknown if the analytics export drops ?from=.
// Same-period rates are not user-level conversion and can exceed 100%.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
export const sources = Object.freeze(["slack-files-upload","gcp-functions-nodejs20-runtime","aws-sdk-javascript-v2","openai-assistants-api","api-preview-direct"]);
export function summarize(rows) {
  if (!Array.isArray(rows) || rows.length > sources.length) throw new Error('Expected one aggregate row per source');
  const fields = ['detailViews','previewClicks','previewViews','applications'];
  const allowed = new Set(['source', ...fields]);
  const known = new Map();
  for (const row of rows) {
    if (!row || typeof row !== 'object' || !sources.includes(row.source) || known.has(row.source) ||
        Object.keys(row).some(key => !allowed.has(key))) throw new Error('Invalid, duplicate or non-aggregate source row');
    if (fields.some(field => row[field] != null && (!Number.isSafeInteger(row[field]) || row[field] < 0))) {
      throw new Error('Counts must be non-negative safe integers or null');
    }
    known.set(row.source, row);
  }
  const ratio = (n,d) => n != null && d > 0 ? n/d : null;
  return sources.map(source => {
    const row = known.get(source) ?? {};
    const [detailViews,previewClicks,previewViews,applications] = fields.map(f => row[f] ?? null);
    return {source,detailViews,previewClicks,previewViews,applications,
      detailToPreviewClickRate:ratio(previewClicks,detailViews),
      previewToApplicationRate:ratio(applications,previewViews)};
  });
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(summarize(JSON.parse(readFileSync(0,'utf8'))), null, 2));
}
