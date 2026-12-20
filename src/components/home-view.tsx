'use client'

import { ArrowUpRight, BriefcaseBusiness, Clock3, Pencil, ShoppingBag, Sparkles, Target } from 'lucide-react'
import { useMemo, useState } from 'react'
import { averageDailyProfit, averageHourlyProfit, clampGoalProgress, completedProfit, isThisWeek, isToday, sevenDayProfits } from '@/lib/periods'
import { formatRubles } from '@/lib/amounts'
import type { TrackerData } from '@/lib/types'
import { AmountText, Card, EmptyState } from './ui'
import { GoalEditor } from './goal-editor'
import { ProfitChart } from './profit-chart'

export function HomeView({ data, onWork, onResale, onRefresh }: { data: TrackerData; onWork: () => void; onResale: () => void; onRefresh: () => Promise<void> }) {
  const [editingGoal, setEditingGoal] = useState(false)
  const today = completedProfit(data.shifts, data.resales, iso => isToday(iso))
  const week = completedProfit(data.shifts, data.resales, iso => isThisWeek(iso))
  const all = completedProfit(data.shifts, data.resales, () => true)
  const points = useMemo(() => sevenDayProfits(data.shifts, data.resales), [data.shifts, data.resales])
  const chartAverage = points.reduce((sum, point) => sum + point.value, 0) / points.length
  const progress = data.goal ? clampGoalProgress(all, data.goal.target_amount) : 0
  const remaining = data.goal ? Math.max(0, data.goal.target_amount - all) : 0
  const recent = [...data.shifts.filter(s => s.ended_at), ...data.resales.filter(r => r.sold_at)].sort((a, b) => new Date(('ended_at' in a ? a.ended_at : a.sold_at)!).getTime() - new Date(('ended_at' in b ? b.ended_at : b.sold_at)!).getTime()).reverse().slice(0, 5)

  async function saveGoal(name: string, targetAmount: number) {
    const { saveGoal } = await import('@/lib/repository')
    await saveGoal({ name, targetAmount })
    setEditingGoal(false)
    await onRefresh()
  }

  return <div className="space-y-7">
    <header className="flex items-end justify-between gap-4"><div><div className="mb-2 flex items-center gap-2 text-sm font-bold text-[#326BFF]"><Sparkles size={16}/>Signal Blue dashboard</div><h1 className="text-3xl font-black tracking-[-0.04em] text-[#f5f7ff] sm:text-4xl">Твой финансовый ритм</h1><p className="mt-2 text-[#8d98b2]">Смотри, как сегодняшний результат приближает большую цель.</p></div><div className="hidden rounded-2xl border border-white/8 bg-[#111522] px-4 py-3 text-right shadow-[0_8px_24px_rgba(0,0,0,.2)] sm:block"><p className="text-xs font-bold text-[#71809d]">Сегодня</p><p className="mt-1 text-sm font-extrabold text-[#f5f7ff]">{new Date().toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })}</p></div></header>

    <section className="goal-hero relative overflow-hidden rounded-[30px] p-5 text-white shadow-[0_24px_60px_rgba(50,107,255,.25)] sm:p-7">
      <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-[#70fff0]/20 blur-3xl" /><div className="pointer-events-none absolute -bottom-28 left-1/3 h-56 w-56 rounded-full bg-[#8d7cff]/25 blur-3xl" />
      <div className="relative"><div className="flex items-start justify-between gap-4"><div><div className="flex items-center gap-2 text-sm font-bold text-white/70"><Target size={16}/>Главная цель</div><h2 className="mt-2 text-2xl font-black tracking-tight sm:text-3xl">{data.goal?.name ?? 'Задай свой ориентир'}</h2></div><button type="button" onClick={() => setEditingGoal(true)} className="glass-button rounded-2xl p-3 text-white" aria-label="Редактировать цель"><Pencil size={18}/></button></div>
        {data.goal ? <div className="mt-7 grid items-center gap-6 sm:grid-cols-[150px_1fr]"><div className="relative mx-auto h-36 w-36"><svg className="h-full w-full -rotate-90" viewBox="0 0 120 120" aria-label={`${Math.round(progress)} процентов выполнено`}><circle cx="60" cy="60" r="50" fill="none" stroke="rgba(255,255,255,.18)" strokeWidth="9"/><circle className="progress-ring" cx="60" cy="60" r="50" fill="none" stroke="white" strokeLinecap="round" strokeWidth="9" strokeDasharray={`${progress * 3.14} 314`} /></svg><div className="absolute inset-0 flex flex-col items-center justify-center"><span className="text-3xl font-black tracking-tight">{Math.round(progress)}%</span><span className="text-[11px] font-bold text-white/65">выполнено</span></div></div><div><div className="flex items-end justify-between gap-4"><div><p className="text-xs font-bold text-white/65">Заработано</p><p className="mt-1 text-2xl font-black tracking-tight">{formatRubles(all)}</p></div><div className="text-right"><p className="text-xs font-bold text-white/65">Цель</p><p className="mt-1 text-lg font-extrabold">{formatRubles(data.goal.target_amount)}</p></div></div><div className="mt-5 h-2 overflow-hidden rounded-full bg-white/20"><div className="progress-fill h-full rounded-full bg-white" style={{ width: `${progress}%` }} /></div><p className="mt-3 text-sm font-semibold text-white/75">Осталось {formatRubles(remaining)} до цели</p></div></div> : <button type="button" onClick={() => setEditingGoal(true)} className="glass-button mt-8 flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-bold text-white">Настроить цель <ArrowUpRight size={17}/></button>}
      </div>
    </section>

    <div className="grid gap-3 sm:grid-cols-3"><ProfitCard label="За сегодня" value={today} accent="blue"/><ProfitCard label="За неделю" value={week} accent="mint"/><ProfitCard label="Всего" value={all} accent="amber"/></div>

    <Card className="p-5 sm:p-6"><div className="flex items-start justify-between gap-4"><div><p className="text-sm font-bold text-[#8d98b2]">Прибыль за 7 дней</p><h2 className="mt-1 text-xl font-black tracking-tight text-[#f5f7ff]">Ритм заработка</h2></div><div className="rounded-2xl bg-[rgba(61,124,255,.13)] px-3 py-2 text-xs font-extrabold text-[#326BFF]">среднее {formatRubles(chartAverage)}</div></div><ProfitChart points={points} average={chartAverage}/></Card>

    <div className="grid gap-4 sm:grid-cols-2"><Card className="p-5"><div className="mb-5 flex items-center justify-between"><span className="text-sm font-bold text-[#8d98b2]">Средняя прибыль в день</span><div className="rounded-xl bg-[rgba(52,211,153,.12)] p-2 text-[#12A979]"><ArrowUpRight size={18}/></div></div><AmountText value={averageDailyProfit(data.shifts, data.resales)} size="large"/><p className="mt-2 text-xs font-semibold text-[#71809d]">по завершённым операциям</p></Card><Card className="p-5"><div className="mb-5 flex items-center justify-between"><span className="text-sm font-bold text-[#8d98b2]">Средняя прибыль в час</span><div className="rounded-xl bg-[rgba(109,99,255,.14)] p-2 text-[#5148d5]"><Clock3 size={18}/></div></div><AmountText value={averageHourlyProfit(data.shifts)} size="large"/><p className="mt-2 text-xs font-semibold text-[#71809d]">только по сменам</p></Card></div>

    <Card className="overflow-hidden"><div className="flex items-center justify-between border-b border-[rgba(255,255,255,.08)] px-5 py-5"><div><h2 className="font-extrabold text-[#f5f7ff]">Последняя активность</h2><p className="mt-1 text-xs font-semibold text-[#71809d]">Свежие смены и перепродажи</p></div><div className="flex gap-2"><button onClick={onWork} className="rounded-xl bg-[rgba(61,124,255,.13)] p-2 text-[#326BFF] transition hover:-translate-y-0.5" aria-label="Открыть работу"><BriefcaseBusiness size={17}/></button><button onClick={onResale} className="rounded-xl bg-[rgba(251,146,60,.12)] p-2 text-[#e78a43] transition hover:-translate-y-0.5" aria-label="Открыть перепродажу"><ShoppingBag size={17}/></button></div></div>{recent.length === 0 ? <div className="p-5"><EmptyState title="Пока тихо" text="Начни смену или добавь первую покупку."/></div> : <div className="divide-y divide-[rgba(255,255,255,.06)]">{recent.map(item => { const isShift = 'started_at' in item; const profit = item.profit ?? 0; return <div key={item.id} className="flex items-center justify-between px-5 py-4"><div className="flex items-center gap-3"><div className={`rounded-xl p-2.5 ${isShift ? 'bg-[rgba(109,99,255,.14)] text-[#5b50df]' : 'bg-[rgba(251,146,60,.12)] text-[#ed914c]'}`}>{isShift ? <BriefcaseBusiness size={18}/> : <ShoppingBag size={18}/>}</div><div><p className="text-sm font-bold text-[#dce4f5]">{isShift ? `Смена${item.job_type ? ` · ${item.job_type}` : ''}` : item.item_name}</p><p className="mt-0.5 text-xs text-[#71809d]">{new Date((isShift ? item.ended_at : item.sold_at)!).toLocaleDateString('ru-RU')}</p></div></div><AmountText value={profit}/></div> })}</div>}</Card>
    {editingGoal && <GoalEditor goal={data.goal} onSave={saveGoal} onClose={() => setEditingGoal(false)}/>}</div>
}

function ProfitCard({ label, value, accent }: { label: string; value: number; accent: 'blue' | 'mint' | 'amber' }) { const gradients = { blue: 'from-[#356cff] to-[#6a8dff]', mint: 'from-[#0ca77f] to-[#59dfbb]', amber: 'from-[#f29a4a] to-[#ffc66b]' }; const gradient = value < 0 ? 'from-[#df5366] to-[#ff938b]' : value > 0 ? gradients[accent] : 'from-[#7d8ba4] to-[#abb8ca]'; return <div className={`overflow-hidden rounded-[22px] bg-gradient-to-br ${gradient} p-4 text-white shadow-[0_14px_30px_rgba(50,107,255,.12)] transition duration-300 hover:-translate-y-1 sm:p-5`}><p className="text-sm font-bold text-white/75">{label}</p><p className="mt-4 text-2xl font-black tracking-tight">{value > 0 ? '+' : ''}{formatRubles(value)}</p><div className="mt-4 h-1 w-12 rounded-full bg-white/40"/></div> }
