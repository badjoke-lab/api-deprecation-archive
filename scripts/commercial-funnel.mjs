// Offline funnel reporting. Usage: node scripts/commercial-funnel.mjs < nightly-aggregate.json
// Input: JSON array of {source,detailViews,previewClicks,previewViews,applications}.
// Use aggregated, deduplicated counts for one period only. Omit unknown fields
// (or use null); report zero only when measured. Never pass raw form rows.
// applications is null or {submissions,testSubmissions}, with both counts measured.
// The private intake operator groups the same date range, archive and source,
// counting the explicit TEST marker. This script subtracts TEST before reporting.
// Keep raw responses private. No network or storage.
// detailViews/previewViews and CTA clicks require approved first-party analytics;
// applications come only from the verified private intake's source labels.
// Query-level attribution is unknown if the analytics export drops ?from=.
// Cloudflare/first-party pageviews can populate page metrics only at verified scope;
// CTA clicks need an existing approved event export. Search clicks are not pageviews.
// If analytics loses the source parameter, do not guess or apportion totals.
// Ratios are aggregate same-period counts, not user-level conversion; values may exceed 1.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
export const sources = Object.freeze(["slack-files-upload","gcp-functions-nodejs20-runtime","aws-sdk-javascript-v2","openai-assistants-api","api-preview-direct"]);
export function summarize(rows) {
  if (!Array.isArray(rows) || rows.length > sources.length) throw new Error('Expected one aggregate row per source');
  const fields = ['detailViews','previewClicks','previewViews','applications'];
  const isCount = value => Number.isSafeInteger(value) && value >= 0;
  const allowed = new Set(['source', ...fields]);
  const known = new Map();
  for (const row of rows) {
    if (!row || typeof row !== 'object' || !sources.includes(row.source) || known.has(row.source) ||
        Object.keys(row).some(key => !allowed.has(key))) throw new Error('Invalid, duplicate or non-aggregate source row');
    if (fields.slice(0, 3).some(field => row[field] != null && !isCount(row[field]))) {
      throw new Error('Counts must be non-negative safe integers or null');
    }
    const counts = row.applications;
    if (counts != null && (typeof counts !== 'object' || Array.isArray(counts) ||
        Object.keys(counts).length !== 2 || !isCount(counts.submissions) ||
        !isCount(counts.testSubmissions) || counts.testSubmissions > counts.submissions)) {
      throw new Error('Expected aggregate submissions and TEST submissions, or null');
    }
    known.set(row.source, row);
  }
  const ratio = (n,d) => n != null && d > 0 ? n/d : null;
  return sources.map(source => {
    const row = known.get(source) ?? {};
    const [detailViews,previewClicks,previewViews] = fields.slice(0, 3).map(f => row[f] ?? null);
    const applications = row.applications == null ? null : row.applications.submissions - row.applications.testSubmissions;
    return {source,detailViews,previewClicks,previewViews,applications,
      samePeriodPreviewClicksPerDetailView:ratio(previewClicks,detailViews),
      samePeriodNonTestApplicationsPerPreviewView:ratio(applications,previewViews)};
  });
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(summarize(JSON.parse(readFileSync(0,'utf8'))), null, 2));
}
