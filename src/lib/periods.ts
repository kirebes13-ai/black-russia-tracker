import type { Resale, Shift } from './types'

export type DailyProfit = { date: string; label: string; value: number }
const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
const localDateKey = (date: Date) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}
export function isToday(iso: string, now = new Date()) { return startOfDay(new Date(iso)) === startOfDay(now) }
export function isThisWeek(iso: string, now = new Date()) { const day = now.getDay() || 7; const start = new Date(now); start.setHours(0,0,0,0); start.setDate(now.getDate() - day + 1); const end = new Date(start); end.setDate(start.getDate() + 7); const time = new Date(iso).getTime(); return time >= start.getTime() && time < end.getTime() }
export function completedProfit(shifts: Shift[], resales: Resale[], predicate: (iso: string) => boolean) { return shifts.reduce((sum, s) => sum + (s.profit && predicate(s.ended_at ?? s.started_at) ? s.profit : 0), 0) + resales.reduce((sum, r) => sum + (r.profit && predicate(r.sold_at ?? r.bought_at) ? r.profit : 0), 0) }
export function averageDailyProfit(shifts: Shift[], resales: Resale[]) { const dates = new Set<string>(); [...shifts.filter(s => s.ended_at && s.profit !== null), ...resales.filter(r => r.sold_at && r.profit !== null)].forEach(item => { const iso = ('ended_at' in item ? item.ended_at : item.sold_at)!; dates.add(new Date(iso).toLocaleDateString('ru-RU')) }); const total = shifts.reduce((n,s) => n + (s.profit ?? 0), 0) + resales.reduce((n,r) => n + (r.profit ?? 0), 0); return dates.size ? total / dates.size : 0 }
export function averageHourlyProfit(shifts: Shift[]) { const done = shifts.filter(s => s.ended_at && s.profit !== null); const hours = done.reduce((n,s) => n + Math.max(0, (new Date(s.ended_at!).getTime() - new Date(s.started_at).getTime()) / 3600000), 0); return hours ? done.reduce((n,s) => n + (s.profit ?? 0), 0) / hours : 0 }

export function hourlyProfitStats(shifts: Shift[], jobType: Shift['job_type'] | 'Все') {
  const done = shifts.filter(s => s.ended_at && s.profit !== null && (jobType === 'Все' || s.job_type === jobType))
  const hours = done.reduce((total, shift) => total + Math.max(0, (new Date(shift.ended_at!).getTime() - new Date(shift.started_at).getTime()) / 3_600_000), 0)
  const valid = done.filter(s => new Date(s.ended_at!).getTime() > new Date(s.started_at).getTime())
  const validHours = valid.reduce((total, shift) => total + (new Date(shift.ended_at!).getTime() - new Date(shift.started_at).getTime()) / 3_600_000, 0)
  return { average: validHours ? valid.reduce((total, shift) => total + (shift.profit ?? 0), 0) / validHours : 0, count: valid.length }
}

export function sevenDayProfits(shifts: Shift[], resales: Resale[], now = new Date()): DailyProfit[] {
  const points: DailyProfit[] = []
  for (let offset = 6; offset >= 0; offset--) {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset)
    const key = localDateKey(date)
    const value = completedProfit(shifts, resales, iso => localDateKey(new Date(iso)) === key)
    points.push({ date: key, label: date.toLocaleDateString('ru-RU', { weekday: 'short' }).replace('.', ''), value })
  }
  return points
}

export function goalProgressAmount(initialBalance: number, netProfit: number) {
  return Math.max(0, initialBalance + netProfit)
}

export function goalDailyPace(currentAmount: number, targetAmount: number, deadline: string | null, now = new Date()): { remaining: number; daysLeft: number | null; perDay: number | null } {
  const remaining = Math.max(0, targetAmount - currentAmount)
  if (!deadline) return { remaining, daysLeft: null, perDay: null }
  const [year, month, day] = deadline.split('-').map(Number)
  const deadlineDate = new Date(year, month - 1, day)
  const todayDate = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const calendarDays = Math.ceil((deadlineDate.getTime() - todayDate.getTime()) / 86_400_000)
  if (calendarDays < 0) return { remaining, daysLeft: calendarDays, perDay: null }
  const daysLeft = Math.max(1, calendarDays)
  return { remaining, daysLeft, perDay: Math.ceil(remaining / daysLeft) }
}

export function clampGoalProgress(earned: number, target: number) {
  if (target <= 0) return 0
  return Math.min(100, Math.max(0, (earned / target) * 100))
}
