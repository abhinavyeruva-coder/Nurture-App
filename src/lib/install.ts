// "Add to Home Screen" tip. An installed iPhone app gets its own storage, apart
// from Safari's, so installing has to come before planting, not after.
const DISMISSED_KEY = "nurture_install_tip"

/** Safari itself on an iPhone: not Chrome, not an in-app browser, not already installed. */
export function isIphoneSafari(userAgent: string, installed: boolean): boolean {
  return (
    !installed &&
    /iPhone|iPod/.test(userAgent) &&
    /Version\/[\d.]+.*Safari\//.test(userAgent) &&
    !/CriOS|FxiOS|EdgiOS|OPiOS|OPT\/|GSA\/|DuckDuckGo|YaBrowser/.test(userAgent)
  )
}

/** Running from the Home Screen rather than in a browser tab. */
export function isInstalled(): boolean {
  return window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true
}

export function onIphoneSafari(): boolean {
  return isIphoneSafari(navigator.userAgent, isInstalled())
}

export function shouldShowInstallTip(): boolean {
  try {
    return onIphoneSafari() && localStorage.getItem(DISMISSED_KEY) === null
  } catch {
    return false
  }
}

export function dismissInstallTip(): void {
  try {
    localStorage.setItem(DISMISSED_KEY, "1")
  } catch {
    // ignore: it just shows again next time
  }
}
