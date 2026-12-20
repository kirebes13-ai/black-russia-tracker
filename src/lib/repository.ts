import { supabase } from './supabase'
import type { Goal, JobType, Resale, Shift, TrackerData } from './types'

export async function loadTrackerData(): Promise<TrackerData> {
  const [{ data: shifts, error: se }, { data: resales, error: re }, { data: goal, error: ge }] = await Promise.all([
    supabase.from('shifts').select('*').order('started_at', { ascending: false }),
    supabase.from('resales').select('*').order('bought_at', { ascending: false }),
    supabase.from('goals').select('*').order('created_at', { ascending: true }).limit(1).maybeSingle(),
  ])
  if (se) throw se
  if (re) throw re
  if (ge) throw ge
  return { shifts: (shifts ?? []) as Shift[], resales: (resales ?? []) as Resale[], goal: (goal ?? null) as Goal | null }
}

const PERSONAL_GOAL_ID = '00000000-0000-0000-0000-000000000001'

export async function saveGoal(input: { name: string; targetAmount: number }): Promise<Goal> {
  const { data: existing, error: readError } = await supabase.from('goals').select('id').order('created_at', { ascending: true }).limit(1).maybeSingle()
  if (readError) throw readError
  const values = { name: input.name.trim(), target_amount: Math.round(input.targetAmount) }
  const query = existing
    ? supabase.from('goals').update(values).eq('id', existing.id).select('*').single()
    : supabase.from('goals').insert({ id: PERSONAL_GOAL_ID, ...values }).select('*').single()
  const { data, error } = await query
  if (error) throw error
  return data as Goal
}

export async function startShift(input: { startBalance: number; jobType: JobType | null }) {
  const { error } = await supabase.from('shifts').insert({ start_balance: input.startBalance, job_type: input.jobType, started_at: new Date().toISOString() })
  if (error) throw error
}

export async function finishShift(id: string, endBalance: number) {
  const { data, error } = await supabase.from('shifts').select('start_balance').eq('id', id).is('ended_at', null).single()
  if (error) throw error
  const { data: updated, error: updateError } = await supabase.from('shifts').update({ ended_at: new Date().toISOString(), end_balance: endBalance, profit: endBalance - data.start_balance }).eq('id', id).is('ended_at', null).select('id').maybeSingle()
  if (updateError) throw updateError
  if (!updated) throw new Error('SHIFT_ALREADY_FINISHED')
}

export async function createResale(input: { itemName: string; buyPrice: number }) {
  const { error } = await supabase.from('resales').insert({ item_name: input.itemName, buy_price: input.buyPrice, bought_at: new Date().toISOString() })
  if (error) throw error
}

export async function sellResale(id: string, sellPrice: number) {
  const { data, error } = await supabase.from('resales').select('buy_price').eq('id', id).is('sold_at', null).single()
  if (error) throw error
  const { data: updated, error: updateError } = await supabase.from('resales').update({ sold_at: new Date().toISOString(), sell_price: sellPrice, profit: sellPrice - data.buy_price }).eq('id', id).is('sold_at', null).select('id').maybeSingle()
  if (updateError) throw updateError
  if (!updated) throw new Error('RESALE_ALREADY_SOLD')
}

export async function deleteShift(id: string) {
  const { data, error } = await supabase.from('shifts').delete().eq('id', id).not('ended_at', 'is', null).select('id').maybeSingle()
  if (error) throw error
  if (!data) throw new Error('SHIFT_NOT_DELETED')
}

export async function deleteResale(id: string) {
  const { data, error } = await supabase.from('resales').delete().eq('id', id).not('sold_at', 'is', null).select('id').maybeSingle()
  if (error) throw error
  if (!data) throw new Error('RESALE_NOT_DELETED')
}
