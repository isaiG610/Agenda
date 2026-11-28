// Formats dates, times and durations the same way everywhere.

function pad(number) {
  return String(number).padStart(2, '0');
}

export function formatDuration(totalMinutes) {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${pad(hours)}:${pad(minutes)} hrs`;
}

export function formatClock(value) {
  return new Date(value).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

export function formatDay(value) {
  return new Date(value).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

export function formatDate(value) {
  return `${formatDay(value)} · ${formatClock(value)}`;
}
