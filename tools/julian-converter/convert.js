const pad = (n, w) => String(n).padStart(w, '0');
const isLeap = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
const DAY = 864e5;

// "126351" -> Date (UTC midnight), or throws Error(message)
export function julianToDate(text) {
  const s = text.trim();
  if (!/^\d{5,6}$/.test(s)) throw new Error('Enter 6 digits in the form CYYDDD (for example 126351).');
  const p = s.padStart(6, '0');
  const year = 1900 + Number(p[0]) * 100 + Number(p.slice(1, 3));
  const doy = Number(p.slice(3));
  const max = isLeap(year) ? 366 : 365;
  if (doy < 1 || doy > max) throw new Error(`Day ${pad(doy, 3)} is not valid for ${year} (1–${max}).`);
  return new Date(Date.UTC(year, 0, doy));
}

// Date (UTC midnight) -> "CYYDDD", or throws
export function dateToJulian(dt) {
  const y = dt.getUTCFullYear();
  const c = Math.floor((y - 1900) / 100);
  if (c < 0 || c > 9) throw new Error('Year must be between 1900 and 2899.');
  const doy = Math.round((dt - Date.UTC(y, 0, 1)) / DAY) + 1;
  return `${c}${pad(y % 100, 2)}${pad(doy, 3)}`;
}

// "2026-12-17" or "17/12/2026" -> Date (UTC midnight), or throws
export function parseCalendar(text) {
  const s = text.trim();
  let y, m, d, mt;
  if ((mt = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/))) { y = +mt[1]; m = +mt[2]; d = +mt[3]; }
  else if ((mt = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/))) { d = +mt[1]; m = +mt[2]; y = +mt[3]; }
  else throw new Error('Use YYYY-MM-DD or DD/MM/YYYY.');
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) throw new Error('That date does not exist.');
  return dt;
}

export const iso = (dt) => `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1, 2)}-${pad(dt.getUTCDate(), 2)}`;
export const long = (dt) => dt.toLocaleDateString('en-CA', { timeZone: 'UTC', weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
export { pad };
