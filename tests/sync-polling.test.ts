import { afterEach, describe, expect, it, vi } from 'vitest'
import { startSyncPolling } from '@/lib/sync-polling'

describe('cross-device sync polling', () => {
  afterEach(() => vi.useRealTimers())

  it('checks for changes every second while the app is visible', () => {
    vi.useFakeTimers()
    const refresh = vi.fn()
    const stop = startSyncPolling(refresh, () => true)

    vi.advanceTimersByTime(999)
    expect(refresh).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(refresh).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(1000)
    expect(refresh).toHaveBeenCalledTimes(2)

    stop()
  })

  it('does not poll in the background and stops polling on cleanup', () => {
    vi.useFakeTimers()
    const refresh = vi.fn()
    let visible = false
    const stop = startSyncPolling(refresh, () => visible)

    vi.advanceTimersByTime(2000)
    expect(refresh).not.toHaveBeenCalled()

    visible = true
    vi.advanceTimersByTime(1000)
    expect(refresh).toHaveBeenCalledTimes(1)

    stop()
    vi.advanceTimersByTime(2000)
    expect(refresh).toHaveBeenCalledTimes(1)
  })
})
