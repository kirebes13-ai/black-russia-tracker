export const MUTATION_QUEUE_KEY = 'br-profit-mutation-queue-v1'

export type MutationKind = 'startShift' | 'finishShift' | 'createResale' | 'sellResale' | 'deleteShift' | 'deleteResale' | 'saveGoal'

export type MutationOperation = {
  id: string
  kind: MutationKind
  payload: Record<string, unknown>
  createdAt: string
  attempts: number
}

export type MutationQueueResult = { applied: number; pending: number; conflicts: number; discarded: number }

type MutationExecutor = (operation: MutationOperation) => Promise<void>

const isRecord = (value: unknown): value is Record<string, unknown> => Boolean(value && typeof value === 'object')

function getStorage(): Storage | null {
  if (typeof window === 'undefined') return null
  try { return window.localStorage } catch { return null }
}

function isMutationOperation(value: unknown): value is MutationOperation {
  return isRecord(value)
    && typeof value.id === 'string'
    && typeof value.kind === 'string'
    && typeof value.payload === 'object'
    && value.payload !== null
    && typeof value.createdAt === 'string'
    && typeof value.attempts === 'number'
    && Number.isInteger(value.attempts)
    && value.attempts >= 0
}

export function loadMutationQueue(): MutationOperation[] {
  const storage = getStorage()
  if (!storage) return []
  try {
    const raw = storage.getItem(MUTATION_QUEUE_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed) || !parsed.every(isMutationOperation)) return []
    return parsed
  } catch {
    return []
  }
}

function saveMutationQueue(queue: MutationOperation[]) {
  const storage = getStorage()
  if (!storage) return
  try { storage.setItem(MUTATION_QUEUE_KEY, JSON.stringify(queue)) } catch { /* Storage may be disabled or full. */ }
}

export function enqueueMutation(kind: MutationKind, payload: Record<string, unknown>): MutationOperation {
  const operation: MutationOperation = {
    id: crypto.randomUUID(),
    kind,
    payload,
    createdAt: new Date().toISOString(),
    attempts: 0,
  }
  const queue = loadMutationQueue()
  queue.push(operation)
  saveMutationQueue(queue)
  return operation
}

export function removeMutation(id: string) {
  saveMutationQueue(loadMutationQueue().filter(operation => operation.id !== id))
}

export function isRetryableMutationError(error: unknown): boolean {
  if (error instanceof TypeError && /fetch|network|load failed/i.test(error.message)) return true
  if (!(error instanceof Error)) return false
  if (/abort|timeout|нет ответа от сервера|failed to fetch|network/i.test(error.message)) {
    const status = (error as Error & { status?: number }).status
    return !status || status >= 500
  }
  return false
}

export function isMutationConflict(error: unknown): boolean {
  if (!(error instanceof Error)) return false
  const code = (error as Error & { code?: string }).code
  return code === 'SHIFT_ALREADY_FINISHED'
    || code === 'RESALE_ALREADY_SOLD'
    || code === 'SHIFT_NOT_DELETED'
    || code === 'RESALE_NOT_DELETED'
    || /already finished|already sold|not deleted/i.test(error.message)
}

export async function retryMutationQueue(execute: MutationExecutor): Promise<MutationQueueResult> {
  const queue = loadMutationQueue()
  let applied = 0
  let conflicts = 0
  let discarded = 0
  const pending: MutationOperation[] = []

  for (const operation of queue) {
    try {
      await execute(operation)
      applied += 1
    } catch (error) {
      if (isMutationConflict(error) || !isRetryableMutationError(error)) {
        conflicts += 1
        discarded += 1
      } else pending.push({ ...operation, attempts: operation.attempts + 1 })
    }
  }

  const latest = loadMutationQueue()
  const replayedIds = new Set(queue.map(operation => operation.id))
  const newlyEnqueued = latest.filter(operation => !replayedIds.has(operation.id))
  saveMutationQueue([...pending, ...newlyEnqueued])
  return { applied, pending: pending.length + newlyEnqueued.length, conflicts, discarded }
}
