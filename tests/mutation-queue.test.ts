import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  enqueueMutation,
  isRetryableMutationError,
  loadMutationQueue,
  retryMutationQueue,
  type MutationOperation,
} from '@/lib/mutation-queue'

const storage = new Map<string, string>()
const localStorage = {
  getItem: (key: string) => storage.get(key) ?? null,
  setItem: (key: string, value: string) => storage.set(key, value),
  removeItem: (key: string) => storage.delete(key),
}

describe('durable mutation queue', () => {
  afterEach(() => {
    storage.clear()
    vi.unstubAllGlobals()
  })

  it('persists an offline operation and restores it in a new queue read', () => {
    vi.stubGlobal('window', { localStorage })
    const operation = enqueueMutation('startShift', { id: 'shift-1', startBalance: 1000, jobType: null })
    expect(loadMutationQueue()).toEqual([operation])
    expect(loadMutationQueue()[0].payload).toEqual({ id: 'shift-1', startBalance: 1000, jobType: null })
  })

  it('retries the same operation with its original UUID and removes it on success', async () => {
    vi.stubGlobal('window', { localStorage })
    enqueueMutation('startShift', { id: 'shift-1', startBalance: 1000, jobType: null })
    const execute = vi.fn(async (operation: MutationOperation) => {
      expect(operation.payload).toMatchObject({ id: 'shift-1' })
    })
    await expect(retryMutationQueue(execute)).resolves.toEqual({ applied: 1, pending: 0, conflicts: 0, discarded: 0 })
    expect(execute).toHaveBeenCalledTimes(1)
    expect(loadMutationQueue()).toEqual([])
  })

  it('keeps network failures and drops permanent conflicts', async () => {
    vi.stubGlobal('window', { localStorage })
    enqueueMutation('startShift', { id: 'shift-1', startBalance: 1000, jobType: null })
    enqueueMutation('finishShift', { id: 'shift-2', endBalance: 1200 })
    const execute = vi.fn(async (operation: MutationOperation) => {
      if (operation.kind === 'startShift') throw new Error('Failed to fetch')
      throw Object.assign(new Error('SHIFT_ALREADY_FINISHED'), { code: 'SHIFT_ALREADY_FINISHED' })
    })
    await expect(retryMutationQueue(execute)).resolves.toEqual({ applied: 0, pending: 1, conflicts: 1, discarded: 1 })
    expect(loadMutationQueue().map(item => item.kind)).toEqual(['startShift'])
    expect(loadMutationQueue()[0].attempts).toBe(1)
  })

  it('preserves a mutation enqueued while replay is in flight', async () => {
    vi.stubGlobal('window', { localStorage })
    enqueueMutation('startShift', { id: 'shift-1', startBalance: 1000, jobType: null })
    let release!: () => void
    const execute = vi.fn(async () => new Promise<void>(resolve => { release = resolve }))
    const replay = retryMutationQueue(execute)
    await Promise.resolve()
    enqueueMutation('createResale', { id: 'resale-1', itemName: 'Item', buyPrice: 500 })
    release()
    await replay
    expect(loadMutationQueue().map(item => item.kind)).toEqual(['createResale'])
  })

  it('reports permanent queued failures as discarded mutations', async () => {
    vi.stubGlobal('window', { localStorage })
    enqueueMutation('saveGoal', { name: 'Goal' })
    await expect(retryMutationQueue(async () => { throw new Error('permission denied') }))
      .resolves.toMatchObject({ applied: 0, pending: 0, conflicts: 1, discarded: 1 })
  })

  it('does not classify permission and validation errors as retryable', () => {
    expect(isRetryableMutationError(Object.assign(new Error('new row violates row-level security policy'), { status: 403 }))).toBe(false)
    expect(isRetryableMutationError(Object.assign(new Error('duplicate key value violates unique constraint'), { code: '23505' }))).toBe(false)
    expect(isRetryableMutationError(new TypeError('Failed to fetch'))).toBe(true)
    expect(isRetryableMutationError(new Error('Нет ответа от сервера (проверь сеть или VPN)'))).toBe(true)
  })

  it('discards malformed stored queue data', () => {
    vi.stubGlobal('window', { localStorage })
    storage.set('br-profit-mutation-queue-v1', '{broken')
    expect(loadMutationQueue()).toEqual([])
  })
})
