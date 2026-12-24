import { describe, expect, it } from 'vitest'
import { INITIAL_SEED_GOAL, INITIAL_SEED_SHIFTS, shouldSeedInitialData, seedRowsForUser, shouldSeedForLogin } from './account-seed'

describe('account initial seed', () => {
  it('seeds only an account with no tracker data', () => {
    expect(shouldSeedInitialData({ shifts: [], goals: [], resales: [] })).toBe(true)
    expect(shouldSeedInitialData({ shifts: [{}], goals: [], resales: [] })).toBe(false)
    expect(shouldSeedInitialData({ shifts: [], goals: [{}], resales: [] })).toBe(false)
    expect(shouldSeedInitialData({ shifts: [], goals: [], resales: [{}] })).toBe(false)
  })

  it('defines the requested four shifts and supra a90 goal', () => {
    expect(INITIAL_SEED_SHIFTS).toHaveLength(4)
    expect(INITIAL_SEED_GOAL).toMatchObject({ name: 'supra a90', initial_balance: 1687906, target_amount: 6900000 })
    expect(INITIAL_SEED_SHIFTS.reduce((sum, shift) => sum + (shift.profit ?? 0), 0)).toBe(248108)
  })

  it('seeds only the original kirusha account', () => {
    expect(shouldSeedForLogin('kirusha')).toBe(true)
    expect(shouldSeedForLogin('KIRUSHA')).toBe(true)
    expect(shouldSeedForLogin('test2')).toBe(false)
    expect(shouldSeedForLogin('another-login')).toBe(false)
  })

  it('assigns ownership while letting the database generate row ids', () => {
    const rows = seedRowsForUser('user-1')
    expect(rows.shifts.every(row => row.user_id === 'user-1' && !('id' in row))).toBe(true)
    expect(rows.goal).toEqual({ ...INITIAL_SEED_GOAL, user_id: 'user-1' })
    expect(rows.goal).not.toHaveProperty('id')
  })
})
