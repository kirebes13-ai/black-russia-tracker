export function createSupabaseProxyUrl(input: string | URL, proxyUrl: string, supabaseUrl?: string): string | null {
  const requestUrl = new URL(input)
  if (supabaseUrl && requestUrl.origin !== new URL(supabaseUrl).origin) return null

  const proxy = new URL(proxyUrl)
  const path = `${requestUrl.pathname}${requestUrl.search}`
  return `${proxy.origin}${proxy.pathname}?__proxy_path=${encodeURIComponent(path)}`
}
