const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const DAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const DAY_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTH_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const pad = (n) => String(n).padStart(2, '0');

function field(raw, min, max, names, label) {
  const set = new Set();
  const num = (t) => {
    const u = t.toUpperCase();
    if (names && names.includes(u)) return names.indexOf(u) + (label === 'month' ? 1 : 0);
    if (!/^\d+$/.test(t)) throw new Error(`“${t}” is not valid in the ${label} field.`);
    return Number(t);
  };
  for (const part of raw.split(',')) {
    if (!part) throw new Error(`The ${label} field has an empty item.`);
    const [range, stepText] = part.split('/');
    if (part.split('/').length > 2) throw new Error(`Too many “/” in the ${label} field.`);
    const step = stepText === undefined ? 1 : Number(stepText);
    if (!Number.isInteger(step) || step < 1) throw new Error(`The step in the ${label} field must be a whole number of 1 or more.`);
    let lo, hi;
    if (range === '*' || range === '?') { lo = min; hi = max; }
    else if (range.includes('-')) { const [x, y] = range.split('-'); lo = num(x); hi = num(y); }
    else { lo = num(range); hi = stepText === undefined ? lo : max; }
    if (label === 'day of week') { if (lo === 7) lo = 0; if (hi === 7 && lo !== 0) hi = 6; if (hi === 7) hi = 0; }
    if (lo < min || hi > max || lo > hi) throw new Error(`The ${label} field must be between ${min} and ${max}.`);
    for (let v = lo; v <= hi; v += step) set.add(v);
  }
  return set;
}

// "0 2 * * 1-5" -> parsed schedule, or throws Error(message)
export function parse(expr) {
  const p = String(expr).trim().split(/\s+/);
  if (p.length !== 5) throw new Error('A cron schedule has 5 parts: minute, hour, day of month, month, day of week.');
  const dowSet = field(p[4], 0, 7, DAYS, 'day of week');
  return {
    raw: p,
    minute: field(p[0], 0, 59, null, 'minute'),
    hour: field(p[1], 0, 23, null, 'hour'),
    dom: field(p[2], 1, 31, null, 'day of month'),
    month: field(p[3], 1, 12, MONTHS, 'month'),
    dow: dowSet,
    domStar: /^[*?]/.test(p[2]) && !p[2].includes(','), dowStar: /^[*?]/.test(p[4]) && !p[4].includes(','),
  };
}

function dayMatches(c, d) {
  const dm = c.dom.has(d.getDate()), wm = c.dow.has(d.getDay());
  if (c.domStar && c.dowStar) return true;
  if (c.domStar) return wm;
  if (c.dowStar) return dm;
  return dm || wm; // standard cron: either one may match when both are restricted
}

export function nextRuns(c, from = new Date(), count = 5) {
  const out = [];
  const d = new Date(from.getTime()); d.setSeconds(0, 0); d.setMinutes(d.getMinutes() + 1);
  for (let guard = 0; out.length < count && guard < 400000; guard++) {
    if (!c.month.has(d.getMonth() + 1)) { d.setMonth(d.getMonth() + 1, 1); d.setHours(0, 0, 0, 0); continue; }
    if (!dayMatches(c, d)) { d.setDate(d.getDate() + 1); d.setHours(0, 0, 0, 0); continue; }
    if (!c.hour.has(d.getHours())) { d.setHours(d.getHours() + 1, 0, 0, 0); continue; }
    if (!c.minute.has(d.getMinutes())) { d.setMinutes(d.getMinutes() + 1, 0, 0); continue; }
    out.push(new Date(d.getTime()));
    d.setMinutes(d.getMinutes() + 1);
  }
  return out;
}

const list = (a) => (a.length <= 2 ? a.join(' and ') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]);
const sorted = (s) => [...s].sort((x, y) => x - y);
const isAll = (s, min, max) => s.size === max - min + 1;

export function describe(c) {
  const [rm, rh] = c.raw;
  const mins = sorted(c.minute), hrs = sorted(c.hour);
  let when;
  const stepM = rm.match(/^\*\/(\d+)$/), stepH = rh.match(/^\*\/(\d+)$/);
  if (isAll(c.minute, 0, 59) && isAll(c.hour, 0, 23)) when = 'Every minute';
  else if (stepM && isAll(c.hour, 0, 23)) when = `Every ${stepM[1]} minutes`;
  else if (mins.length === 1 && isAll(c.hour, 0, 23)) when = mins[0] === 0 ? 'Every hour, on the hour' : `Every hour, at ${mins[0]} minutes past`;
  else if (mins.length === 1 && stepH) when = mins[0] === 0 ? `Every ${stepH[1]} hours, on the hour` : `Every ${stepH[1]} hours, at ${mins[0]} minutes past`;
  else if (mins.length * hrs.length <= 6) when = 'At ' + list(hrs.flatMap((h) => mins.map((m) => `${pad(h)}:${pad(m)}`)));
  else when = `At minute ${list(mins)} past hour ${list(hrs)}`;

  let day = 'every day';
  const dows = sorted(c.dow);
  const dowText = () => {
    if (dows.join() === '1,2,3,4,5') return 'Monday to Friday';
    if (dows.join() === '0,6') return 'Saturday and Sunday';
    return list(dows.map((n) => DAY_LONG[n]));
  };
  if (c.domStar && c.dowStar) day = 'every day';
  else if (c.domStar) day = 'on ' + dowText();
  else if (c.dowStar) day = c.dom.size === 31 ? 'every day' : 'on day ' + list(sorted(c.dom)) + ' of the month';
  else day = `on day ${list(sorted(c.dom))} of the month, and on ${dowText()}`;
  const mon = isAll(c.month, 1, 12) ? '' : ', in ' + list(sorted(c.month).map((n) => MONTH_LONG[n - 1]));
  return day === 'every day' && !mon ? `${when}.` : `${when}, ${day}${mon}.`;
}

// opts: { mode, n, minute, hour, days:[0..6], dom }
export function buildExpr(o) {
  const t = (v, lo, hi) => Math.min(hi, Math.max(lo, Number.isFinite(+v) ? Math.trunc(+v) : lo));
  const m = t(o.minute, 0, 59), h = t(o.hour, 0, 23), n = t(o.n, 1, 59);
  if (o.mode === 'minutes') return `*/${n} * * * *`;
  if (o.mode === 'hourly') return `${m} ${n === 1 ? '*' : '*/' + t(o.n, 1, 23)} * * *`;
  if (o.mode === 'daily') return `${m} ${h} * * *`;
  if (o.mode === 'weekly') return `${m} ${h} * * ${o.days.length ? [...o.days].sort().join(',') : '*'}`;
  if (o.mode === 'monthly') return `${m} ${h} ${t(o.dom, 1, 31)} * *`;
  return '* * * * *';
}
