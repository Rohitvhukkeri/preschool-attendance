// Date helpers. Dates are 'YYYY-MM-DD' and months 'YYYY-MM', in the browser's
// local time (toISOString would use UTC and can be a day off in India).

export function today() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function thisMonth() {
  return today().slice(0, 7); // '2026-12-20' -> '2026-12'
}

// '2026-12-20' -> 'Sunday, 20 December 2026'
export function formatLongDate(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  });
}

// '2026-12' -> 'December 2026'
export function formatMonth(month) {
  const [y, m] = month.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
}
// True for a real 'YYYY-MM-DD' date that is not in the future.
export function isPastOrToday(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value ?? '')) return false;
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.getMonth() === m - 1 && date.getDate() === d && value <= today();
}

// True for a real 'YYYY-MM' month that is not in the future.
export function isPastOrThisMonth(value) {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(value ?? '') && value <= thisMonth();
}
