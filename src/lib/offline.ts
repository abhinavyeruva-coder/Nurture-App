/** Screens and sheets that load on demand. Fetched early so they open right away, and offline. */
const later = [
  () => import("@/components/SettingsSheet"),
  () => import("@/components/ShareSheet"),
  () => import("@/components/GreenhouseScreen"),
  () => import("@/components/HarvestScreen"),
  () => import("@/components/PeekSheet"),
]

const RELOADED_AT = "nurture_reloaded_at"

/**
 * After a new version is deployed, a page that's still open may ask for files
 * that no longer exist. Loading the new version fixes it. Once a minute at most,
 * so a real outage can't turn into a loop.
 */
function reloadOnMissingFile() {
  window.addEventListener("vite:preloadError", () => {
    try {
      if (!navigator.onLine || Date.now() - Number(sessionStorage.getItem(RELOADED_AT)) < 60_000) return
      sessionStorage.setItem(RELOADED_AT, String(Date.now()))
      location.reload()
    } catch {
      // No session storage, so no way to tell a loop from a one-off.
    }
  })
}

/**
 * Makes the app open without a connection. A new version is saved in the
 * background and used the next time the app opens, never in the middle of a check-in.
 */
export function setUpOffline() {
  if (!import.meta.env.PROD) return
  window.addEventListener("load", () => {
    navigator.serviceWorker
      ?.register("/sw.js")
      .then((worker) => {
        // Installed apps can stay open for days, so look again when they come back.
        document.addEventListener("visibilitychange", () => {
          if (document.visibilityState === "visible") worker.update().catch(() => {})
        })
      })
      .catch(() => {})

    // After the first screen has settled.
    setTimeout(() => Promise.allSettled(later.map((load) => load())).then(reloadOnMissingFile), 2500)
  })
}
