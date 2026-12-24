import { beforeEach, describe, expect, it } from 'vitest'
import type { Session } from '@supabase/supabase-js'
import { MAX_SAVED_ACCOUNTS, normalizeLogin, readSavedAccounts, removeAccount, saveAccount, technicalEmail } from './account-auth'

const session = (token: string) => ({ access_token: token, refresh_token: `refresh-${token}`, expires_in: 3600, expires_at: 1700000000, token_type: 'bearer', user: { id: token, aud: 'authenticated', role: 'authenticated', email: `${token}@accounts.internal` } } as Session)

describe('account auth storage', () => {
  beforeEach(() => {
    const data = new Map<string, string>()
    Object.defineProperty(globalThis, 'window', { configurable: true, value: { localStorage: {
      clear: () => data.clear(),
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => data.set(key, value),
    } } })
  })

  it('normalizes login and creates deterministic technical email', () => {
    expect(normalizeLogin('  Player_One  ')).toBe('player_one')
    expect(technicalEmail('  Player_One  ')).toBe('player_one@accounts.internal')
  })

  it('deduplicates saved accounts by normalized login', () => {
    saveAccount('Player', session('one'))
    saveAccount(' player ', session('two'))
    expect(readSavedAccounts()).toHaveLength(1)
    expect(readSavedAccounts()[0].session.access_token).toBe('two')
  })

  it('keeps at most three newest saved accounts', () => {
    for (let i = 1; i <= 4; i += 1) saveAccount(`player${i}`, session(String(i)))
    expect(MAX_SAVED_ACCOUNTS).toBe(3)
    expect(readSavedAccounts().map(account => account.login)).toEqual(['player2', 'player3', 'player4'])
  })

  it('removes only the requested account', () => {
    saveAccount('one', session('one'))
    saveAccount('two', session('two'))
    expect(removeAccount(' ONE ').map(account => account.login)).toEqual(['two'])
  })
})
