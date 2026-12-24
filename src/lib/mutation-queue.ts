export const MUTATION_QUEUE_KEY = 'br-profit-mutation-queue-v1'

function queueKey(userId: string) {
  return `${MUTATION_QUEUE_KEY}:${userId}`
}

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

export function loadMutationQueue(userId?: string): MutationOperation[] {
  if (!userId) return []
  const storage = getStorage()
  if (!storage) return []
  try {
    const raw = storage.getItem(queueKey(userId))
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed) || !parsed.every(isMutationOperation)) return []
    return parsed
  } catch {
    return []
  }
}

function saveMutationQueue(userId: string, queue: MutationOperation[]) {
  const storage = getStorage()
  if (!storage) return
  try { storage.setItem(queueKey(userId), JSON.stringify(queue)) } catch { /* Storage may be disabled or full. */ }
}

export function enqueueMutation(userId: string, kind: MutationKind, payload: Record<string, unknown>): MutationOperation {
  const operation: MutationOperation = {
    id: crypto.randomUUID(),
    kind,
    payload,
    createdAt: new Date().toISOString(),
    attempts: 0,
  }
  const queue = loadMutationQueue(userId)
  queue.push(operation)
  saveMutationQueue(userId, queue)
  return operation
}

export function removeMutation(userId: string, id: string) {
  saveMutationQueue(userId, loadMutationQueue(userId).filter(operation => operation.id !== id))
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

export async function retryMutationQueue(userId: string, execute: MutationExecutor): Promise<MutationQueueResult> {
  const queue = loadMutationQueue(userId)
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

  const latest = loadMutationQueue(userId)
  const replayedIds = new Set(queue.map(operation => operation.id))
  const newlyEnqueued = latest.filter(operation => !replayedIds.has(operation.id))
  saveMutationQueue(userId, [...pending, ...newlyEnqueued])
  return { applied, pending: pending.length + newlyEnqueued.length, conflicts, discarded }
}
