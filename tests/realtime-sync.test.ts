import { afterEach, describe, expect, it, vi } from 'vitest'
import { startRealtimeSync } from '@/lib/realtime-sync'

type Status = (status: string) => void

function fakeSupabase() {
  let callback: Status | undefined
  const channel = {
    on: vi.fn(() => channel),
    subscribe: vi.fn((next: Status) => { callback = next; return channel }),
  }
  return {
    channel: vi.fn(() => channel),
    removeChannel: vi.fn(),
    channelInstance: channel,
    emitStatus: (status: string) => callback?.(status),
  }
}

describe('Realtime sync transport', () => {
  afterEach(() => vi.useRealTimers())

  it('reports connected and refreshes after subscription', () => {
    const client = fakeSupabase()
    const refresh = vi.fn()
    const onStatus = vi.fn()
    startRealtimeSync({ supabase: client, onRefresh: refresh, onStatus, isVisible: () => true })

    client.emitStatus('SUBSCRIBED')
    expect(onStatus).toHaveBeenCalledWith('connected')
    expect(refresh).toHaveBeenCalledTimes(1)
    expect(client.channelInstance.on).toHaveBeenCalledTimes(3)
  })

  it('coalesces a burst of database events into one refresh', () => {
    vi.useFakeTimers()
    const client = fakeSupabase()
    const refresh = vi.fn()
    startRealtimeSync({ supabase: client, onRefresh: refresh, onStatus: vi.fn(), isVisible: () => true, debounceMs: 50 })
    const handlers = (client.channelInstance.on.mock.calls as unknown as unknown[][]).map(call => call[2] as () => void)

    handlers[0]()
    handlers[1]()
    handlers[2]()
    vi.advanceTimersByTime(49)
    expect(refresh).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(refresh).toHaveBeenCalledTimes(1)
  })

  it('reconnects after an error and refreshes when the new channel subscribes', () => {
    vi.useFakeTimers()
    const client = fakeSupabase()
    const refresh = vi.fn()
    const onStatus = vi.fn()
    const sync = startRealtimeSync({ supabase: client, onRefresh: refresh, onStatus, isVisible: () => true, reconnectBaseMs: 10 })

    client.emitStatus('CHANNEL_ERROR')
    expect(onStatus).toHaveBeenCalledWith('reconnecting')
    vi.advanceTimersByTime(10)
    expect(client.channel).toHaveBeenCalledTimes(2)
    client.emitStatus('SUBSCRIBED')
    expect(refresh).toHaveBeenCalledTimes(1)
    sync.stop()
    expect(client.removeChannel).toHaveBeenCalled()
  })

  it('falls back to polling after repeated unstable reconnects', () => {
    vi.useFakeTimers()
    const client = fakeSupabase()
    const onStatus = vi.fn()
    startRealtimeSync({ supabase: client, onRefresh: vi.fn(), onStatus, isVisible: () => true, reconnectBaseMs: 10, maxReconnectAttempts: 1, pollIntervalMs: 20 })

    client.emitStatus('SUBSCRIBED')
    client.emitStatus('CHANNEL_ERROR')
    vi.advanceTimersByTime(10)
    client.emitStatus('SUBSCRIBED')
    client.emitStatus('TIMED_OUT')
    vi.advanceTimersByTime(10)
    client.emitStatus('CLOSED')
    expect(onStatus).toHaveBeenCalledWith('polling')
  })

  it('falls back to polling after reconnect attempts are exhausted', () => {
    vi.useFakeTimers()
    const client = fakeSupabase()
    const refresh = vi.fn()
    const onStatus = vi.fn()
    startRealtimeSync({ supabase: client, onRefresh: refresh, onStatus, isVisible: () => true, reconnectBaseMs: 10, maxReconnectAttempts: 1, pollIntervalMs: 20 })

    client.emitStatus('TIMED_OUT')
    vi.advanceTimersByTime(10)
    client.emitStatus('CLOSED')
    vi.advanceTimersByTime(20)
    expect(onStatus).toHaveBeenCalledWith('polling')
    expect(refresh).toHaveBeenCalled()
  })
})
