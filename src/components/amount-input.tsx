'use client'
import { useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import { formatAmountInput, parseGameAmount, parseSignedGameAmount } from '@/lib/amounts'

export function AmountInput({ value, onChange, label = 'Сумма', placeholder = '45к или 1.5кк', allowNegative = false }: { value: string; onChange: (value: string) => void; label?: string; placeholder?: string; allowNegative?: boolean }) {
  const [error, setError] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const parse = allowNegative ? parseSignedGameAmount : parseGameAmount

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target
    const beforeCaret = input.value.slice(0, input.selectionStart ?? input.value.length)
    const formatted = formatAmountInput(input.value)
    const formattedBeforeCaret = formatAmountInput(beforeCaret)
    const nextCaret = formattedBeforeCaret.length
    onChange(formatted)
    requestAnimationFrame(() => inputRef.current?.setSelectionRange(nextCaret, nextCaret))
    if (error) setError('')
  }

  return <label className="block"><span className="mb-2 block text-sm font-bold text-[#AFA58F]">{label}</span><input ref={inputRef} value={value} onChange={handleChange} onBlur={() => { if (value && parse(value) === null) setError('Проверь формат суммы') }} placeholder={placeholder} inputMode={allowNegative ? 'text' : 'decimal'} className="w-full rounded-xl border border-white/10 bg-[#0E1112] px-4 py-3 text-base font-semibold text-[#F2EBDD] outline-none transition focus:border-[#D8A85F]" />{error && <span className="mt-1 block text-xs font-bold text-[#FF8E87]">{error}</span>}</label>
}
