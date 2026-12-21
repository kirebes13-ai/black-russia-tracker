'use client'

import { ArrowUpRight, BriefcaseBusiness, Clock3, Pencil, ShoppingBag, Sparkles, Target, Timer } from 'lucide-react'
import { useMemo, useState } from 'react'
import { averageDailyProfit, hourlyProfitStats, goalDailyPace, goalProgressAmount, isThisWeek, isToday, sevenDayProfits } from '@/lib/periods'
import { formatRubles } from '@/lib/amounts'
import type { GoalCategory, JobType, TrackerData } from '@/lib/types'
import { AmountText, Card, EmptyState } from './ui'
import { GoalEditor } from './goal-editor'
import { ProfitChart } from './profit-chart'

const jobs: (JobType | 'Все')[] = ['Все', 'ТК', 'Водолаз', 'Инкассатор', 'Стройка', 'Другое']
const goalIcons: Record<GoalCategory, string> = { 'Машина': '🚘', 'Бизнес': '◈', 'Дом': '⌂', 'Скин / Аксы': '✦', 'Другое': '◎' }

export function HomeView({ data, onWork, onResale, onRefresh }: { data: TrackerData; onWork: () => void; onResale: () => void; onRefresh: () => Promise<void> }) {
  const [editingGoal, setEditingGoal] = useState(false)
  const [hourlyJob, setHourlyJob] = useState<JobType | 'Все'>('Все')
  const [goalJob, setGoalJob] = useState<JobType | 'Все'>('Все')
  const today = data.shifts.filter(s => s.ended_at && isToday(s.ended_at)).reduce((n, s) => n + (s.profit ?? 0), 0) + data.resales.filter(r => r.sold_at && isToday(r.sold_at)).reduce((n, r) => n + (r.profit ?? 0), 0)
  const week = data.shifts.filter(s => s.ended_at && isThisWeek(s.ended_at)).reduce((n, s) => n + (s.profit ?? 0), 0) + data.resales.filter(r => r.sold_at && isThisWeek(r.sold_at)).reduce((n, r) => n + (r.profit ?? 0), 0)
  const all = data.shifts.reduce((n, s) => n + (s.profit ?? 0), 0) + data.resales.reduce((n, r) => n + (r.profit ?? 0), 0)
  const points = useMemo(() => sevenDayProfits(data.shifts, data.resales), [data.shifts, data.resales])
  const chartAverage = points.reduce((sum, point) => sum + point.value, 0) / points.length
  const earned = data.goal ? goalProgressAmount(data.goal.initial_balance, all) : 0
  const progress = data.goal ? Math.min(100, Math.max(0, data.goal.target_amount > 0 ? (earned / data.goal.target_amount) * 100 : 0)) : 0
  const goalPace = data.goal ? goalDailyPace(earned, data.goal.target_amount, data.goal.deadline) : null
  const goalHourly = hourlyProfitStats(data.shifts, goalJob)
  const farmMinutes = goalPace?.perDay !== null && goalPace?.perDay !== undefined && goalHourly.average > 0 ? Math.ceil(goalPace.perDay / goalHourly.average * 60) : null
  const hourly = hourlyProfitStats(data.shifts, hourlyJob)
  const recent = [...data.shifts.filter(s => s.ended_at), ...data.resales.filter(r => r.sold_at)].sort((a, b) => new Date(('ended_at' in a ? a.ended_at : a.sold_at)!).getTime() - new Date(('ended_at' in b ? b.ended_at : b.sold_at)!).getTime()).reverse().slice(0, 5)

  async function saveGoal(input: { name: string; category: GoalCategory; initialBalance: number; targetAmount: number; deadline: string | null }) {
    const { saveGoal } = await import('@/lib/repository')
    await saveGoal(input)
    setEditingGoal(false)
    await onRefresh()
  }

  return <div className="space-y-7">
    <header className="flex items-end justify-between gap-4"><div><div className="mb-2 flex items-center gap-2 text-sm font-bold text-[#D8A85F]"><Sparkles size={16}/>BR Profit</div><h1 className="text-3xl font-black tracking-[-0.04em] text-[#F2EBDD] sm:text-4xl">Твой финансовый ритм</h1><p className="mt-2 text-[#AFA58F]">Смотри, как результат приближает большую цель.</p></div><div className="hidden rounded-xl border border-white/8 bg-[#15191B] px-4 py-3 text-right sm:block"><p className="text-xs font-bold text-[#9B927F]">Сегодня</p><p className="mt-1 text-sm font-extrabold text-[#F2EBDD]">{new Date().toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })}</p></div></header>

    <section className="goal-hero relative overflow-hidden rounded-[26px] p-5 text-[#F2EBDD] sm:p-7">
      <div className="relative"><div className="flex items-start justify-between gap-4"><div><div className="flex items-center gap-2 text-sm font-bold text-[#E5BC7A]"><Target size={16}/>Главная цель{data.goal && <span className="rounded-lg bg-black/20 px-2 py-1 text-xs">{goalIcons[data.goal.category]} {data.goal.category}</span>}</div><h2 className="mt-2 text-2xl font-black tracking-tight sm:text-3xl">{data.goal?.name ?? 'Задай свой ориентир'}</h2></div><button type="button" onClick={() => setEditingGoal(true)} className="rounded-xl border border-white/15 bg-black/15 p-3 text-white transition hover:bg-black/25" aria-label="Редактировать цель"><Pencil size={18}/></button></div>
        {data.goal ? <div className="mt-7 grid items-center gap-6 sm:grid-cols-[140px_1fr]"><div className="relative mx-auto h-36 w-36"><svg className="h-full w-full -rotate-90" viewBox="0 0 120 120" aria-label={`${Math.round(progress)} процентов выполнено`}><circle cx="60" cy="60" r="50" fill="none" stroke="rgba(12,10,7,.22)" strokeWidth="9"/><circle className="progress-ring" cx="60" cy="60" r="50" fill="none" stroke="#F2EBDD" strokeLinecap="round" strokeWidth="9" strokeDasharray={`${progress * 3.14} 314`} /></svg><div className="absolute inset-0 flex flex-col items-center justify-center"><span className="text-3xl font-black tracking-tight">{Math.round(progress)}%</span><span className="text-[11px] font-bold text-white/70">выполнено</span></div></div><div><div className="flex items-end justify-between gap-4"><div><p className="text-xs font-bold text-white/65">Баланс цели</p><p className="mt-1 text-2xl font-black tracking-tight">{formatRubles(earned)}</p></div><div className="text-right"><p className="text-xs font-bold text-white/65">Стоимость</p><p className="mt-1 text-lg font-extrabold">{formatRubles(data.goal.target_amount)}</p></div></div><div className="mt-5 h-2 overflow-hidden rounded-full bg-black/20"><div className="progress-fill h-full rounded-full bg-[#F2EBDD]" style={{ width: `${progress}%` }} /></div><p className="mt-3 text-sm font-semibold text-white/80">Осталось {formatRubles(goalPace!.remaining)} до цели{goalPace?.daysLeft !== null && goalPace?.daysLeft !== undefined && <span> · {goalPace.daysLeft < 0 ? `срок прошёл ${Math.abs(goalPace.daysLeft)} дн. назад` : `${goalPace.daysLeft} дн. до срока`}</span>}</p>{goalPace?.perDay !== null && goalPace?.perDay !== undefined && <p className="mt-1 text-sm font-extrabold text-[#FFF4D7]">Нужно фармить: {formatRubles(goalPace.perDay)} / день</p>}
            <div className="mt-4 border-t border-black/10 pt-3"><div className="mb-2 flex items-center gap-2 text-xs font-bold text-white/75"><Timer size={14}/>Время фарма по работе</div><div className="flex gap-1.5 overflow-x-auto pb-1">{jobs.map(job => <button key={job} type="button" onClick={() => setGoalJob(job)} className={`shrink-0 rounded-lg px-2.5 py-1.5 text-[11px] font-bold ${goalJob === job ? 'bg-[#F2EBDD] text-[#292016]' : 'bg-black/10 text-white/75'}`}>{job}</button>)}</div><p className="mt-2 text-xs font-bold text-white/85">{goalHourly.count === 0 ? 'Закрой 1 смену в этой категории для расчёта времени' : goalPace?.remaining === 0 ? 'Цель уже достигнута' : goalPace?.perDay === null ? 'Срок цели уже прошёл' : farmMinutes === null ? 'Нет данных для расчёта времени' : `≈ ${Math.floor(farmMinutes / 60)} ч ${farmMinutes % 60} мин фарма в день`}</p></div>
          </div></div> : <button type="button" onClick={() => setEditingGoal(true)} className="mt-8 flex items-center gap-2 rounded-xl border border-white/20 bg-black/10 px-4 py-3 text-sm font-bold text-white hover:bg-black/20">Настроить цель <ArrowUpRight size={17}/></button>}
      </div>
    </section>

    <div className="grid grid-cols-3 gap-2 sm:gap-3"><ProfitCard label="За сегодня" value={today} accent="jade"/><ProfitCard label="За неделю" value={week} accent="brass"/><ProfitCard label="Всего" value={all} accent="ivory"/></div>

    <Card className="p-5 sm:p-6"><div className="flex items-start justify-between gap-4"><div><p className="text-sm font-bold text-[#AFA58F]">Прибыль за 7 дней</p><h2 className="mt-1 text-xl font-black tracking-tight text-[#F2EBDD]">Ритм заработка</h2></div><div className="rounded-xl bg-[#D8A85F]/10 px-3 py-2 text-xs font-extrabold text-[#E5BC7A]">среднее {formatRubles(chartAverage)}</div></div><ProfitChart points={points} average={chartAverage}/></Card>

    <div className="grid gap-4 sm:grid-cols-2"><Card className="p-5"><div className="mb-5 flex items-center justify-between"><span className="text-sm font-bold text-[#AFA58F]">Средняя прибыль в день</span><div className="rounded-xl bg-[#55D6A0]/10 p-2 text-[#55D6A0]"><ArrowUpRight size={18}/></div></div><AmountText value={averageDailyProfit(data.shifts, data.resales)} size="large"/><p className="mt-2 text-xs font-semibold text-[#9B927F]">по завершённым операциям</p></Card><Card className="p-5"><div className="mb-3 flex items-center justify-between"><span className="text-sm font-bold text-[#AFA58F]">Средняя прибыль в час</span><div className="rounded-xl bg-[#D8A85F]/10 p-2 text-[#D8A85F]"><Clock3 size={18}/></div></div><div className="mb-4 flex gap-1.5 overflow-x-auto pb-1">{jobs.map(job => <button key={job} type="button" onClick={() => setHourlyJob(job)} className={`shrink-0 rounded-lg px-2.5 py-1.5 text-[11px] font-bold ${hourlyJob === job ? 'bg-[#D8A85F] text-[#17120B]' : 'bg-white/[.045] text-[#AFA58F]'}`}>{job}</button>)}</div><AmountText value={hourly.average} size="large"/><p className="mt-2 text-xs font-semibold text-[#9B927F]">{hourly.count} {hourly.count === 1 ? 'смена учтена' : hourly.count < 5 ? 'смены учтены' : 'смен учтено'} · завершённые смены</p></Card></div>

    <Card className="overflow-hidden"><div className="flex items-center justify-between border-b border-white/[.07] px-5 py-5"><div><h2 className="font-extrabold text-[#F2EBDD]">Последняя активность</h2><p className="mt-1 text-xs font-semibold text-[#9B927F]">Свежие смены и перепродажи</p></div><div className="flex gap-2"><button onClick={onWork} className="rounded-xl bg-[#D8A85F]/10 p-2 text-[#D8A85F]" aria-label="Открыть работу"><BriefcaseBusiness size={17}/></button><button onClick={onResale} className="rounded-xl bg-[#E78A43]/10 p-2 text-[#E78A43]" aria-label="Открыть перепродажу"><ShoppingBag size={17}/></button></div></div>{recent.length === 0 ? <div className="p-5"><EmptyState title="Пока тихо" text="Начни смену или добавь первую покупку."/></div> : <div className="divide-y divide-white/[.05]">{recent.map(item => { const isShift = 'started_at' in item; const profit = item.profit ?? 0; return <div key={item.id} className="flex items-center justify-between px-5 py-4"><div className="flex items-center gap-3"><div className={`rounded-xl p-2.5 ${isShift ? 'bg-[#D8A85F]/10 text-[#D8A85F]' : 'bg-[#E78A43]/10 text-[#E78A43]'}`}>{isShift ? <BriefcaseBusiness size={18}/> : <ShoppingBag size={18}/>}</div><div><p className="text-sm font-bold text-[#E9E2D2]">{isShift ? `Смена${item.job_type ? ` · ${item.job_type}` : ''}` : item.item_name}</p><p className="mt-0.5 text-xs text-[#9B927F]">{new Date((isShift ? item.ended_at : item.sold_at)!).toLocaleDateString('ru-RU')}</p></div></div><AmountText value={profit}/></div> })}</div>}</Card>
    {editingGoal && <GoalEditor goal={data.goal} onSave={saveGoal} onClose={() => setEditingGoal(false)}/>}</div>
}

function ProfitCard({ label, value, accent }: { label: string; value: number; accent: 'jade' | 'brass' | 'ivory' }) { const colors = { jade: '#55D6A0', brass: '#D8A85F', ivory: '#D4CBB8' }; const color = value < 0 ? '#FF6D67' : value === 0 ? '#9B927F' : colors[accent]; return <div className="rounded-xl border border-white/[.07] bg-[#15191B] p-3 sm:rounded-2xl sm:p-5"><p className="text-xs font-bold text-[#AFA58F] sm:text-sm">{label}</p><p className="mt-3 text-lg font-black tracking-tight sm:text-2xl" style={{ color }}>{value > 0 ? '+' : ''}{formatRubles(value)}</p><div className="mt-3 h-0.5 w-8 rounded-full" style={{ backgroundColor: color }}/></div> }
