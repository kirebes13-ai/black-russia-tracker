import { startSyncPolling } from './sync-polling'

export type RealtimeSyncStatus = 'connected' | 'reconnecting' | 'polling' | 'error'

type RealtimeChannel = {
  on: (event: 'postgres_changes', filter: { event: '*'; schema: 'public'; table: string }, callback: () => void) => RealtimeChannel
  subscribe: (callback: (status: string, error?: unknown) => void) => RealtimeChannel
}

type RealtimeClient = {
  channel: (name: string) => any
  removeChannel: (channel: any) => unknown
}

type RealtimeSyncOptions = {
  supabase: RealtimeClient
  onRefresh: () => void
  onStatus: (status: RealtimeSyncStatus) => void
  isVisible: () => boolean
  debounceMs?: number
  reconnectBaseMs?: number
  maxReconnectAttempts?: number
  pollIntervalMs?: number
  stableConnectionMs?: number
}

export function startRealtimeSync({
  supabase,
  onRefresh,
  onStatus,
  isVisible,
  debounceMs = 100,
  reconnectBaseMs = 1_000,
  maxReconnectAttempts = 5,
  pollIntervalMs = 1_000,
  stableConnectionMs = 30_000,
}: RealtimeSyncOptions) {
  let channel: RealtimeChannel | null = null
  let stopped = false
  let reconnectTimer: ReturnType<typeof setTimeout> | undefined
  let refreshTimer: ReturnType<typeof setTimeout> | undefined
  let stableConnectionTimer: ReturnType<typeof setTimeout> | undefined
  let reconnectAttempts = 0
  let stopPolling: (() => void) | undefined

  const clearRefreshTimer = () => {
    if (refreshTimer) clearTimeout(refreshTimer)
    refreshTimer = undefined
  }

  const queueRefresh = () => {
    if (stopped || refreshTimer) return
    refreshTimer = setTimeout(() => {
      refreshTimer = undefined
      onRefresh()
    }, debounceMs)
  }

  const beginPolling = () => {
    if (stopPolling) return
    onStatus('polling')
    stopPolling = startSyncPolling(onRefresh, isVisible, pollIntervalMs)
  }

  const stopCurrentPolling = () => {
    stopPolling?.()
    stopPolling = undefined
  }

  const scheduleReconnect = () => {
    if (stopped || reconnectTimer) return
    reconnectAttempts += 1
    if (reconnectAttempts > maxReconnectAttempts) {
      beginPolling()
      return
    }
    onStatus('reconnecting')
    const delay = Math.min(reconnectBaseMs * 2 ** (reconnectAttempts - 1), 30_000)
    reconnectTimer = setTimeout(() => {
      reconnectTimer = undefined
      subscribe()
    }, delay)
  }

  const handleStatus = (status: string) => {
    if (stopped) return
    if (status === 'SUBSCRIBED') {
      if (stableConnectionTimer) clearTimeout(stableConnectionTimer)
      stableConnectionTimer = setTimeout(() => {
        stableConnectionTimer = undefined
        reconnectAttempts = 0
      }, stableConnectionMs)
      stopCurrentPolling()
      onStatus('connected')
      clearRefreshTimer()
      onRefresh()
      return
    }
    if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') scheduleReconnect()
  }

  function subscribe() {
    if (stopped) return
    if (channel) supabase.removeChannel(channel)
    channel = supabase.channel('tracker-sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'shifts' }, queueRefresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'resales' }, queueRefresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'goals' }, queueRefresh)
      .subscribe(handleStatus)
  }

  subscribe()

  return {
    stop() {
      stopped = true
      clearRefreshTimer()
      if (reconnectTimer) clearTimeout(reconnectTimer)
      if (stableConnectionTimer) clearTimeout(stableConnectionTimer)
      reconnectTimer = undefined
      stableConnectionTimer = undefined
      stopCurrentPolling()
      if (channel) supabase.removeChannel(channel)
      channel = null
    },
  }
}
