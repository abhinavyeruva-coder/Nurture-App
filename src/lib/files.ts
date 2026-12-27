/** Whether this device has a share sheet that takes the file. */
export function canShareFile(file: File): boolean {
  return window.matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] }) === true
}

/** Opens the phone's share sheet. False if it failed, so the caller can download instead. */
export async function shareFile(file: File): Promise<"shared" | "cancelled" | false> {
  try {
    await navigator.share({ files: [file] })
    return "shared"
  } catch (error) {
    return error instanceof DOMException && error.name === "AbortError" ? "cancelled" : false
  }
}

export function downloadFile(file: File): void {
  const url = URL.createObjectURL(file)
  const link = document.createElement("a")
  link.href = url
  link.download = file.name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
