export function parseGameAmount(value: string): number | null {
  const normalized = value.trim().toLowerCase().replace(/\s/g, '').replace(',', '.')
  if (!normalized || normalized.startsWith('-')) return null
  const match = normalized.match(/^(\d+(?:\.\d+)?)(кк|к)?$/)
  if (!match) return null
  const base = Number(match[1])
  if (!Number.isFinite(base)) return null
  const multiplier = match[2] === 'кк' ? 1_000_000 : match[2] === 'к' ? 1_000 : 1
  return Math.round(base * multiplier)
}
export function formatRubles(value: number): string { return `${Math.round(value).toLocaleString('ru-RU')} ₽` }
export function formatSignedRubles(value: number): string { return `${value > 0 ? '+' : ''}${formatRubles(value)}` }
export function resultTone(value: number): 'positive' | 'negative' | 'neutral' { return value > 0 ? 'positive' : value < 0 ? 'negative' : 'neutral' }
