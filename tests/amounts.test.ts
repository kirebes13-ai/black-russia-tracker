import { describe, expect, it } from 'vitest'
import { formatSignedRubles, parseGameAmount } from '@/lib/amounts'
describe('game amounts', () => {
  it('parses thousands and millions', () => { expect(parseGameAmount('45к')).toBe(45000); expect(parseGameAmount('1.5кк')).toBe(1500000) })
  it('parses comma decimals and rejects empty input', () => { expect(parseGameAmount(' 1,5 кк ')).toBe(1500000); expect(parseGameAmount('')).toBeNull(); expect(parseGameAmount('abc')).toBeNull() })
  it('formats signed results', () => { expect(formatSignedRubles(45000)).toContain('+45'); expect(formatSignedRubles(-15000)).toContain('-15'); expect(formatSignedRubles(0)).not.toContain('+') })
})

it('rejects negative balance and price input', () => {
  expect(parseGameAmount('-1к')).toBeNull()
})
