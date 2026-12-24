import { enqueueMutation, isRetryableMutationError, type MutationOperation } from './mutation-queue'
import { supabase } from './supabase'
import type { Goal, GoalCategory, JobType, Resale, Shift, TrackerData } from './types'

export const TRACKER_CACHE_KEY = 'br-profit-tracker-cache-v1'

function trackerCacheKey(userId?: string) {
  return userId ? `${TRACKER_CACHE_KEY}:${userId}` : TRACKER_CACHE_KEY
}
export const REQUEST_TIMEOUT_MS = 5_000
export const REQUEST_TIMEOUT_MESSAGE = 'Нет ответа от сервера (проверь сеть или VPN)'

export function loadErrorMessage(error: unknown) {
  return error instanceof Error && error.message ? error.message : 'Не удалось загрузить данные. Проверь SQL-схему и ключи Supabase.'
}

type AbortableQuery<T> = PromiseLike<T> & { abortSignal?: (signal: AbortSignal) => unknown }

export async function withRequestTimeout<T>(request: (signal: AbortSignal) => Promise<T>, timeoutMs = REQUEST_TIMEOUT_MS): Promise<T> {
  const controller = new AbortController()
  let timer: ReturnType<typeof setTimeout> | undefined
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      controller.abort()
      reject(new Error(REQUEST_TIMEOUT_MESSAGE))
    }, timeoutMs)
  })
  try {
    return await Promise.race([request(controller.signal), timeout])
  } finally {
    if (timer) clearTimeout(timer)
  }
}

async function requestQuery<T>(query: AbortableQuery<T>): Promise<T> {
  const result = await withRequestTimeout(signal => Promise.resolve(query.abortSignal ? query.abortSignal(signal) as PromiseLike<T> : query))
  const response = result as { error?: { message?: string; hint?: string; status?: number } | null }
  if (response.error?.status === 0 && /abort|timeout/i.test(`${response.error.message} ${response.error.hint}`)) {
    throw new Error(REQUEST_TIMEOUT_MESSAGE)
  }
  return result
}

const jobTypes = new Set(['ТК', 'Водолаз', 'Инкассатор', 'Стройка', 'Другое'])
const goalCategories = new Set(['Машина', 'Бизнес', 'Дом', 'Скин / Аксы', 'Другое'])
const isRecord = (value: unknown): value is Record<string, unknown> => Boolean(value && typeof value === 'object')
const isFiniteNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value)
const isNullableString = (value: unknown): value is string | null => value === null || typeof value === 'string'
const isNullableNumber = (value: unknown): value is number | null => value === null || isFiniteNumber(value)

function isCachedShift(value: unknown) {
  return isRecord(value) && typeof value.id === 'string' && typeof value.started_at === 'string' && isNullableString(value.ended_at) && isFiniteNumber(value.start_balance) && isNullableNumber(value.end_balance) && isNullableNumber(value.profit) && (value.job_type === null || (typeof value.job_type === 'string' && jobTypes.has(value.job_type))) && typeof value.created_at === 'string'
}

function isCachedResale(value: unknown) {
  return isRecord(value) && typeof value.id === 'string' && typeof value.item_name === 'string' && typeof value.bought_at === 'string' && isNullableString(value.sold_at) && isFiniteNumber(value.buy_price) && isNullableNumber(value.sell_price) && isNullableNumber(value.profit) && typeof value.created_at === 'string'
}

function isCachedGoal(value: unknown) {
  return isRecord(value) && typeof value.id === 'string' && typeof value.name === 'string' && typeof value.category === 'string' && goalCategories.has(value.category) && isFiniteNumber(value.initial_balance) && isFiniteNumber(value.target_amount) && isNullableString(value.deadline) && typeof value.created_at === 'string' && typeof value.updated_at === 'string'
}

export function readTrackerCache(raw: string | null): TrackerData | null {
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw)
    if (!isRecord(parsed) || !Array.isArray(parsed.shifts) || !parsed.shifts.every(isCachedShift) || !Array.isArray(parsed.resales) || !parsed.resales.every(isCachedResale) || !(parsed.goal === null || isCachedGoal(parsed.goal))) return null
    return parsed as TrackerData
  } catch {
    return null
  }
}

export function loadCachedTrackerData(userId?: string): TrackerData | null {
  if (typeof window === 'undefined' || !userId) return null
  try { return readTrackerCache(window.localStorage.getItem(trackerCacheKey(userId))) } catch { return null }
}

function cacheTrackerData(data: TrackerData, userId: string) {
  if (typeof window === 'undefined') return
  try { window.localStorage.setItem(trackerCacheKey(userId), JSON.stringify(data)) } catch { /* Storage may be disabled or full; network data remains available. */ }
}

export async function loadTrackerData(userId?: string): Promise<TrackerData> {
  const [{ data: shifts, error: se }, { data: resales, error: re }, { data: goal, error: ge }] = await Promise.all([
    requestQuery(supabase.from('shifts').select('*').order('started_at', { ascending: false })),
    requestQuery(supabase.from('resales').select('*').order('bought_at', { ascending: false })),
    requestQuery(supabase.from('goals').select('*').order('created_at', { ascending: true }).limit(1).maybeSingle()),
  ])
  if (se) throw se
  if (re) throw re
  if (ge) throw ge
  const result = { shifts: (shifts ?? []) as Shift[], resales: (resales ?? []) as Resale[], goal: (goal ?? null) as Goal | null }
  if (userId) cacheTrackerData(result, userId)
  return result
}

const PERSONAL_GOAL_ID = '00000000-0000-0000-0000-000000000001'

function newRecordId() {
  return crypto.randomUUID()
}

function queuedMutationError() {
  return new Error('Нет связи. Изменение сохранено в очередь и будет отправлено позже.')
}

async function withMutationQueue<T>(kind: MutationOperation['kind'], payload: Record<string, unknown>, action: () => Promise<T>): Promise<T> {
  try {
    return await action()
  } catch (error) {
    if (isRetryableMutationError(error)) {
      const { data } = await supabase.auth.getSession()
      if (data.session?.user.id) enqueueMutation(data.session.user.id, kind, payload)
      throw queuedMutationError()
    }
    throw error
  }
}

type StartShiftPayload = { id: string; startBalance: number; jobType: JobType | null; startedAt: string }
type CreateResalePayload = { id: string; itemName: string; buyPrice: number; boughtAt: string }
type FinishShiftPayload = { id: string; endBalance: number; endedAt: string }
type SellResalePayload = { id: string; sellPrice: number; soldAt: string }
type SaveGoalPayload = { name: string; category: GoalCategory; initialBalance: number; targetAmount: number; deadline: string | null }

async function startShiftNow(input: StartShiftPayload) {
  const { error } = await requestQuery(supabase.from('shifts').upsert({ id: input.id, start_balance: input.startBalance, job_type: input.jobType, started_at: input.startedAt }, { onConflict: 'id' }))
  if (error) throw error
}

async function createResaleNow(input: CreateResalePayload) {
  const { error } = await requestQuery(supabase.from('resales').upsert({ id: input.id, item_name: input.itemName, buy_price: input.buyPrice, bought_at: input.boughtAt }, { onConflict: 'id' }))
  if (error) throw error
}

async function finishShiftNow(input: FinishShiftPayload) {
  const { data, error } = await requestQuery(supabase.from('shifts').select('start_balance').eq('id', input.id).is('ended_at', null).single())
  if (error) throw error
  const { data: updated, error: updateError } = await requestQuery(supabase.from('shifts').update({ ended_at: input.endedAt, end_balance: input.endBalance, profit: input.endBalance - data.start_balance }).eq('id', input.id).is('ended_at', null).select('id').maybeSingle())
  if (updateError) throw updateError
  if (!updated) throw new Error('SHIFT_ALREADY_FINISHED')
}

async function sellResaleNow(input: SellResalePayload) {
  const { data, error } = await requestQuery(supabase.from('resales').select('buy_price').eq('id', input.id).is('sold_at', null).single())
  if (error) throw error
  const { data: updated, error: updateError } = await requestQuery(supabase.from('resales').update({ sold_at: input.soldAt, sell_price: input.sellPrice, profit: input.sellPrice - data.buy_price }).eq('id', input.id).is('sold_at', null).select('id').maybeSingle())
  if (updateError) throw updateError
  if (!updated) throw new Error('RESALE_ALREADY_SOLD')
}

async function deleteShiftNow(id: string) {
  const { data, error } = await requestQuery(supabase.from('shifts').delete().eq('id', id).not('ended_at', 'is', null).select('id').maybeSingle())
  if (error) throw error
  if (!data) throw new Error('SHIFT_NOT_DELETED')
}

async function deleteResaleNow(id: string) {
  const { data, error } = await requestQuery(supabase.from('resales').delete().eq('id', id).not('sold_at', 'is', null).select('id').maybeSingle())
  if (error) throw error
  if (!data) throw new Error('RESALE_NOT_DELETED')
}

async function saveGoalNow(input: SaveGoalPayload): Promise<Goal> {
  const { data: existing, error: readError } = await requestQuery(supabase.from('goals').select('id').order('created_at', { ascending: true }).limit(1).maybeSingle())
  if (readError) throw readError
  const values = { name: input.name.trim(), category: input.category, initial_balance: Math.round(input.initialBalance), target_amount: Math.round(input.targetAmount), deadline: input.deadline }
  const query = existing
    ? supabase.from('goals').update(values).eq('id', existing.id).select('*').single()
    : supabase.from('goals').insert({ id: PERSONAL_GOAL_ID, ...values }).select('*').single()
  const { data, error } = await requestQuery(query)
  if (error) throw error
  return data as Goal
}

export async function replayMutation(operation: MutationOperation): Promise<void> {
  const payload = operation.payload
  switch (operation.kind) {
    case 'startShift': return startShiftNow(payload as unknown as StartShiftPayload)
    case 'finishShift': return finishShiftNow(payload as unknown as FinishShiftPayload)
    case 'createResale': return createResaleNow(payload as unknown as CreateResalePayload)
    case 'sellResale': return sellResaleNow(payload as unknown as SellResalePayload)
    case 'deleteShift': return deleteShiftNow(String(payload.id))
    case 'deleteResale': return deleteResaleNow(String(payload.id))
    case 'saveGoal': await saveGoalNow(payload as unknown as SaveGoalPayload); return
    default: throw new Error('UNKNOWN_MUTATION_KIND')
  }
}

export async function saveGoal(input: SaveGoalPayload): Promise<Goal> {
  return withMutationQueue('saveGoal', input, () => saveGoalNow(input))
}

export async function startShift(input: { id?: string; startBalance: number; jobType: JobType | null }) {
  const id = input.id ?? newRecordId()
  const payload: StartShiftPayload = { id, startBalance: input.startBalance, jobType: input.jobType, startedAt: new Date().toISOString() }
  return withMutationQueue('startShift', payload, () => startShiftNow(payload))
}

export async function finishShift(id: string, endBalance: number) {
  const payload: FinishShiftPayload = { id, endBalance, endedAt: new Date().toISOString() }
  return withMutationQueue('finishShift', payload, () => finishShiftNow(payload))
}

export async function createResale(input: { id?: string; itemName: string; buyPrice: number }) {
  const id = input.id ?? newRecordId()
  const payload: CreateResalePayload = { id, itemName: input.itemName, buyPrice: input.buyPrice, boughtAt: new Date().toISOString() }
  return withMutationQueue('createResale', payload, () => createResaleNow(payload))
}

export async function sellResale(id: string, sellPrice: number) {
  const payload: SellResalePayload = { id, sellPrice, soldAt: new Date().toISOString() }
  return withMutationQueue('sellResale', payload, () => sellResaleNow(payload))
}

export async function deleteShift(id: string) {
  return withMutationQueue('deleteShift', { id }, () => deleteShiftNow(id))
}

export async function deleteResale(id: string) {
  return withMutationQueue('deleteResale', { id }, () => deleteResaleNow(id))
}
