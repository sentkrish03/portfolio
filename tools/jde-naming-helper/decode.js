import { TABLES, SYSTEMS, OBJECTS } from './data.js';

const sysName = (code) => {
  const hit = SYSTEMS.find((s) => s[0] === code) || (code === '03' ? SYSTEMS.find((s) => s[0] === '03B') : null);
  if (hit) return hit[1];
  const n = Number(code);
  if (n >= 55 && n <= 59) return 'Reserved for customer-created systems';
  return '';
};

// Returns { title, rows: [[label, value], ...] } or { err }
export function decode(raw) {
  const s = String(raw || '').trim().toUpperCase().replace(/\s+/g, '');
  if (!s) return { err: 'Type a name such as F4211, SDDOCO, P4210 or 42.' };

  // 1. a table: F4211
  let m = s.match(/^F(\d{2}[A-Z]?\d{2,4}[A-Z]?)$/);
  if (m) {
    const t = TABLES.find((x) => x[0] === s);
    const sys = s.slice(1, 3) + (/^\d{2}[A-Z]/.test(s.slice(1)) ? s[3] : '');
    const rows = [['Kind', 'Table']];
    if (t) { rows.push(['Description', t[2]], ['Column prefix', t[1]], ['Columns', 'start with ' + t[1] + ', followed by the Data Dictionary item']); }
    else rows.push(['Description', 'Not in this quick list. Check Object Librarian for the table description.']);
    rows.push(['System code', sys + (sysName(sys) ? ' · ' + sysName(sys) : '')]);
    return { title: s, rows };
  }

  // 2. a bare system code: 42, 03B, 55
  m = s.match(/^(\d{2}[A-Z]?)$/);
  if (m) {
    const n = sysName(s);
    return { title: 'System code ' + s, rows: [['Kind', 'System code'], ['Name', n || 'Not in this quick list.']] };
  }

  // 3. an object: P4210, R42800, B4200310, W4210A, D4211A, V4211A
  m = s.match(/^([PWRBNDV])(\d{2}[A-Z]?)(\w*)$/);
  if (m) {
    const kind = OBJECTS.find((o) => o[0] === m[1]);
    const sys = m[2];
    return {
      title: s,
      rows: [
        ['Kind', kind ? kind[1] : 'Object'],
        ['System code', sys + (sysName(sys) ? ' · ' + sysName(sys) : '')],
        ['Number', m[3] || '(none)'],
        ['Tip', 'Object names are the type letter, then the system code, then a sequence. Check Object Librarian for what this one does.'],
      ],
    };
  }

  // 4. a table prefix alone: SD
  const byPrefix = TABLES.filter((t) => t[1] === s);
  if (byPrefix.length) {
    return { title: 'Prefix ' + s, rows: [['Kind', 'Table column prefix'], ...byPrefix.map((t) => [t[0], t[2]])] };
  }

  // 5. a column: SDDOCO = SD + DOCO
  m = s.match(/^([A-Z][A-Z0-9])([A-Z][A-Z0-9]{1,9})$/);
  if (m) {
    const t = TABLES.filter((x) => x[1] === m[1]);
    if (t.length) {
      return {
        title: s,
        rows: [
          ['Kind', 'Table column'],
          ['Column prefix', m[1]],
          [t.length > 1 ? 'Tables using it' : 'Table', t.map((x) => x[0] + ' ' + x[2]).join(' or ')],
          ['Data item', m[2] + '  (look it up in the Data Dictionary)'],
        ],
      };
    }
  }
  return { err: `“${raw.trim()}” is not in this quick list. Try a table (F4211), a column (SDDOCO), an object (P4210) or a system code (42).` };
}
