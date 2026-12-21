import { describe, expect, it } from 'vitest'
import { goalDailyPace, goalProgressAmount } from '@/lib/periods'

describe('goal daily pace', () => {
  it('adds initial balance to net profit and does not allow progress below zero', () => {
    expect(goalProgressAmount(500_000, -100_000)).toBe(400_000)
    expect(goalProgressAmount(0, -100)).toBe(0)
  })

  it('calculates remaining amount and pace to a future deadline', () => {
    expect(goalDailyPace(200_000, 1_000_000, '2026-12-25', new Date(2026, 11, 21))).toEqual({ remaining: 800_000, daysLeft: 4, perDay: 200_000 })
  })

  it('handles missing deadline and due-today deadline without invalid pace', () => {
    expect(goalDailyPace(200_000, 1_000_000, null, new Date(2026, 11, 21))).toEqual({ remaining: 800_000, daysLeft: null, perDay: null })
    expect(goalDailyPace(200_000, 1_000_000, '2026-12-21', new Date(2026, 11, 21))).toEqual({ remaining: 800_000, daysLeft: 1, perDay: 800_000 })
  })

  it('returns zero pace when the target is already reached', () => {
    expect(goalDailyPace(1_200_000, 1_000_000, '2026-12-25', new Date(2026, 11, 21))).toEqual({ remaining: 0, daysLeft: 4, perDay: 0 })
  })

  it('marks a past deadline as overdue without inventing a daily pace', () => {
    expect(goalDailyPace(200_000, 1_000_000, '2026-12-20', new Date(2026, 11, 21))).toEqual({ remaining: 800_000, daysLeft: -1, perDay: null })
  })
})
