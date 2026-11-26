import { describe, expect, it } from 'vitest'
import { normalizeScheduleWindow, scheduleBounds } from './scheduleWindow'

describe('appointment date windows', () => {
  const now = new Date(2026, 11, 30, 23, 30)

  it('leaves unfiltered searches unbounded and ignores malformed query parameters', () => {
    expect(normalizeScheduleWindow(['week'])).toBe('all')
    expect(scheduleBounds('unknown', now)).toEqual({})
    expect(scheduleBounds('all', now)).toEqual({})
  })

  it('starts upcoming at the current instant and includes lessons in progress', () => {
    expect(scheduleBounds('upcoming', now)).toEqual({ from: now.toISOString() })
  })

  it('uses local calendar boundaries including across years', () => {
    expect(scheduleBounds('today', now)).toEqual({
      from: new Date(2026, 11, 30).toISOString(),
      to: new Date(2026, 11, 31).toISOString()
    })
    expect(scheduleBounds('week', now).to).toBe(
      new Date(2027, 0, 6).toISOString()
    )
  })
})
