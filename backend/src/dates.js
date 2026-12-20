// Date helpers. Dates are 'YYYY-MM-DD' strings in the server's local time zone,
// so "today" means the teacher's today, not UTC's.

function pad(n) {
  return String(n).padStart(2, '0');  // Turns 5 into '05'. padStart(2, '0') adds zeros on the left until the text is 2 characters long.
}

// Formats a Date as 'YYYY-MM-DD' using local time (toISOString would use UTC).
function toDateString(d = new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; // JavaScript months run from 0 to 11 (January = 0), so we add 1.
}

// True only for a real calendar date in 'YYYY-MM-DD' form (rejects 2026-02-31).
function isRealDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d;
}

// For a month 'YYYY-MM', returns [first day, first day of next month].
// Queries use date >= start AND date < end, which can use the index.
function monthRange(month) {
  const [y, m] = month.split('-').map(Number);
  const next = m === 12 ? `${y + 1}-01` : `${y}-${pad(m + 1)}`; //The ternary operator: condition ? ifTrue : ifFalse. December rolls over to January of the next year.
  return [`${month}-01`, `${next}-01`];
}

module.exports = { toDateString, isRealDate, monthRange };