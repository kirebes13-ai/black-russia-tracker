'use client'
import { useCallback, useEffect, useRef, useState } from 'react'
import { AlertCircle, Check, LoaderCircle, RefreshCw } from 'lucide-react'
import { loadCachedTrackerData, loadErrorMessage, loadTrackerData } from '@/lib/repository'
import { isSupabaseProxyEnabled, supabase } from '@/lib/supabase'
import { startSyncPolling } from '@/lib/sync-polling'
import type { TrackerData } from '@/lib/types'
import { Sidebar, MobileNav } from './sidebar'
import { HomeView } from './home-view'
import { WorkView } from './work-view'
import { ResaleView } from './resale-view'
import { Button } from './ui'
export type Tab = 'home' | 'work' | 'resale'
type SyncStatus = 'syncing' | 'synced' | 'error'

export function AppShell() {
  const [tab, setTab] = useState<Tab>('home')
  const [data, setData] = useState<TrackerData>({ shifts: [], resales: [], goal: null })
  const [hasUsableData, setHasUsableData] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('syncing')
  const [lastSynced, setLastSynced] = useState<Date | null>(null)
  const inFlight = useRef<Promise<void> | null>(null)
  const queued = useRef(false)

  const refresh = useCallback(async () => {
    if (inFlight.current) {
      queued.current = true
      await inFlight.current
      if (queued.current) { queued.current = false; await refresh() }
      return
    }
    const request = (async () => {
      setSyncStatus('syncing')
      try {
        setError('')
        setData(await loadTrackerData())
        setHasUsableData(true)
        setLastSynced(new Date())
        setSyncStatus('synced')
      } catch (cause) {
        setError(loadErrorMessage(cause))
        setSyncStatus('error')
      } finally {
        setLoading(false)
      }
    })()
    inFlight.current = request
    try { await request } finally { inFlight.current = null }
    if (queued.current) { queued.current = false; await refresh() }
  }, [])

  useEffect(() => {
    const cached = loadCachedTrackerData()
    if (cached) { setData(cached); setHasUsableData(true); setLoading(false) }
    void refresh()
    const refreshOnReturn = () => void refresh()
    const refreshWhenVisible = () => { if (document.visibilityState === 'visible') void refresh() }
    window.addEventListener('focus', refreshOnReturn)
    window.addEventListener('pageshow', refreshOnReturn)
    document.addEventListener('visibilitychange', refreshWhenVisible)
    const stopPolling = startSyncPolling(refreshOnReturn, () => document.visibilityState === 'visible', 1000)
    const channel = isSupabaseProxyEnabled ? null : supabase.channel('tracker-sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'shifts' }, refreshOnReturn)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'resales' }, refreshOnReturn)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'goals' }, refreshOnReturn)
      .subscribe()
    return () => {
      window.removeEventListener('focus', refreshOnReturn)
      window.removeEventListener('pageshow', refreshOnReturn)
      document.removeEventListener('visibilitychange', refreshWhenVisible)
      stopPolling()
      if (channel) void supabase.removeChannel(channel)
    }
  }, [refresh])

  const syncLabel = syncStatus === 'syncing' ? 'Синхронизация' : syncStatus === 'error' ? 'Нет связи' : 'Синхронизировано'
  return <div className="min-h-screen lg:flex"><Sidebar tab={tab} onChange={setTab}/><main className="min-w-0 flex-1 pb-28 lg:pb-0"><div className="mx-auto max-w-[1180px] px-4 py-6 sm:px-7 sm:py-9 lg:px-10 lg:py-12"><div className="mb-7 flex items-center justify-between gap-4"><div className="text-xs font-semibold text-[#69748e]">{lastSynced ? `Обновлено ${lastSynced.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}` : 'Данные из Supabase'}</div><div className="flex items-center gap-2 rounded-full border border-white/8 bg-white/[.035] py-1.5 pl-3 pr-1.5 text-xs font-bold text-[#aeb8d0]"><span className={`h-2 w-2 rounded-full ${syncStatus === 'synced' ? 'animate-pulse bg-[#34d399]' : syncStatus === 'error' ? 'bg-[#f43f5e]' : 'animate-pulse bg-[#6d63ff]'}`} />{syncLabel}<button type="button" onClick={() => void refresh()} className="rounded-full p-1.5 text-[#8d98b2] transition hover:bg-white/10 hover:text-white" aria-label="Обновить данные"><RefreshCw size={14} className={syncStatus === 'syncing' ? 'animate-spin' : ''}/></button></div></div>{loading?<div className="flex min-h-[60vh] items-center justify-center"><LoaderCircle className="animate-spin text-[#D8A85F]" size={30}/></div>:error&&!hasUsableData?<div className="mx-auto mt-16 max-w-md rounded-[22px] border border-white/8 bg-[#15191B] p-7 text-center"><AlertCircle className="mx-auto mb-4 text-[#FF6D67]" size={28}/><h2 className="font-extrabold text-[#F2EBDD]">Нет соединения с данными</h2><p className="mt-2 text-sm leading-6 text-[#AFA58F]">{error}</p><Button onClick={() => void refresh()} className="mt-5 bg-[#D8A85F] text-[#17120B]">Повторить</Button></div>:tab==='home'?<HomeView data={data} onWork={() => setTab('work')} onResale={() => setTab('resale')} onRefresh={refresh}/>:tab==='work'?<WorkView shifts={data.shifts} onRefresh={refresh}/>:<ResaleView resales={data.resales} onRefresh={refresh}/>}</div></main><MobileNav tab={tab} onChange={setTab}/></div>
}
