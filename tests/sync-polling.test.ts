import { afterEach, describe, expect, it, vi } from 'vitest'
import { startSyncPolling } from '@/lib/sync-polling'

describe('sync polling fallback', () => {
  afterEach(() => vi.useRealTimers())

  it('refreshes every interval only while visible and stops on cleanup', () => {
    vi.useFakeTimers()
    const refresh = vi.fn()
    let visible = false
    const stop = startSyncPolling(refresh, () => visible, 1000)

    vi.advanceTimersByTime(1000)
    expect(refresh).not.toHaveBeenCalled()
    visible = true
    vi.advanceTimersByTime(1000)
    expect(refresh).toHaveBeenCalledTimes(1)
    stop()
    vi.advanceTimersByTime(1000)
    expect(refresh).toHaveBeenCalledTimes(1)
  })
})
