'use client'
import { useCallback, useEffect, useRef, useState } from 'react'
import { AlertCircle, Check, LoaderCircle, RefreshCw } from 'lucide-react'
import { loadTrackerData } from '@/lib/repository'
import { supabase } from '@/lib/supabase'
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
        setLastSynced(new Date())
        setSyncStatus('synced')
      } catch {
        setError('Не удалось загрузить данные. Проверь SQL-схему и ключи Supabase.')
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
    void refresh()
    const refreshOnReturn = () => void refresh()
    const refreshWhenVisible = () => { if (document.visibilityState === 'visible') void refresh() }
    window.addEventListener('focus', refreshOnReturn)
    window.addEventListener('pageshow', refreshOnReturn)
    document.addEventListener('visibilitychange', refreshWhenVisible)
    const interval = window.setInterval(() => { if (document.visibilityState === 'visible') void refresh() }, 15000)
    const channel = supabase.channel('tracker-sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'shifts' }, refreshOnReturn)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'resales' }, refreshOnReturn)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'goals' }, refreshOnReturn)
      .subscribe()
    return () => {
      window.removeEventListener('focus', refreshOnReturn)
      window.removeEventListener('pageshow', refreshOnReturn)
      document.removeEventListener('visibilitychange', refreshWhenVisible)
      window.clearInterval(interval)
      void supabase.removeChannel(channel)
    }
  }, [refresh])

  const syncLabel = syncStatus === 'syncing' ? 'Синхронизация' : syncStatus === 'error' ? 'Нет связи' : 'Синхронизировано'
  return <div className="min-h-screen lg:flex"><Sidebar tab={tab} onChange={setTab}/><main className="min-w-0 flex-1 pb-28 lg:pb-0"><div className="mx-auto max-w-[1180px] px-4 py-6 sm:px-7 sm:py-9 lg:px-10 lg:py-12"><div className="mb-7 flex items-center justify-between gap-4"><div className="text-xs font-semibold text-[#69748e]">{lastSynced ? `Обновлено ${lastSynced.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}` : 'Данные из Supabase'}</div><div className="flex items-center gap-2 rounded-full border border-white/8 bg-white/[.035] py-1.5 pl-3 pr-1.5 text-xs font-bold text-[#aeb8d0]"><span className={`h-2 w-2 rounded-full ${syncStatus === 'synced' ? 'animate-pulse bg-[#34d399]' : syncStatus === 'error' ? 'bg-[#f43f5e]' : 'animate-pulse bg-[#6d63ff]'}`} />{syncLabel}<button type="button" onClick={() => void refresh()} className="rounded-full p-1.5 text-[#8d98b2] transition hover:bg-white/10 hover:text-white" aria-label="Обновить данные"><RefreshCw size={14} className={syncStatus === 'syncing' ? 'animate-spin' : ''}/></button></div></div>{loading?<div className="flex min-h-[60vh] items-center justify-center"><LoaderCircle className="animate-spin text-[#6d63ff]" size={30}/></div>:error?<div className="mx-auto mt-16 max-w-md rounded-[22px] border border-white/8 bg-[#111522] p-7 text-center shadow-lg shadow-black/25"><AlertCircle className="mx-auto mb-4 text-[#f43f5e]" size={28}/><h2 className="font-extrabold">Нет соединения с данными</h2><p className="mt-2 text-sm leading-6 text-[#8d98b2]">{error}</p><Button onClick={() => void refresh()} className="mt-5">Повторить</Button></div>:tab==='home'?<HomeView data={data} onWork={() => setTab('work')} onResale={() => setTab('resale')} onRefresh={refresh}/>:tab==='work'?<WorkView shifts={data.shifts} onRefresh={refresh}/>:<ResaleView resales={data.resales} onRefresh={refresh}/>}</div></main><MobileNav tab={tab} onChange={setTab}/></div>
}
