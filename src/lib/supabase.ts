import { createClient } from '@supabase/supabase-js'
const proxyUrl = process.env.NEXT_PUBLIC_SUPABASE_PROXY_URL
const url = proxyUrl || process.env.NEXT_PUBLIC_SUPABASE_URL
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
export const isSupabaseProxyEnabled = Boolean(proxyUrl)
if (!url || !key) throw new Error('Supabase configuration is missing: set NEXT_PUBLIC_SUPABASE_URL (or NEXT_PUBLIC_SUPABASE_PROXY_URL) and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY')

const fetchWithTimeout: typeof fetch = (input, init) => {
  const controller = new AbortController()
  const upstreamSignal = init?.signal
  const abortFromUpstream = () => controller.abort(upstreamSignal?.reason)
  if (upstreamSignal?.aborted) abortFromUpstream()
  else upstreamSignal?.addEventListener('abort', abortFromUpstream, { once: true })
  const timer = setTimeout(() => controller.abort(new DOMException('Request timed out', 'TimeoutError')), 5_000)
  return fetch(input, { ...init, signal: controller.signal }).finally(() => {
    clearTimeout(timer)
    upstreamSignal?.removeEventListener('abort', abortFromUpstream)
  })
}

export const supabase = createClient(url, key, { global: { fetch: fetchWithTimeout } })
