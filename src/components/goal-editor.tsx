'use client'

import { useState } from 'react'
import { Check, Target, X } from 'lucide-react'
import { parseGameAmount } from '@/lib/amounts'
import type { Goal } from '@/lib/types'
import { AmountInput } from './amount-input'
import { Button, Modal } from './ui'

export function GoalEditor({ goal, onSave, onClose }: { goal: Goal | null; onSave: (name: string, targetAmount: number) => Promise<void>; onClose: () => void }) {
  const [name, setName] = useState(goal?.name ?? '')
  const [amount, setAmount] = useState(goal?.target_amount.toString() ?? '')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    const parsed = parseGameAmount(amount)
    if (!name.trim()) return setError('Напиши название цели')
    if (!parsed || parsed <= 0) return setError('Укажи сумму больше нуля')
    setSaving(true)
    try {
      await onSave(name.trim(), parsed)
    } catch {
      setError('Не удалось сохранить цель. Проверь таблицу goals в Supabase.')
    } finally {
      setSaving(false)
    }
  }

  return <Modal title={goal ? 'Изменить цель' : 'Новая цель'} onClose={onClose}>
    <form onSubmit={submit} className="space-y-4">
      <div className="rounded-2xl bg-[rgba(61,124,255,.13)] p-4 text-[#326BFF]"><Target size={20}/><p className="mt-2 text-sm font-bold leading-5">Цель синхронизируется между устройствами через Supabase.</p></div>
      <label className="block"><span className="mb-2 block text-sm font-bold text-[#52617a]">Название</span><input value={name} onChange={event => { setName(event.target.value); setError('') }} placeholder="BMW M5 F90 или бизнес" autoFocus className="w-full rounded-2xl border border-[#dfe8f5] bg-[#fbfdff] px-4 py-3 text-base font-semibold text-[#f5f7ff] outline-none transition focus:border-[#326BFF]" /></label>
      <AmountInput value={amount} onChange={value => { setAmount(value); setError('') }} label="Сумма цели" placeholder="15кк" />
      {error && <p className="rounded-xl bg-[rgba(244,63,94,.12)] px-3 py-2 text-sm font-bold text-[#d94c5b]">{error}</p>}
      <div className="flex gap-3 pt-2"><Button type="button" variant="ghost" onClick={onClose} className="flex-1"><X size={17}/>Отмена</Button><Button type="submit" disabled={saving} className="flex-1"><Check size={17}/>{saving ? 'Сохраняем…' : 'Сохранить'}</Button></div>
    </form>
  </Modal>
}
