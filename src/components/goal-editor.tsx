'use client'

import { useState } from 'react'
import { BriefcaseBusiness, Check, Gem, House, MoreHorizontal, X } from 'lucide-react'
import { parseGameAmount } from '@/lib/amounts'
import type { Goal, GoalCategory } from '@/lib/types'
import { AmountInput } from './amount-input'
import { Button, Modal } from './ui'

export function mutationErrorMessage(error: unknown) {
  return error instanceof Error && error.message ? error.message : 'Не удалось сохранить цель'
}

const categories: { value: GoalCategory; icon: typeof BriefcaseBusiness }[] = [
  { value: 'Машина', icon: BriefcaseBusiness }, { value: 'Бизнес', icon: MoreHorizontal },
  { value: 'Дом', icon: House }, { value: 'Скин / Аксы', icon: Gem }, { value: 'Другое', icon: MoreHorizontal },
]

export function GoalEditor({ goal, onSave, onClose }: { goal: Goal | null; onSave: (input: { name: string; category: GoalCategory; initialBalance: number; targetAmount: number; deadline: string | null }) => Promise<void>; onClose: () => void }) {
  const [name, setName] = useState(goal?.name ?? '')
  const [category, setCategory] = useState<GoalCategory>(goal?.category ?? 'Машина')
  const [initial, setInitial] = useState(String(goal?.initial_balance ?? ''))
  const [amount, setAmount] = useState(String(goal?.target_amount ?? ''))
  const [deadline, setDeadline] = useState(goal?.deadline ?? '')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    const parsedInitial = initial.trim() ? parseGameAmount(initial) : 0
    const parsedTarget = parseGameAmount(amount)
    if (!name.trim()) return setError('Напиши название цели')
    if (parsedInitial === null || parsedInitial < 0) return setError('Проверь начальный баланс')
    if (!parsedTarget || parsedTarget <= 0) return setError('Укажи стоимость больше нуля')
    setSaving(true)
    try {
      await onSave({ name: name.trim(), category, initialBalance: parsedInitial, targetAmount: parsedTarget, deadline: deadline || null })
    } catch (error) {
      setError(mutationErrorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  return <Modal title={goal ? 'Изменить цель' : 'Новая цель'} onClose={onClose}>
    <form onSubmit={submit} className="space-y-4">
      <div>
        <span className="mb-2 block text-sm font-bold text-[#AFA58F]">Категория цели</span>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">{categories.map(({ value, icon: Icon }) => <button key={value} type="button" onClick={() => setCategory(value)} className={`flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2 text-xs font-bold transition ${category === value ? 'border-[#D8A85F]/50 bg-[#D8A85F]/12 text-[#E5BC7A]' : 'border-white/8 bg-white/[.025] text-[#AFA58F]'}`}><Icon size={16}/>{value}</button>)}</div>
      </div>
      <label className="block"><span className="mb-2 block text-sm font-bold text-[#AFA58F]">Название</span><input value={name} onChange={event => { setName(event.target.value); setError('') }} placeholder="BMW M5 F90" autoFocus className="w-full rounded-xl border border-white/10 bg-[#0E1112] px-4 py-3 text-base font-semibold text-[#F2EBDD] outline-none transition focus:border-[#D8A85F]" /></label>
      <AmountInput value={initial} onChange={value => { setInitial(value); setError('') }} label="Начальный баланс" placeholder="Уже накоплено" />
      <AmountInput value={amount} onChange={value => { setAmount(value); setError('') }} label="Стоимость цели" placeholder="15кк" />
      <label className="block"><span className="mb-2 block text-sm font-bold text-[#AFA58F]">Срок до <span className="font-normal">(необязательно)</span></span><input type="date" value={deadline} onChange={event => setDeadline(event.target.value)} className="w-full rounded-xl border border-white/10 bg-[#0E1112] px-4 py-3 font-semibold text-[#F2EBDD] outline-none focus:border-[#D8A85F]" /></label>
      {error && <p className="rounded-xl bg-[#FF6D67]/10 px-3 py-2 text-sm font-bold text-[#FF8E87]">{error}</p>}
      <div className="flex gap-3 pt-2"><Button type="button" variant="ghost" onClick={onClose} className="flex-1"><X size={17}/>Отмена</Button><Button type="submit" disabled={saving} className="flex-1 bg-[#D8A85F] text-[#15100A] hover:bg-[#E6BC79]"><Check size={17}/>{saving ? 'Сохраняем…' : 'Сохранить'}</Button></div>
    </form>
  </Modal>
}
