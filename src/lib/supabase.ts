import { createClient } from '@supabase/supabase-js'
import { createSupabaseProxyUrl } from './supabase-proxy'

const proxyUrl = process.env.NEXT_PUBLIC_SUPABASE_PROXY_URL
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
export const isSupabaseProxyEnabled = Boolean(proxyUrl)
if (!supabaseUrl || !key) throw new Error('Supabase configuration is missing: set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY')

const fetchWithTimeout: typeof fetch = (input, init) => {
  const controller = new AbortController()
  const upstreamSignal = init?.signal
  const abortFromUpstream = () => controller.abort(upstreamSignal?.reason)
  if (upstreamSignal?.aborted) abortFromUpstream()
  else upstreamSignal?.addEventListener('abort', abortFromUpstream, { once: true })
  const timer = setTimeout(() => controller.abort(new DOMException('Request timed out', 'TimeoutError')), 5_000)
  const target = proxyUrl ? createSupabaseProxyUrl(input instanceof Request ? input.url : input, proxyUrl, supabaseUrl) ?? input : input
  return fetch(target, { ...init, signal: controller.signal }).finally(() => {
    clearTimeout(timer)
    upstreamSignal?.removeEventListener('abort', abortFromUpstream)
  })
}

export const supabase = createClient(supabaseUrl, key, { global: { fetch: fetchWithTimeout } })
