import { afterEach, describe, expect, it, vi } from 'vitest'

process.env.SUPABASE_PROJECT_URL = 'https://project.supabase.co'
const { handler } = await import('../yandex-proxy/index.js')

describe('Yandex Supabase proxy', () => {
  afterEach(() => vi.restoreAllMocks())

  it('uses __proxy_path as the upstream path while preserving other query parameters', async () => {
    const upstreamResponse = new Response('ok', { status: 200 })
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(upstreamResponse)

    await handler({
      httpMethod: 'GET',
      path: '/function-id',
      queryStringParameters: {
        __proxy_path: '/rest/v1/shifts?select=*&order=started_at.desc',
        trace: 'keep-me',
      },
      headers: {},
    })

    expect(fetchMock).toHaveBeenCalledWith(
      'https://project.supabase.co/rest/v1/shifts?select=*&order=started_at.desc&trace=keep-me',
      expect.objectContaining({ method: 'GET' }),
    )
  })

  it('preserves repeated query parameters from rawQueryString', async () => {
    const upstreamResponse = new Response('ok', { status: 200 })
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(upstreamResponse)

    await handler({
      httpMethod: 'GET',
      path: '/function-id',
      rawQueryString: '__proxy_path=%2Frest%2Fv1%2Fshifts%3Fid%3Deq.1&tag=one&tag=two',
      queryStringParameters: { __proxy_path: '/rest/v1/shifts?id=eq.1', tag: 'two' },
      headers: {},
    })

    expect(fetchMock).toHaveBeenCalledWith(
      'https://project.supabase.co/rest/v1/shifts?id=eq.1&tag=one&tag=two',
      expect.objectContaining({ method: 'GET' }),
    )
  })
})
