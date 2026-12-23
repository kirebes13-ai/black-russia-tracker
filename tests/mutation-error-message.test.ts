import { describe, expect, it } from 'vitest'
import { mutationErrorMessage } from '@/components/goal-editor'

describe('mutation error presentation', () => {
  it('preserves the queue message so users know the save will be retried', () => {
    expect(mutationErrorMessage(new Error('Нет связи. Изменение сохранено в очередь и будет отправлено позже.')))
      .toBe('Нет связи. Изменение сохранено в очередь и будет отправлено позже.')
  })

  it('uses a useful fallback for unknown failures', () => {
    expect(mutationErrorMessage('failure')).toBe('Не удалось сохранить цель')
  })
})
