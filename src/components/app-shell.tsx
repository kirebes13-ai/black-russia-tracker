'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { AlertCircle, LoaderCircle, RefreshCw } from 'lucide-react'
import { loadCachedTrackerData, loadErrorMessage, loadTrackerData, replayMutation } from '@/lib/repository'
import { retryMutationQueue } from '@/lib/mutation-queue'
import { startRealtimeSync, type RealtimeSyncStatus } from '@/lib/realtime-sync'
import { supabase } from '@/lib/supabase'
import type { TrackerData } from '@/lib/types'
import { Sidebar, MobileNav } from './sidebar'
import { HomeView } from './home-view'
import { WorkView } from './work-view'
import { ResaleView } from './resale-view'
import { Button } from './ui'

export type Tab = 'home' | 'work' | 'resale'

type LoadStatus = 'loading' | 'loaded' | 'error'
type SyncStatus = RealtimeSyncStatus | 'starting'
type QueueRetryResult = { applied: number; discarded?: number }
type QueueRetry = () => Promise<QueueRetryResult>

export function syncStatusLabel(status: SyncStatus) {
  return status === 'connected' ? 'Синхронизация включена'
    : status === 'reconnecting' ? 'Переподключение'
      : status === 'polling' ? 'Резервное обновление'
        : status === 'error' ? 'Ошибка связи'
          : 'Подключение'
}

export function createQueueRetryRunner(retry: QueueRetry, refresh: () => Promise<void>) {
  let inFlight: Promise<QueueRetryResult> | null = null
  return async (): Promise<QueueRetryResult> => {
    if (inFlight) return inFlight
    inFlight = (async () => {
      const result = await retry()
      if (result.applied > 0) await refresh()
      if (result.discarded && result.discarded > 0) {
        throw new Error('Не удалось применить сохранённое изменение. Проверьте данные и права доступа.')
      }
      return result
    })()
    try {
      return await inFlight
    } finally {
      inFlight = null
    }
  }
}

export function AppShell() {
  const [tab, setTab] = useState<Tab>('home')
  const [data, setData] = useState<TrackerData>({ shifts: [], resales: [], goal: null })
  const [hasUsableData, setHasUsableData] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [loadStatus, setLoadStatus] = useState<LoadStatus>('loading')
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('starting')
  const retryInFlight = useRef<Promise<void> | null>(null)
  const inFlight = useRef<Promise<void> | null>(null)
  const queued = useRef(false)

  const refresh = useCallback(async () => {
    if (inFlight.current) {
      queued.current = true
      await inFlight.current
      if (queued.current) {
        queued.current = false
        await refresh()
      }
      return
    }

    const request = (async () => {
      setLoadStatus('loading')
      try {
        setError('')
        setData(await loadTrackerData())
        setHasUsableData(true)
        setLoadStatus('loaded')
      } catch (cause) {
        setError(loadErrorMessage(cause))
        setLoadStatus('error')
      } finally {
        setLoading(false)
      }
    })()

    inFlight.current = request
    try {
      await request
    } finally {
      inFlight.current = null
    }
    if (queued.current) {
      queued.current = false
      await refresh()
    }
  }, [])

  useEffect(() => {
    let active = true
    const cached = loadCachedTrackerData()
    if (cached) {
      setData(cached)
      setHasUsableData(true)
      setLoading(false)
      setLoadStatus('loaded')
    }

    const retryQueued = createQueueRetryRunner(
      async () => retryMutationQueue(replayMutation),
      refresh,
    )

    const retrySafely = () => {
      void retryQueued().catch(cause => {
        if (active) setError(loadErrorMessage(cause))
      })
    }

    retrySafely()
    void refresh()
    const transport = startRealtimeSync({
      supabase,
      onRefresh: () => { void refresh() },
      onStatus: status => {
        if (!active) return
        setSyncStatus(status)
        if (status === 'connected') retrySafely()
      },
      isVisible: () => typeof document === 'undefined' || document.visibilityState === 'visible',
    })

    return () => {
      active = false
      transport.stop()
    }
  }, [refresh])

  const loadLabel = loadStatus === 'loading' ? 'Загрузка' : loadStatus === 'error' ? 'Ошибка загрузки' : 'Данные загружены'
  const syncLabel = syncStatusLabel(syncStatus)

  return <div className="min-h-screen lg:flex">
    <Sidebar tab={tab} onChange={setTab}/>
    <main className="min-w-0 flex-1 pb-28 lg:pb-0">
      <div className="mx-auto max-w-[1180px] px-4 py-6 sm:px-7 sm:py-9 lg:px-10 lg:py-12">
        <div className="mb-7 flex items-center justify-between gap-4">
          <div className="text-xs font-semibold text-[#69748e]">Данные из Supabase</div>
          <div className="flex items-center gap-2 rounded-full border border-white/8 bg-white/[.035] py-1.5 pl-3 pr-1.5 text-xs font-bold text-[#aeb8d0]">
            <span className={`h-2 w-2 rounded-full ${loadStatus === 'loaded' ? 'bg-[#34d399]' : loadStatus === 'error' ? 'bg-[#f43f5e]' : 'animate-pulse bg-[#6d63ff]'}`} />
            <span>{loadLabel}</span>
            <span className="border-l border-white/10 pl-2">{syncLabel}</span>
            <button type="button" onClick={() => void refresh()} className="rounded-full p-1.5 text-[#8d98b2] transition hover:bg-white/10 hover:text-white" aria-label="Загрузить данные заново">
              <RefreshCw size={14} className={loadStatus === 'loading' ? 'animate-spin' : ''}/>
            </button>
          </div>
        </div>
        {loading ? <div className="flex min-h-[60vh] items-center justify-center"><LoaderCircle className="animate-spin text-[#D8A85F]" size={30}/></div> : error && !hasUsableData ? <div className="mx-auto mt-16 max-w-md rounded-[22px] border border-white/8 bg-[#15191B] p-7 text-center"><AlertCircle className="mx-auto mb-4 text-[#FF6D67]" size={28}/><h2 className="font-extrabold text-[#F2EBDD]">Нет соединения с данными</h2><p className="mt-2 text-sm leading-6 text-[#AFA58F]">{error}</p><Button onClick={() => void refresh()} className="mt-5 bg-[#D8A85F] text-[#17120B]">Повторить</Button></div> : tab === 'home' ? <HomeView data={data} onWork={() => setTab('work')} onResale={() => setTab('resale')} onRefresh={refresh}/> : tab === 'work' ? <WorkView shifts={data.shifts} onRefresh={refresh}/> : <ResaleView resales={data.resales} onRefresh={refresh}/>}
      </div>
    </main>
    <MobileNav tab={tab} onChange={setTab}/>
  </div>
}
