// Small date helpers for the server.

function pad(number) {
  return String(number).padStart(2, '0');
}

export function isSameDay(first, second) {
  return first.toDateString() === second.toDateString();
}

// Local date and time, in the format the date input expects. toISOString() would shift the hour to UTC.
export function toLocalDateString(date) {
  const year = date.getFullYear();
  const month = pad(date.getMonth() + 1);
  const day = pad(date.getDate());
  const hours = pad(date.getHours());
  const minutes = pad(date.getMinutes());
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}
