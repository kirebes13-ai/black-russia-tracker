'use client'
import { useEffect, useState } from 'react'
import { BriefcaseBusiness, CheckCircle2, Clock3, Play, StopCircle, Trash2 } from 'lucide-react'
import type { JobType, Shift } from '@/lib/types'
import { formatAmountInput, formatRubles, formatSignedRubles, parseGameAmount, parseSignedGameAmount } from '@/lib/amounts'
import { deleteShift, finishShift, startShift } from '@/lib/repository'
import { AmountInput } from './amount-input'
import { AmountText, Button, Card, EmptyState, Modal } from './ui'
const jobs: JobType[] = ['ТК','Водолаз','Инкассатор','Стройка','Другое']
const quickChanges = [{ label: '+45к', amount: 45_000 }, { label: '+100к', amount: 100_000 }, { label: '+250к', amount: 250_000 }, { label: '+500к', amount: 500_000 }, { label: '-50к', amount: -50_000 }]
function duration(start: string, now: number) { const seconds=Math.max(0, Math.floor((now-new Date(start).getTime())/1000)); return `${String(Math.floor(seconds/3600)).padStart(2,'0')}:${String(Math.floor(seconds/60)%60).padStart(2,'0')}:${String(seconds%60).padStart(2,'0')}` }
function errorMessage(error: unknown) { return error instanceof Error ? error.message : 'Не удалось сохранить данные' }
export function WorkView({ shifts, onRefresh }: { shifts: Shift[]; onRefresh: () => Promise<void> }) {
  const active=shifts.find(s=>!s.ended_at)
  const lastBalance = [...shifts].filter(s=>s.ended_at && s.end_balance !== null).sort((a,b)=>new Date(b.ended_at!).getTime()-new Date(a.ended_at!).getTime())[0]?.end_balance
  const [now,setNow]=useState(Date.now())
  const [modal,setModal]=useState<'start'|'finish'|null>(null)
  const [balance,setBalance]=useState('')
  const [finishMode,setFinishMode]=useState<'balance'|'profit'>('balance')
  const [job,setJob]=useState<JobType|null>(null)
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  useEffect(()=>{ const id=setInterval(()=>setNow(Date.now()),1000); return ()=>clearInterval(id) },[])

  function openStart() { setBalance(lastBalance === undefined ? '' : formatAmountInput(String(lastBalance))); setError(''); setModal('start') }
  function openFinish() { setFinishMode('balance'); setBalance(formatAmountInput(String(active?.start_balance ?? 0))); setError(''); setModal('finish') }
  function switchFinishMode(mode: 'balance'|'profit') { setFinishMode(mode); setBalance(mode === 'balance' ? formatAmountInput(String(active?.start_balance ?? 0)) : ''); setError('') }
  function adjustBalance(amount: number) {
    const current = parseGameAmount(balance) ?? active?.start_balance ?? 0
    const next = current + amount
    setBalance(formatAmountInput(String(Math.max(0, next))))
    setError(next < 0 ? 'Итоговый баланс не может быть отрицательным' : '')
  }
  async function submitStart(e: React.FormEvent) {
    e.preventDefault(); const amount=parseGameAmount(balance)
    if(amount===null){setError('Введи корректный стартовый баланс');return}
    setBusy(true);setError('')
    try { await startShift({startBalance:amount,jobType:job});setModal(null);setBalance('');setJob(null);await onRefresh() }
    catch(e){setError(errorMessage(e))} finally{setBusy(false)}
  }
  async function submitFinish(e:React.FormEvent) {
    e.preventDefault()
    const entered = finishMode === 'profit' ? parseSignedGameAmount(balance) : parseGameAmount(balance)
    if(entered===null){setError(finishMode === 'profit' ? 'Введи прибыль или убыток, например 120к или -30к' : 'Введи корректный конечный баланс');return}
    const amount = finishMode === 'profit' ? active!.start_balance + entered : entered
    if(amount < 0){setError('Прибыль не может снизить итоговый баланс ниже нуля');return}
    setBusy(true);setError('')
    try { await finishShift(active!.id,amount);setModal(null);setBalance('');await onRefresh() }
    catch(e){setError(errorMessage(e))}finally{setBusy(false)}
  }

  return <div className="space-y-7"><header><div className="mb-2 flex items-center gap-2 text-sm font-bold text-[#AFA58F]"><BriefcaseBusiness size={16} className="text-[#D8A85F]"/>Учет рабочих смен</div><h1 className="text-3xl font-black tracking-tight text-[#F2EBDD] sm:text-4xl">Работа</h1><p className="mt-2 text-[#AFA58F]">Баланс до, баланс после — остальное посчитаем мы.</p>{error && !modal && <p className="mt-3 text-sm font-bold text-[#FF8E87]">{error}</p>}</header>
    {active ? <Card className="overflow-hidden border-[#D8A85F]/20 bg-[radial-gradient(ellipse_at_85%_0%,rgba(216,168,95,.12),transparent_38%),#15191B] p-6"><div className="flex items-start justify-between"><div><div className="mb-2 flex items-center gap-2 text-sm font-bold text-[#AFA58F]"><span className="h-2 w-2 animate-pulse rounded-full bg-[#55D6A0]"/>Смена идет</div><div className="text-4xl font-black tracking-wider text-[#F2EBDD]">{duration(active.started_at,now)}</div></div><Clock3 className="text-[#D8A85F]" size={26}/></div><div className="mt-7 grid grid-cols-2 gap-3"><div className="rounded-xl bg-black/20 p-3"><p className="text-xs font-bold text-[#AFA58F]">Стартовый баланс</p><p className="mt-1 font-extrabold text-[#F2EBDD]">{formatRubles(active.start_balance)}</p></div><div className="rounded-xl bg-black/20 p-3"><p className="text-xs font-bold text-[#AFA58F]">Работа</p><p className="mt-1 font-extrabold text-[#F2EBDD]">{active.job_type ?? 'Без типа'}</p></div></div><Button variant="soft" onClick={openFinish} className="mt-5 w-full border-white/10 bg-white/[.06] text-[#F2EBDD] hover:bg-white/10"><StopCircle size={17}/>Закончить смену</Button></Card> : <Card className="flex flex-col items-start justify-between gap-5 border-[#D8A85F]/15 bg-[linear-gradient(120deg,rgba(216,168,95,.09),transparent_60%),#15191B] p-6 sm:flex-row sm:items-center"><div><div className="mb-2 flex items-center gap-2 text-sm font-bold text-[#D8A85F]"><Play size={15} fill="currentColor"/>Готов к новой смене?</div><h2 className="text-xl font-extrabold text-[#F2EBDD]">Зафиксируй свой прогресс</h2><p className="mt-1 text-sm text-[#AFA58F]">{lastBalance != null ? `Последний баланс: ${formatRubles(lastBalance)}` : 'Стартовый баланс понадобится для расчета прибыли.'}</p></div><Button onClick={openStart} className="bg-[#D8A85F] text-[#15100A] hover:bg-[#E6BC79]"><Play size={16}/>Начать смену</Button></Card>}
    <div><div className="mb-4 flex items-end justify-between"><div><h2 className="text-xl font-extrabold text-[#F2EBDD]">История смен</h2><p className="mt-1 text-sm font-semibold text-[#9B927F]">Завершенные рабочие дни</p></div><span className="rounded-lg bg-[#15191B] px-3 py-2 text-xs font-bold text-[#AFA58F]">{shifts.filter(s=>s.ended_at).length} смен</span></div>{shifts.filter(s=>s.ended_at).length===0 ? <EmptyState title="История пока пуста" text="Запусти первую смену, чтобы увидеть результат."/> : <div className="space-y-3">{shifts.filter(s=>s.ended_at).map(s=>{const hours=(new Date(s.ended_at!).getTime()-new Date(s.started_at).getTime())/3600000;return <Card key={s.id} className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"><div className="flex items-center gap-3"><div className="rounded-xl bg-[#D8A85F]/10 p-3 text-[#D8A85F]"><CheckCircle2 size={19}/></div><div><p className="font-bold text-[#E9E2D2]">{s.job_type ?? 'Рабочая смена'}</p><p className="mt-1 text-xs font-semibold text-[#9B927F]">{new Date(s.started_at).toLocaleDateString('ru-RU')} · {hours.toFixed(1)} ч</p></div></div><div className="flex items-center gap-3 text-left sm:text-right"><div><AmountText value={s.profit ?? 0}/><p className="mt-1 text-xs font-bold text-[#9B927F]">{formatSignedRubles(hours ? (s.profit ?? 0)/hours : 0)} / час</p></div><button type="button" onClick={async()=>{if(!window.confirm('Удалить эту завершённую смену?')) return; try { await deleteShift(s.id); await onRefresh() } catch(e) { setError(errorMessage(e)) }}} className="rounded-xl p-2 text-[#9B927F] transition hover:bg-[#FF6D67]/10 hover:text-[#FF8E87]" aria-label="Удалить завершённую смену"><Trash2 size={17}/></button></div></Card>})}</div>}</div>
    {modal && <Modal title={modal==='start'?'Начать смену':'Закончить смену'} onClose={()=>setModal(null)}><form onSubmit={modal==='start'?submitStart:submitFinish} className="space-y-5">{modal==='start' && <label className="block"><span className="mb-2 block text-sm font-bold text-[#AFA58F]">Тип работы <span className="font-normal text-[#9B927F]">(необязательно)</span></span><select value={job ?? ''} onChange={e=>setJob((e.target.value||null) as JobType|null)} className="w-full rounded-xl border border-white/10 bg-[#0E1112] px-4 py-3 font-semibold text-[#F2EBDD]"><option value="">Выбери тип работы</option>{jobs.map(j=><option key={j}>{j}</option>)}</select></label>}
      {modal === 'finish' && <div className="grid grid-cols-2 rounded-xl bg-[#0E1112] p-1"><button type="button" onClick={()=>switchFinishMode('balance')} className={`min-h-11 rounded-lg text-sm font-bold ${finishMode==='balance'?'bg-[#D8A85F] text-[#17120B]':'text-[#AFA58F]'}`}>По новому балансу</button><button type="button" onClick={()=>switchFinishMode('profit')} className={`min-h-11 rounded-lg text-sm font-bold ${finishMode==='profit'?'bg-[#D8A85F] text-[#17120B]':'text-[#AFA58F]'}`}>Сразу ± прибыль</button></div>}
      <AmountInput value={balance} onChange={setBalance} allowNegative={modal==='finish' && finishMode==='profit'} label={modal==='start'?'Текущий баланс':modal==='finish' && finishMode==='profit'?'Чистая прибыль или убыток':'Новый баланс'} placeholder={modal==='finish' && finishMode==='profit'?'120к или -30к':'45к или 1.5кк'}/>
      {modal==='finish' && finishMode==='balance' && <div className="grid grid-cols-3 gap-2">{quickChanges.map(({label,amount})=><button key={label} type="button" onClick={()=>adjustBalance(amount)} className={`min-h-12 rounded-xl border text-sm font-black ${amount>0?'border-[#55D6A0]/20 bg-[#55D6A0]/10 text-[#55D6A0]':'border-[#FF6D67]/20 bg-[#FF6D67]/10 text-[#FF8E87]'}`}>{label}</button>)}</div>}
      {modal==='finish' && <div className="rounded-xl bg-[#0E1112] p-3 text-sm"><span className="text-[#AFA58F]">Итоговый баланс </span><strong className="text-[#F2EBDD]">{formatRubles(finishMode==='profit' ? (active?.start_balance ?? 0)+(parseSignedGameAmount(balance) ?? 0) : parseGameAmount(balance) ?? 0)}</strong>{balance && <span className={`ml-2 font-bold ${(finishMode==='profit'?parseSignedGameAmount(balance) ?? 0:(parseGameAmount(balance) ?? 0)-(active?.start_balance ?? 0))>=0?'text-[#55D6A0]':'text-[#FF8E87]'}`}>{formatSignedRubles(finishMode==='profit'?parseSignedGameAmount(balance) ?? 0:(parseGameAmount(balance) ?? 0)-(active?.start_balance ?? 0))}</span>}</div>}
      {error&&<p className="text-sm font-bold text-[#FF8E87]">{error}</p>}<Button type="submit" disabled={busy} className="w-full bg-[#D8A85F] text-[#17120B] hover:bg-[#E6BC79]">{busy?'Сохраняем…':modal==='start'?'Начать смену':'Завершить и посчитать'}</Button></form></Modal>}
  </div>
}
