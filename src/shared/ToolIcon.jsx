// A line icon for each tool; a new tool without one gets the wrench.
const PATHS = {
  'sentkrish-learn': 'M2 9l10-5 10 5-10 5zM6 11v5c3 3 9 3 12 0v-5M22 9v6',
  'jde-layout-designer': 'M4 4h16v16H4zM4 9h16M10 9v11',
  'jde-architecture-explorer': 'M9 3h6v5H9zM3 16h6v5H3zM15 16h6v5h-6zM12 8v4M6 16v-4h12v4',
  'jde-api-reference': 'M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16',
  'json-xml-csv-converter': 'M4 8h15l-4-4M20 16H5l4 4',
  'jde-integration-picker': 'M6 3v12M6 15a3 3 0 1 0 .01 0M18 9a3 3 0 1 0-.01 0M18 9c0 6-6 6-9.500 7.500',
  'flat-file-inspector': 'M6 3h8l4 4v5M14 3v4h4M6 3v18h5M16 14a3.500 3.500 0 1 0 .01 0M19 20l2.500 2',
  'cron-schedule-helper': 'M12 3a9 9 0 1 0 .01 0M12 7v5l3.500 2',
  'orchestrator-json-tester': 'M8 4c-3 0-1 7-4 8 3 1 1 8 4 8M16 4c3 0 1 7 4 8-3 1-1 8-4 8M9 12l2 2 4-4',
  'jde-naming-helper': 'M3 12V4h8l10 10-8 8zM7.500 8.500h.01',
  'pdf-tools': 'M6 3h8l4 4v14H6zM14 3v4h4M9 13h6M9 17h4',
  'julian-converter': 'M4 6h16v15H4zM4 11h16M8 3v5M16 3v5M9 16h6',
};
const WRENCH = 'M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z';

export default function ToolIcon({ slug }) {
  return <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={PATHS[slug] || WRENCH} /></svg>;
}
