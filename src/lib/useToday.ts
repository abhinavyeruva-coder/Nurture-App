import { useEffect, useState } from "react"
import { toDateKey } from "@/lib/checkins"

/**
 * Today's date key, kept current. Phones leave web apps open for days, so this
 * rechecks when the app comes back into view and once a minute while it's open.
 */
export function useToday(): string {
  const [today, setToday] = useState(() => toDateKey(new Date()))

  useEffect(() => {
    const check = () => setToday(toDateKey(new Date()))
    const timer = setInterval(check, 60_000)
    document.addEventListener("visibilitychange", check)
    window.addEventListener("pageshow", check)
    return () => {
      clearInterval(timer)
      document.removeEventListener("visibilitychange", check)
      window.removeEventListener("pageshow", check)
    }
  }, [])

  return today
}
