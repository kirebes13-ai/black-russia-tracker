import { describe, expect, it } from 'vitest'
import { formatAmountInput, parseGameAmount, parseSignedGameAmount } from '@/lib/amounts'

describe('amount input formatting', () => {
  it('groups plain integer digits by thousands', () => {
    expect(formatAmountInput('267354')).toBe('267 354')
    expect(formatAmountInput('1212121')).toBe('1 212 121')
    expect(formatAmountInput('12121212')).toBe('12 121 212')
    expect(formatAmountInput('15000000')).toBe('15 000 000')
  })

  it('regroups digits when the input already contains grouping spaces', () => {
    expect(formatAmountInput('1 23456')).toBe('123 456')
    expect(formatAmountInput('12 3456')).toBe('123 456')
    expect(formatAmountInput('123 456')).toBe('123 456')
  })

  it('preserves shorthand and partial decimals while typing', () => {
    expect(formatAmountInput('45к')).toBe('45к')
    expect(formatAmountInput('1.5кк')).toBe('1.5кк')
    expect(formatAmountInput('1.')).toBe('1.')
    expect(parseGameAmount('1.5кк')).toBe(1_500_000)
  })

  it('parses positive and negative shorthand profit', () => {
    expect(parseSignedGameAmount('120к')).toBe(120_000)
    expect(parseSignedGameAmount('-30к')).toBe(-30_000)
    expect(parseSignedGameAmount('-1 250 000')).toBe(-1_250_000)
    expect(formatAmountInput('-267354')).toBe('-267 354')
    expect(parseSignedGameAmount('bad')).toBeNull()
  })
})
