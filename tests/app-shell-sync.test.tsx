import { describe, expect, it, vi } from 'vitest'

vi.mock('@/lib/supabase', () => ({ supabase: {} }))
vi.mock('@/lib/repository', () => ({
  loadCachedTrackerData: () => null,
  loadErrorMessage: () => '',
  loadTrackerData: vi.fn(),
  replayMutation: vi.fn(),
}))
vi.mock('@/lib/mutation-queue', () => ({ retryMutationQueue: vi.fn() }))
vi.mock('@/lib/realtime-sync', () => ({ startRealtimeSync: vi.fn() }))

import { createQueueRetryRunner, syncStatusLabel } from '@/components/app-shell'

describe('AppShell sync integration helpers', () => {
  it('maps each transport state to the user-facing status', () => {
    expect(syncStatusLabel('connected')).toBe('Синхронизация включена')
    expect(syncStatusLabel('reconnecting')).toBe('Переподключение')
    expect(syncStatusLabel('polling')).toBe('Резервное обновление')
    expect(syncStatusLabel('error')).toBe('Ошибка связи')
    expect(syncStatusLabel('starting')).toBe('Подключение')
  })

  it('runs only one queued replay at a time and refreshes after applied mutations', async () => {
    let release!: () => void
    const replay = vi.fn(() => new Promise<{ applied: number }>(resolve => {
      release = () => resolve({ applied: 1 })
    }))
    const refresh = vi.fn(() => Promise.resolve())
    const retry = createQueueRetryRunner(replay, refresh)

    const first = retry()
    const second = retry()
    expect(replay).toHaveBeenCalledTimes(1)
    release()
    await Promise.all([first, second])
    expect(refresh).toHaveBeenCalledTimes(1)
  })
})
