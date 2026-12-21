import { describe, expect, it } from 'vitest'
import { createSupabaseProxyUrl } from '@/lib/supabase-proxy'

describe('Supabase proxy URL', () => {
  it('keeps the proxy at its base URL and encodes the upstream path and query', () => {
    expect(createSupabaseProxyUrl(
      'https://project.supabase.co/rest/v1/shifts?select=*&order=started_at.desc',
      'https://functions.yandexcloud.net/d4e123',
    )).toBe('https://functions.yandexcloud.net/d4e123?__proxy_path=%2Frest%2Fv1%2Fshifts%3Fselect%3D*%26order%3Dstarted_at.desc')
  })

  it('does not rewrite requests to other origins', () => {
    expect(createSupabaseProxyUrl('https://example.com/health', 'https://functions.yandexcloud.net/d4e123', 'https://project.supabase.co')).toBeNull()
  })
})
