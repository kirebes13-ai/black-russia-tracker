'use strict'

const projectUrl = process.env.SUPABASE_PROJECT_URL
if (!projectUrl) throw new Error('SUPABASE_PROJECT_URL must be configured for the proxy')
const parsedProjectUrl = new URL(projectUrl)
if (parsedProjectUrl.protocol !== 'https:' || !parsedProjectUrl.hostname.endsWith('.supabase.co') || parsedProjectUrl.pathname !== '/' || parsedProjectUrl.search || parsedProjectUrl.hash) {
  throw new Error('SUPABASE_PROJECT_URL must be an HTTPS Supabase project origin')
}
const UPSTREAM = parsedProjectUrl.origin
const TIMEOUT_MS = 5_000
const CORS_HEADERS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
  'access-control-allow-headers': 'apikey, authorization, content-type, x-client-info, prefer, accept, accept-profile, content-profile, range, x-upsert',
  'access-control-max-age': '86400',
}
const HOP_BY_HOP = new Set(['host', 'connection', 'content-length', 'transfer-encoding', 'keep-alive', 'proxy-authenticate', 'proxy-authorization', 'te', 'trailer', 'upgrade'])

function response(statusCode, body = '', headers = {}) {
  return { statusCode, isBase64Encoded: false, headers: { ...CORS_HEADERS, ...headers }, body }
}

exports.handler = async function handler(event) {
  const method = event.httpMethod || event.requestContext?.httpMethod || 'GET'
  if (method === 'OPTIONS') return response(204)

  const rawParams = event.rawQueryString ? new URLSearchParams(event.rawQueryString) : null
  const params = rawParams || new URLSearchParams()
  if (!rawParams) {
    for (const [key, value] of Object.entries(event.queryStringParameters || {})) {
      if (key !== '__proxy_path' && value !== undefined && value !== null) params.set(key, String(value))
    }
  }
  const proxyPath = rawParams?.get('__proxy_path') || event.queryStringParameters?.__proxy_path
  if (rawParams) {
    rawParams.delete('__proxy_path')
  }
  const path = String(proxyPath || event.path || event.url || '/').replace(/^\/+/, '')
  const target = new URL(`/${path}`, `${UPSTREAM.replace(/\/$/, '')}/`)
  for (const [key, value] of params) target.searchParams.append(key, value)
  const upstreamUrl = target.toString()
  const headers = new Headers()
  for (const [key, value] of Object.entries(event.headers || {})) {
    const lower = key.toLowerCase()
    if (!HOP_BY_HOP.has(lower) && value !== undefined && value !== null) headers.set(key, String(value))
  }
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)
  try {
    const upstream = await fetch(upstreamUrl, {
      method,
      headers,
      body: ['GET', 'HEAD'].includes(method) ? undefined : event.isBase64Encoded ? Buffer.from(event.body || '', 'base64') : event.body || undefined,
      signal: controller.signal,
      redirect: 'manual',
    })
    const outputHeaders = {}
    for (const [key, value] of upstream.headers.entries()) {
      if (!HOP_BY_HOP.has(key.toLowerCase()) && key.toLowerCase() !== 'access-control-allow-origin') outputHeaders[key] = value
    }
    return response(upstream.status, await upstream.text(), outputHeaders)
  } catch (error) {
    const timedOut = error?.name === 'AbortError'
    return response(timedOut ? 504 : 502, JSON.stringify({ message: timedOut ? 'Upstream request timed out' : 'Upstream request failed' }), { 'content-type': 'application/json' })
  } finally {
    clearTimeout(timer)
  }
}
