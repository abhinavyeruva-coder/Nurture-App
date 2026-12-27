// The app's shared motion, so every screen moves the same way.

/** Quick to start, long soft landing. */
export const EASE = [0.22, 1, 0.36, 1] as const

/** Whole screens rise gently into place. */
export const screenMotion = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE } },
  exit: { opacity: 0, transition: { duration: 0.18, ease: "easeIn" as const } },
}

/** Steps glide sideways. `custom` is 1 going forward and -1 going back. */
export const stepMotion = {
  enter: (dir: number) => ({ opacity: 0, x: 32 * dir }),
  center: { opacity: 1, x: 0, transition: { duration: 0.45, ease: EASE } },
  exit: (dir: number) => ({ opacity: 0, x: -20 * dir, transition: { duration: 0.18, ease: "easeIn" as const } }),
}
