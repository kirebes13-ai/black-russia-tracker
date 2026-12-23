export function startSyncPolling(refresh: () => void, isVisible: () => boolean, intervalMs = 1_000) {
  const timer = setInterval(() => {
    if (isVisible()) refresh()
  }, intervalMs)

  return () => clearInterval(timer)
}
