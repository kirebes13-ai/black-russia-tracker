'use client'

import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { LoaderCircle, LogIn, UserCircle, X } from 'lucide-react'
import { seedInitialData } from '@/lib/account-seed'
import { normalizeLogin, readSavedAccounts, removeAccount, saveAccount, technicalEmail, type SavedAccount } from '@/lib/account-auth'
import { supabase } from '@/lib/supabase'

const AccountContext = createContext<{
  accounts: SavedAccount[]
  activeLogin: string
  activeUserId: string
  switchAccount: (login: string) => Promise<void>
  addAccount: () => void
  signOut: () => Promise<void>
} | null>(null)

export function useAccount() {
  const context = useContext(AccountContext)
  if (!context) throw new Error('useAccount must be used inside AuthGate')
  return context
}

function authErrorMessage(message: string) {
  if (/already registered|already exists|user already/i.test(message)) return 'Такой логин уже зарегистрирован. Войдите с этим логином.'
  if (/invalid login credentials/i.test(message)) return 'Неверный логин или пароль.'
  if (/password should be at least/i.test(message)) return 'Пароль должен содержать минимум 6 символов.'
  return message || 'Не удалось выполнить вход.'
}

export function AuthGate({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true)
  const [session, setSessionState] = useState<Awaited<ReturnType<typeof supabase.auth.getSession>>['data']['session']>(null)
  const [accounts, setAccounts] = useState<SavedAccount[]>([])
  const [login, setLogin] = useState('')
  const [password, setPassword] = useState('')
  const [formMode, setFormMode] = useState<'login' | 'add'>('login')
  const [addingAccount, setAddingAccount] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const completeSession = async (nextSession: NonNullable<typeof session>, accountLogin: string) => {
    setSessionState(nextSession)
    setAccounts(saveAccount(accountLogin, nextSession))
    try { await seedInitialData(supabase, nextSession.user.id, accountLogin) } catch (cause) { setError(cause instanceof Error ? `Не удалось импортировать стартовые данные: ${cause.message}` : 'Не удалось импортировать стартовые данные.') }
    setLoading(false)
  }

  useEffect(() => {
    let active = true
    const restore = async () => {
      const stored = readSavedAccounts()
      setAccounts(stored)
      const { data, error: sessionError } = await supabase.auth.getSession()
      if (!active) return
      if (sessionError) setError(authErrorMessage(sessionError.message))
      if (data.session) {
        const sessionLogin = data.session.user.email?.endsWith('@accounts.internal') ? data.session.user.email.split('@')[0] : ''
        if (sessionLogin) await completeSession(data.session, sessionLogin)
        else { await supabase.auth.signOut(); setSessionState(null); setLoading(false); setError('Сессия использует неподдерживаемый тип входа. Войдите через логин и пароль.') }
      } else {
        setLoading(false)
      }
    }
    void restore()
    const { data: listener } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!active || event === 'INITIAL_SESSION') return
      if (event === 'SIGNED_OUT') {
        setSessionState(null)
        setLoading(false)
        return
      }
      if (nextSession) {
        const sessionLogin = nextSession.user.email?.endsWith('@accounts.internal') ? nextSession.user.email.split('@')[0] : ''
        if (sessionLogin) void completeSession(nextSession, sessionLogin)
      }
    })
    return () => { active = false; listener.subscription.unsubscribe() }
  }, [])

  async function submit(mode: 'login' | 'register') {
    setError('')
    let normalized: string
    try { normalized = normalizeLogin(login) } catch (cause) { setError(cause instanceof Error ? cause.message : 'Некорректный логин.'); return }
    if (password.length < 6) { setError('Пароль должен содержать минимум 6 символов.'); return }
    setBusy(true)
    const result = mode === 'register'
      ? await supabase.auth.signUp({ email: technicalEmail(normalized), password })
      : await supabase.auth.signInWithPassword({ email: technicalEmail(normalized), password })
    setBusy(false)
    if (result.error) { setError(authErrorMessage(result.error.message)); return }
    if (!result.data.session) { setError('Аккаунт создан. Войдите с этим логином и паролем.'); return }
    setLogin(normalized)
    setPassword('')
    setAddingAccount(false)
    await completeSession(result.data.session, normalized)
  }

  async function switchAccount(accountLogin: string) {
    const account = accounts.find(item => item.login === accountLogin)
    if (!account) return
    setBusy(true)
    const { data, error: sessionError } = await supabase.auth.setSession({ access_token: account.session.access_token, refresh_token: account.session.refresh_token })
    setBusy(false)
    if (sessionError || !data.session) { setError(authErrorMessage(sessionError?.message ?? 'Не удалось переключить аккаунт.')); setAccounts(removeAccount(accountLogin)); return }
    await completeSession(data.session, accountLogin)
  }

  async function signOut() {
    const activeLogin = session?.user.email?.split('@')[0]
    if (activeLogin) setAccounts(removeAccount(activeLogin))
    await supabase.auth.signOut()
    setSessionState(null)
    setFormMode('login')
  }

  const context = useMemo(() => ({
    accounts,
    activeLogin: session?.user.email?.split('@')[0] ?? '',
    activeUserId: session?.user.id ?? '',
    switchAccount,
    addAccount: () => { setAddingAccount(true); setFormMode('add'); setLogin(''); setPassword(''); setError('') },
    signOut,
  }), [accounts, session])

  if (loading) return <div className="flex min-h-screen items-center justify-center bg-[#090B0E]"><LoaderCircle className="animate-spin text-[#D8A85F]" size={30}/></div>
  if (session && !addingAccount) return <AccountContext.Provider value={context}>{children}</AccountContext.Provider>

  return <>
    {session && <button type="button" aria-label="Закрыть форму добавления аккаунта" onClick={() => setAddingAccount(false)} className="fixed right-5 top-5 z-10 rounded-full border border-white/10 p-2 text-[#AFA58F] hover:bg-white/10"><X size={18}/></button>}
    <main className="flex min-h-screen items-center justify-center bg-[#090B0E] px-5 text-[#F2EBDD]"><section className="w-full max-w-md rounded-[26px] border border-white/10 bg-[#15191B] p-8 text-center shadow-2xl"><div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#D8A85F]/10 text-[#D8A85F]"><LogIn size={27}/></div><h1 className="text-2xl font-extrabold">BR Profit</h1><p className="mt-3 text-sm leading-6 text-[#AFA58F]">Войдите или создайте аккаунт, чтобы открыть свои смены, перепродажи и цель.</p><div className="mt-7 space-y-3 text-left"><label className="block text-sm font-bold">Логин<input value={login} onChange={event => setLogin(event.target.value)} autoComplete="username" className="mt-1.5 w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 outline-none focus:border-[#D8A85F]" /></label><label className="block text-sm font-bold">Пароль<input type="password" value={password} onChange={event => setPassword(event.target.value)} autoComplete={formMode === 'add' ? 'new-password' : 'current-password'} className="mt-1.5 w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 outline-none focus:border-[#D8A85F]" /></label></div><div className="mt-5 grid grid-cols-2 gap-3"><button type="button" disabled={busy} onClick={() => void submit('login')} className="rounded-xl bg-[#D8A85F] px-4 py-3 font-extrabold text-[#17120B] disabled:opacity-50">Войти</button><button type="button" disabled={busy} onClick={() => void submit('register')} className="rounded-xl border border-[#D8A85F]/50 px-4 py-3 font-extrabold text-[#D8A85F] disabled:opacity-50">Создать аккаунт</button></div>{formMode === 'add' && <button type="button" onClick={() => setFormMode('login')} className="mt-4 text-sm text-[#AFA58F]">Отмена</button>}{error && <p className="mt-4 text-sm text-[#FF8A83]">{error}</p>}</section></main></>
}
