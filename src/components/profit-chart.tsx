'use client'

import { useState } from 'react'
import { formatRubles } from '@/lib/amounts'
import type { DailyProfit } from '@/lib/periods'

export function ProfitChart({ points, average }: { points: DailyProfit[]; average: number }) {
  const [active, setActive] = useState<number | null>(null)
  const maxMagnitude = Math.max(1, ...points.map(point => Math.abs(point.value)))
  const baseline = 126
  const chartHeight = 94
  const averageY = baseline - (average / maxMagnitude) * chartHeight
  return <div className="relative pt-2" role="img" aria-label="Прибыль за последние семь дней">
    <div className="pointer-events-none absolute inset-x-0 top-2 h-[150px]">
      <div className="absolute inset-x-0 top-[47px] border-t border-dashed border-[#dbe5f4]" />
      <div className="absolute inset-x-0 top-[94px] border-t border-dashed border-[#edf2f8]" />
      {average !== 0 && <div className="absolute inset-x-0 border-t border-dashed border-[#326BFF]/60" style={{ top: `${Math.max(3, Math.min(140, averageY))}px` }} />}
    </div>
    <div className="relative grid h-[170px] grid-cols-7 items-end gap-2 sm:gap-4">
      {points.map((point, index) => {
        const height = Math.max(point.value === 0 ? 8 : 10, Math.abs(point.value) / maxMagnitude * chartHeight)
        const positive = point.value >= 0
        return <button key={point.date} type="button" className="group relative flex h-full flex-col items-center justify-end gap-2 rounded-xl px-1 focus-visible:outline-none" onClick={() => setActive(index)} onFocus={() => setActive(index)} onMouseEnter={() => setActive(index)} onMouseLeave={() => setActive(null)} aria-label={`${point.label}: ${formatRubles(point.value)}`}>
          {active === index && <span className="absolute bottom-[calc(100%-32px)] z-10 whitespace-nowrap rounded-xl bg-[#13213D] px-3 py-2 text-xs font-bold text-white shadow-xl">{point.value > 0 ? '+' : ''}{formatRubles(point.value)}</span>}
          <span className={`w-full max-w-[34px] rounded-t-[12px] transition-[height,filter] duration-300 group-hover:brightness-110 ${positive ? 'bg-gradient-to-t from-[#0aa879] to-[#55dfba]' : 'bg-gradient-to-t from-[#e55266] to-[#ff9a91]'}`} style={{ height: `${height}px` }} />
          <span className={`text-[11px] font-bold capitalize ${active === index ? 'text-[#326BFF]' : 'text-[#98a5b9]'}`}>{point.label}</span>
        </button>
      })}
    </div>
  </div>
}
