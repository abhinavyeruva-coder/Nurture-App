import { canShareFile, downloadFile, shareFile } from "@/lib/files"
import { isInstalled } from "@/lib/install"
import { buildReminder, type ReminderTime } from "@/lib/reminder"

/** Hands over the calendar file. False if they backed out. */
export async function saveReminder(time: ReminderTime): Promise<boolean> {
  const file = new File([buildReminder(time, new Date(), `${location.origin}/`)], "nurture-reminder.ics", { type: "text/calendar" })
  // Downloads are unreliable inside an installed iPhone app; its share sheet isn't.
  const shared = isInstalled() && canShareFile(file) && (await shareFile(file))
  if (!shared) downloadFile(file)
  return shared !== "cancelled"
}
