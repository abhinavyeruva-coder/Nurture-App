import { useSyncExternalStore } from "react"
import { onSoundChange, soundOn } from "@/lib/sound"

export const useSoundOn = () => useSyncExternalStore(onSoundChange, soundOn)
