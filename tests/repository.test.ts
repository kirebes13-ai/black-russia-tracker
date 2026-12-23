import { describe, expect, it, vi } from 'vitest'
const query = {
  select: () => query,
  order: () => query,
  limit: () => query,
  maybeSingle: () => query,
  single: () => query,
  eq: () => query,
  is: () => query,
  not: () => query,
  update: () => query,
  insert: () => query,
  upsert: () => query,
  delete: () => query,
  then: (resolve: (value: unknown) => void) => resolve({ data: { start_balance: 1000 }, error: null }),
}
vi.mock('@/lib/supabase', () => ({ supabase: { from: () => query } }))
import { loadErrorMessage, readTrackerCache, replayMutation, withRequestTimeout } from '@/lib/repository'
import type { MutationOperation } from '@/lib/mutation-queue'
import type { TrackerData } from '@/lib/types'

const snapshot: TrackerData = { shifts: [], resales: [], goal: null }

describe('repository network and cache safety', () => {
  it('replays a queued start shift using its stored payload', async () => {
    const operation = { id: 'queue-1', kind: 'startShift', payload: { id: 'shift-1', startBalance: 1000, jobType: null }, createdAt: '2026-12-23T00:00:00Z', attempts: 0 } as MutationOperation
    await expect(replayMutation(operation)).resolves.toBeUndefined()
  })

  it('rejects an unknown queued operation kind', async () => {
    const operation = { id: 'queue-1', kind: 'unknown', payload: {}, createdAt: '2026-12-23T00:00:00Z', attempts: 0 } as unknown as MutationOperation
    await expect(replayMutation(operation)).rejects.toThrow('UNKNOWN_MUTATION_KIND')
  })

  it('settles an unresponsive request within the hard deadline', async () => {
    await expect(withRequestTimeout(() => new Promise(() => {}), 5)).rejects.toThrow('Нет ответа от сервера (проверь сеть или VPN)')
  })

  it('returns a fast request result without waiting for the deadline', async () => {
    await expect(withRequestTimeout(async () => 42, 500)).resolves.toBe(42)
  })

  it('shows the specific network timeout instead of generic load guidance', () => {
    expect(loadErrorMessage(new Error('Нет ответа от сервера (проверь сеть или VPN)'))).toBe('Нет ответа от сервера (проверь сеть или VPN)')
  })

  it('parses a valid cached tracker snapshot', () => {
    expect(readTrackerCache(JSON.stringify(snapshot))).toEqual(snapshot)
  })

  it('accepts valid cached records with populated numeric fields', () => {
    const populated = {
      shifts: [{ id: 'shift-1', started_at: '2026-12-20T10:00:00Z', ended_at: '2026-12-20T12:00:00Z', start_balance: 1000, end_balance: 1250, profit: 250, job_type: 'ТК', created_at: '2026-12-20T10:00:00Z' }],
      resales: [{ id: 'resale-1', item_name: 'Item', bought_at: '2026-12-20T10:00:00Z', sold_at: '2026-12-20T11:00:00Z', buy_price: 500, sell_price: 700, profit: 200, created_at: '2026-12-20T10:00:00Z' }],
      goal: { id: 'goal-1', name: 'Car', category: 'Машина', initial_balance: 100, target_amount: 1000, deadline: null, created_at: '2026-12-20T10:00:00Z', updated_at: '2026-12-20T10:00:00Z' },
    }
    expect(readTrackerCache(JSON.stringify(populated))).toEqual(populated)
  })

  it('ignores invalid cached data', () => {
    expect(readTrackerCache('{broken')).toBeNull()
    expect(readTrackerCache(JSON.stringify({ shifts: 'bad', resales: [], goal: null }))).toBeNull()
    expect(readTrackerCache(JSON.stringify({ shifts: [null], resales: [], goal: null }))).toBeNull()
    expect(readTrackerCache(JSON.stringify({ shifts: [], resales: [], goal: { id: 'goal' } }))).toBeNull()
  })
})
