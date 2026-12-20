import { describe, expect, it } from 'vitest'
import { averageHourlyProfit, clampGoalProgress, isThisWeek, sevenDayProfits } from '@/lib/periods'
import type { Resale, Shift } from '@/lib/types'
describe('shift analytics', () => {
  it('calculates hourly profit only from completed shifts', () => { expect(averageHourlyProfit([{ id:'1', started_at:'2026-01-01T10:00:00Z', ended_at:'2026-01-01T12:00:00Z', start_balance:0, end_balance:4000, profit:4000, job_type:null, created_at:'' }, { id:'2', started_at:'2026-01-01T10:00:00Z', ended_at:null, start_balance:0, end_balance:null, profit:null, job_type:null, created_at:'' }])).toBe(2000) })
})

it('excludes timestamps after the current week', () => {
  const now = new Date('2026-01-07T12:00:00')
  expect(isThisWeek('2026-01-12T00:00:00', now)).toBe(false)
})

it('returns seven local days with completed profits grouped by date', () => {
  const shifts = [{ id: 's1', started_at: '2026-01-05T10:00:00', ended_at: '2026-01-05T12:00:00', start_balance: 0, end_balance: 4000, profit: 4000, job_type: null, created_at: '' }] as Shift[]
  const resales = [{ id: 'r1', item_name: 'Car', bought_at: '2026-01-06T10:00:00', sold_at: '2026-01-06T12:00:00', buy_price: 5000, sell_price: 3000, profit: -2000, created_at: '' }] as Resale[]
  const points = sevenDayProfits(shifts, resales, new Date('2026-01-07T12:00:00'))
  expect(points).toHaveLength(7)
  expect(points.map(point => point.value)).toEqual([0, 0, 0, 0, 4000, -2000, 0])
})

it('clamps goal progress to the 0 to 100 percent range', () => {
  expect(clampGoalProgress(20, 100)).toBe(20)
  expect(clampGoalProgress(150, 100)).toBe(100)
  expect(clampGoalProgress(-10, 100)).toBe(0)
  expect(clampGoalProgress(10, 0)).toBe(0)
})
