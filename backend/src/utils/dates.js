// Date helpers, using Day.js. Dates are 'YYYY-MM-DD' strings.
const dayjs = require('dayjs');
const utc = require('dayjs/plugin/utc');
const timezone = require('dayjs/plugin/timezone');

dayjs.extend(utc);
dayjs.extend(timezone);

const DATE_FORMAT = 'YYYY-MM-DD';
const SCHOOL_TIMEZONE = 'Asia/Kolkata';

// Formats a moment as the date in India, wherever the server runs.
function toDateString(d = new Date()) {
  return dayjs(d).tz(SCHOOL_TIMEZONE).format(DATE_FORMAT);
}

// For a month 'YYYY-MM', returns [first day, first day of next month].
function monthRange(month) {
  const start = dayjs(`${month}-01`);
  return [start.format(DATE_FORMAT), start.add(1, 'month').format(DATE_FORMAT)];
}

module.exports = { toDateString, monthRange };
