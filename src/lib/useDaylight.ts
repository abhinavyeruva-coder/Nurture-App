import { useEffect, useState } from "react"
import { lightAt, type Light } from "@/lib/daylight"

const now = () => lightAt(new Date().getHours())

/** The light outside right now, kept current while the app stays open. */
export function useDaylight(): Light {
  const [light, setLight] = useState(now)
  useEffect(() => {
    const check = () => setLight(now())
    const timer = setInterval(check, 60_000)
    document.addEventListener("visibilitychange", check)
    return () => {
      clearInterval(timer)
      document.removeEventListener("visibilitychange", check)
    }
  }, [])
  return light
}
