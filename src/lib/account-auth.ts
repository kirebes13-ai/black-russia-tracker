'use client'

import type { Session } from '@supabase/supabase-js'

export const MAX_SAVED_ACCOUNTS = 3
const SAVED_ACCOUNTS_KEY = 'br-profit-saved-accounts-v1'

type SavedSession = Pick<Session, 'access_token' | 'refresh_token' | 'expires_in' | 'expires_at' | 'token_type'>
export type SavedAccount = { login: string; session: SavedSession }

export function normalizeLogin(login: string) {
  const normalized = login.trim().toLowerCase()
  if (!/^[a-z0-9_]{3,32}$/.test(normalized)) throw new Error('Логин: 3–32 символа, только латинские буквы, цифры и _')
  return normalized
}

export function technicalEmail(login: string) {
  return `${normalizeLogin(login)}@accounts.internal`
}

function storage() {
  if (typeof window === 'undefined') return null
  try { return window.localStorage } catch { return null }
}

export function readSavedAccounts(): SavedAccount[] {
  const store = storage()
  if (!store) return []
  try {
    const parsed: unknown = JSON.parse(store.getItem(SAVED_ACCOUNTS_KEY) ?? '[]')
    if (!Array.isArray(parsed)) return []
    return parsed.filter((account): account is SavedAccount => Boolean(account && typeof account === 'object' && typeof account.login === 'string' && account.session && typeof account.session === 'object'))
  } catch { return [] }
}

function writeSavedAccounts(accounts: SavedAccount[]) {
  const store = storage()
  if (!store) return
  try { store.setItem(SAVED_ACCOUNTS_KEY, JSON.stringify(accounts.slice(-MAX_SAVED_ACCOUNTS))) } catch { /* Storage may be disabled or full. */ }
}

export function saveAccount(login: string, session: Session): SavedAccount[] {
  const normalized = normalizeLogin(login)
  const account: SavedAccount = {
    login: normalized,
    session: {
      access_token: session.access_token,
      refresh_token: session.refresh_token,
      expires_in: session.expires_in,
      expires_at: session.expires_at,
      token_type: session.token_type,
    },
  }
  const accounts = [...readSavedAccounts().filter(item => item.login !== normalized), account].slice(-MAX_SAVED_ACCOUNTS)
  writeSavedAccounts(accounts)
  return accounts
}

export function removeAccount(login: string) {
  const normalized = normalizeLogin(login)
  const accounts = readSavedAccounts().filter(account => account.login !== normalized)
  writeSavedAccounts(accounts)
  return accounts
}
