// Everything Corey types is Alpharetta time. These turn it into real instants.
const ZONE = 'America/New_York';

function offsetMinutes(ms) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
    timeZone: ZONE, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric',
  }).formatToParts(ms).map((x) => [x.type, x.value]));
  return (Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - Math.floor(ms / 60000) * 60000) / 60000;
}

/** '2027-03-14', '09:00' in Alpharetta -> milliseconds */
export function localToMs(date, time) {
  const wall = Date.parse(`${date}T${time}:00Z`);
  const guess = wall - offsetMinutes(wall) * 60000;
  return wall - offsetMinutes(guess) * 60000;
}

/** A pickup spot stops taking orders this many hours before it opens. No date = always open. */
export function cutoffMs(stop) {
  return stop.date ? localToMs(stop.date, stop.start) - stop.cutoff_hours * 3600000 : Infinity;
}
export const endMs = (stop) => (stop.date ? localToMs(stop.date, stop.end) : Infinity);

export function clock(t) {
  const [h, m] = t.split(':').map(Number);
  return `${h % 12 || 12}${m ? ':' + String(m).padStart(2, '0') : ''} ${h < 12 ? 'am' : 'pm'}`;
}
export function dayName(date, opts = { weekday: 'long', month: 'long', day: 'numeric' }) {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString('en-US', { timeZone: 'UTC', ...opts });
}
export function describeStop(s) {
  return s.date ? `${s.name}, ${s.place}. ${dayName(s.date)}, ${clock(s.start)} to ${clock(s.end)}` : `${s.name}, ${s.place}. We’ll agree a time with you`;
}
