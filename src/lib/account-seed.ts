export const INITIAL_SEED_SHIFTS = [
  { started_at: '2026-12-24T15:32:33.559+00:00', ended_at: null, start_balance: 1935114, end_balance: null, profit: null, job_type: 'Другое', created_at: '2026-12-24T15:32:32.910744+00:00' },
  { started_at: '2026-12-24T14:45:58.541+00:00', ended_at: '2026-12-24T14:57:39.115+00:00', start_balance: 1814082, end_balance: 1935114, profit: 121032, job_type: 'ТК', created_at: '2026-12-24T14:45:58.786049+00:00' },
  { started_at: '2026-12-23T18:38:31.249+00:00', ended_at: '2026-12-23T18:52:32.052+00:00', start_balance: 1748390, end_balance: 1814082, profit: 65692, job_type: 'ТК', created_at: '2026-12-23T18:38:31.290695+00:00' },
  { started_at: '2026-12-23T18:22:06.989+00:00', ended_at: '2026-12-23T18:37:32.01+00:00', start_balance: 1687006, end_balance: 1748390, profit: 61384, job_type: 'ТК', created_at: '2026-12-23T18:22:07.17217+00:00' },
]

export const INITIAL_SEED_GOAL = { name: 'supra a90', category: 'Машина', initial_balance: 1687906, target_amount: 6900000, deadline: '2026-12-31' }

type SeedCounts = { shifts: unknown[]; goals: unknown[]; resales: unknown[] }
export function shouldSeedInitialData(counts: SeedCounts) {
  return counts.shifts.length === 0 && counts.goals.length === 0 && counts.resales.length === 0
}

export function shouldSeedForLogin(login: string) {
  return login.trim().toLowerCase() === 'kirusha'
}

export function seedRowsForUser(userId: string) {
  return {
    shifts: INITIAL_SEED_SHIFTS.map(shift => ({ ...shift, user_id: userId })),
    goal: { ...INITIAL_SEED_GOAL, user_id: userId },
  }
}

import type { SupabaseClient } from '@supabase/supabase-js'

const seedInFlight = new Map<string, Promise<boolean>>()

export async function seedInitialData(supabase: SupabaseClient, userId: string, login: string) {
  if (!shouldSeedForLogin(login)) return false
  const existing = seedInFlight.get(userId)
  if (existing) return existing
  const current = (async () => {
  const [{ data: shifts, error: shiftsError }, { data: goals, error: goalsError }, { data: resales, error: resalesError }] = await Promise.all([
    supabase.from('shifts').select('id'),
    supabase.from('goals').select('id'),
    supabase.from('resales').select('id'),
  ])
  if (shiftsError) throw shiftsError
  if (goalsError) throw goalsError
  if (resalesError) throw resalesError
  if (!shouldSeedInitialData({ shifts: shifts ?? [], goals: goals ?? [], resales: resales ?? [] })) return false
  const rows = seedRowsForUser(userId)
  const { error: insertShiftsError } = await supabase.from('shifts').insert(rows.shifts)
  if (insertShiftsError) throw insertShiftsError
  const { error: insertGoalError } = await supabase.from('goals').insert(rows.goal)
  if (insertGoalError) throw insertGoalError
  return true
  })()
  seedInFlight.set(userId, current)
  try { return await current } finally { seedInFlight.delete(userId) }
}
