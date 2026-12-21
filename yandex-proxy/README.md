# Supabase proxy on Yandex Cloud Functions

This Node.js HTTP function forwards requests only to the configured Supabase project origin, preserves the Supabase `apikey` and `Authorization` headers, responds to CORS `OPTIONS`, and caps upstream wait time at five seconds. It does not store or add credentials.

## Deploy

1. Create a Yandex Cloud Function with a Node.js runtime that supports global `fetch` (Node.js 18 or newer).
2. Upload `index.js` and set the entry point to `index.handler`.
3. Set the function environment variable `SUPABASE_PROJECT_URL` to the project origin, for example `https://zlfepfpicvjhcnnyxqsp.supabase.co` (without a trailing slash). The handler validates that it is an HTTPS `*.supabase.co` origin and does not accept this value from browser requests.
4. Enable an HTTP trigger for the function and allow unauthenticated invocation so browser requests can reach the Supabase public API. Keep the Supabase publishable key in the app's existing public configuration; never use a `service_role` key here.
5. Copy the trigger URL, for example `https://functions.yandexcloud.net/<function-id>`, into the GitHub Actions repository variable `NEXT_PUBLIC_SUPABASE_PROXY_URL`.
6. Redeploy the GitHub Pages site. When the variable is empty, the app falls back to its configured Supabase URL.

The handler forwards paths below the trigger URL only to the configured project origin. Restrict browser origins in `CORS_HEADERS['access-control-allow-origin']` to the published Pages origin for a production deployment; `*` is included here only to make initial setup straightforward. The HTTP proxy does not support Supabase Realtime WebSockets; the app disables realtime subscriptions while the proxy URL is active.
