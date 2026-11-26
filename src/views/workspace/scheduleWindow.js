export const scheduleWindows = ['all', 'today', 'week', 'upcoming']

export function normalizeScheduleWindow(value) {
  return scheduleWindows.includes(value) ? value : 'all'
}

// The API accepts overlapping intervals. Use local midnight so a lesson
// crossing midnight also appears in the next day's schedule.
export function scheduleBounds(value, now = new Date()) {
  if (value === 'upcoming') return { from: now.toISOString() }
  if (value !== 'today' && value !== 'week') return {}

  const start = new Date(now)
  start.setHours(0, 0, 0, 0)
  const end = new Date(start)
  end.setDate(end.getDate() + (value === 'week' ? 7 : 1))
  return { from: start.toISOString(), to: end.toISOString() }
}
