import { describe, expect, it } from 'vitest'
import { averageHourlyProfit, isThisWeek } from '@/lib/periods'
describe('shift analytics', () => {
  it('calculates hourly profit only from completed shifts', () => { expect(averageHourlyProfit([{ id:'1', started_at:'2026-01-01T10:00:00Z', ended_at:'2026-01-01T12:00:00Z', start_balance:0, end_balance:4000, profit:4000, job_type:null, created_at:'' }, { id:'2', started_at:'2026-01-01T10:00:00Z', ended_at:null, start_balance:0, end_balance:null, profit:null, job_type:null, created_at:'' }])).toBe(2000) })
})

it('excludes timestamps after the current week', () => {
  const now = new Date('2026-01-07T12:00:00')
  expect(isThisWeek('2026-01-12T00:00:00', now)).toBe(false)
})
