// A rule-of-thumb guide, not a design. It scores common JD Edwards integration patterns against your answers.
// Always confirm what your Tools Release and licences support before committing to a design.

export const QUESTIONS = [
  { id: 'dir', label: 'What needs to happen?', options: [['', 'Choose…'], ['in', 'Send data into JD Edwards (create or update)'], ['out', 'Send data out when something happens in JD Edwards'], ['both', 'Both directions'], ['read', 'Read data from JD Edwards without changing it']] },
  { id: 'timing', label: 'How quickly must it happen?', options: [['', 'Choose…'], ['real', 'Right away (seconds)'], ['near', 'Within a few minutes'], ['batch', 'On a schedule (hourly or nightly)']] },
  { id: 'volume', label: 'How much data per run?', options: [['', 'Choose…'], ['low', 'One or a few records at a time'], ['med', 'Hundreds'], ['high', 'Thousands or more']] },
  { id: 'other', label: 'What can the other system do?', options: [['', 'Choose…'], ['rest', 'Call and expose REST / JSON APIs'], ['soap', 'Call and expose SOAP / XML web services'], ['files', 'Only exchange files'], ['db', 'Only read or write database tables']] },
  { id: 'logic', label: 'Must the data pass through JD Edwards business logic and validation?', options: [['', 'Choose…'], ['yes', 'Yes'], ['no', 'No, it is read-only reporting data']] },
  { id: 'staging', label: 'Do you need to review and fix bad records before they post?', options: [['', 'Choose…'], ['yes', 'Yes'], ['no', 'No']] },
];

const PATTERNS = {
  orch: {
    name: 'Orchestrator',
    what: 'A REST service you build in Orchestrator Studio, which runs JD Edwards logic (forms, business functions, data) and returns JSON.',
    watch: ['Best for individual transactions, not bulk loads.', 'Design the inputs and outputs carefully. Changing them later breaks callers.', 'Secure the service account and give it only what it needs.'],
  },
  ais: {
    name: 'AIS form and data services (REST)',
    what: 'Direct REST calls to JD Edwards forms and tables through the Application Interface Services server. Orchestrator is built on the same layer.',
    watch: ['Calling forms directly ties your code to the form layout.', 'Prefer Orchestrator when you can: it hides the form details behind a stable service.'],
  },
  bssv: {
    name: 'Business Services (BSSV, SOAP)',
    what: 'SOAP/XML web services that wrap JD Edwards business functions, with published services for many common transactions.',
    watch: ['SOAP/XML is heavier than REST. Check the services you need exist in your release.', 'Custom services need Java development and deployment.'],
  },
  zfile: {
    name: 'Z-files (staging tables and processors)',
    what: 'Data lands in staging tables (Z tables), then a JD Edwards processor validates it and posts it, with error records you can review.',
    watch: ['Two steps: load, then process. Plan for monitoring and clean-up.', 'Never skip the processor and write straight into live tables.'],
  },
  ube: {
    name: 'Batch jobs (UBE) with flat files',
    what: 'Scheduled batch reports that read or write files, often picked up or dropped over secure file transfer.',
    watch: ['Agree the file layout, encoding and error handling in writing.', 'Reconcile counts and totals after every run.'],
  },
  events: {
    name: 'Real-time events (outbound)',
    what: 'JD Edwards publishes a message when something happens, such as an order being saved, for other systems to act on.',
    watch: ['Design for the receiver being down: queue, retry and monitor.', 'Events tell you something happened. They are not a full data feed.'],
  },
  dad: {
    name: 'Read-only data access (Data Access Driver / reporting copy)',
    what: 'Reporting and analytics tools read JD Edwards data directly, ideally from a read-only copy.',
    watch: ['Read-only. Never write to JD Edwards tables with SQL.', 'Business logic is bypassed, so reports can disagree with what the screens show. Test with users.', 'Heavy queries on the live database can slow down users. Prefer a reporting copy.'],
  },
};

export function recommend(a) {
  const sc = {}; const why = {};
  const S = (p, d, reason) => { sc[p] = (sc[p] || 0) + d; if (d > 0 && reason) (why[p] = why[p] || []).push(reason); };
  Object.keys(PATTERNS).forEach((k) => { sc[k] = 0; why[k] = []; });
  const { dir, timing, volume, other, logic, staging } = a;
  const writes = dir === 'in' || dir === 'out' || dir === 'both';

  // Orchestrator
  if (dir) S('orch', dir === 'out' ? 1 : 2, 'Handles individual transactions in either direction.');
  if (timing === 'real') S('orch', 3, 'You need an answer right away.'); if (timing === 'near') S('orch', 2, 'Works well for near-real-time calls.'); if (timing === 'batch') S('orch', -1);
  if (volume === 'low') S('orch', 3, 'Volumes are small enough for one call per record.'); if (volume === 'med') S('orch', 1); if (volume === 'high') S('orch', -3);
  if (other === 'rest') S('orch', 3, 'The other system speaks REST and JSON.'); if (other === 'soap') S('orch', 1); if (other === 'files' || other === 'db') S('orch', -2);
  if (logic === 'yes') S('orch', 1, 'Runs through JD Edwards logic and validation.');

  // AIS
  if (dir === 'in' || dir === 'read' || dir === 'both') S('ais', 1);
  if (timing === 'real') S('ais', 3, 'Direct and fast for interactive calls.'); if (timing === 'near') S('ais', 1);
  if (volume === 'low') S('ais', 2, 'Suits low volumes.'); if (volume === 'high') S('ais', -3);
  if (other === 'rest') S('ais', 2, 'REST and JSON on both sides.'); if (other === 'files' || other === 'db') S('ais', -3);

  // Business Services
  if (writes) S('bssv', 2, 'Covers create and update transactions.');
  if (timing === 'real' || timing === 'near') S('bssv', 2, 'Real-time or near-real-time web service calls.');
  if (volume === 'low') S('bssv', 2); if (volume === 'med') S('bssv', 1); if (volume === 'high') S('bssv', -2);
  if (other === 'soap') S('bssv', 4, 'The other system speaks SOAP and XML.'); if (other === 'files' || other === 'db') S('bssv', -1);
  if (logic === 'yes') S('bssv', 2, 'Runs the same business functions as the screens.');

  // Z-files
  if (writes) S('zfile', 2, 'Built for loading and extracting transaction data.');
  if (timing === 'batch') S('zfile', 3, 'Suits scheduled loads.'); if (timing === 'near') S('zfile', 2); if (timing === 'real') S('zfile', -2);
  if (volume === 'high') S('zfile', 3, 'Handles large volumes in bulk.'); if (volume === 'med') S('zfile', 2, 'Handles hundreds of records per run.');
  if (other === 'db') S('zfile', 3, 'The other system can load staging tables.'); if (other === 'files') S('zfile', 2, 'Files can be loaded into staging tables first.');
  if (staging === 'yes') S('zfile', 4, 'You can review and fix errors before records post.');
  if (logic === 'yes') S('zfile', 1, 'The processor applies JD Edwards validation.');
  if (dir === 'read') S('zfile', -3);

  // UBE + files
  if (dir === 'in' || dir === 'out' || dir === 'both' || dir === 'read') S('ube', 1);
  if (timing === 'batch') S('ube', 3, 'Runs on a schedule.'); if (timing === 'real') S('ube', -3);
  if (volume === 'high') S('ube', 3, 'Files are efficient for large volumes.'); if (volume === 'med') S('ube', 2);
  if (other === 'files') S('ube', 4, 'The other system only exchanges files.'); if (other === 'db') S('ube', -1);
  if (staging === 'yes') S('ube', 1);

  // Events
  if (dir === 'out') S('events', 6, 'JD Edwards must tell the other system when something happens.'); else if (dir === 'both') S('events', 4, 'JD Edwards must tell the other system when something happens.'); else S('events', -5);
  if (timing === 'real') S('events', 3, 'Events fire as the change happens.'); if (timing === 'near') S('events', 2);
  if (volume === 'low' || volume === 'med') S('events', 1);

  // Read-only
  if (dir === 'read') S('dad', 5, 'You only need to read data.'); else S('dad', -6);
  if (other === 'db') S('dad', 2, 'The other system works with database tables.');
  if (logic === 'no') S('dad', 2, 'Business logic is not needed for reporting data.'); if (logic === 'yes') S('dad', -2);

  const ranked = Object.keys(PATTERNS).map((k) => ({ id: k, score: sc[k], ...PATTERNS[k], why: [...new Set(why[k])] })).sort((x, y) => y.score - x.score);
  const top = ranked[0].score;
  return ranked.filter((r, i) => i === 0 || (r.score >= 4 && r.score >= top - 3)).slice(0, 3)
    .map((r, i) => ({ ...r, tier: i === 0 ? 'Best fit' : 'Also worth considering' }));
}
