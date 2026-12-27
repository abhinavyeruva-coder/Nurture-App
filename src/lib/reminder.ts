// Daily reminders without accounts or push: a repeating event for the
// calendar people already have.
import { toDateKey } from "./checkins"

export interface ReminderTime {
  hour: number
  minute: number
}

const TIMES: Record<string, ReminderTime> = {
  Morning: { hour: 8, minute: 0 },
  Afternoon: { hour: 14, minute: 0 },
  Evening: { hour: 20, minute: 0 },
}

/** The default for the slot they picked; early evening if they said "Anytime". */
export function reminderTimeFor(when: string): ReminderTime {
  return TIMES[when] ?? { hour: 18, minute: 0 }
}

const pad = (n: number) => String(n).padStart(2, "0")

/** `HH:MM`, as time inputs use. */
export const toTimeValue = ({ hour, minute }: ReminderTime) => `${pad(hour)}:${pad(minute)}`

export function fromTimeValue(value: string): ReminderTime | null {
  const match = /^([01]\d|2[0-3]):([0-5]\d)/.exec(value)
  return match && { hour: Number(match[1]), minute: Number(match[2]) }
}

export function formatTime({ hour, minute }: ReminderTime): string {
  return new Date(2026, 0, 1, hour, minute).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })
}

/** Calendar files wrap at 75 bytes. Everything we write is plain ASCII, so characters will do. */
function fold(line: string): string {
  return line.match(/^.{1,74}|.{1,73}/g)!.join("\r\n ")
}

const escape = (text: string) => text.replace(/[\\;,]/g, "\\$&").replace(/\n/g, "\\n")

/**
 * A repeating event at `time`, starting the next time it comes around. It has no
 * time zone, so 8 PM stays 8 PM when someone travels. The habit is left out:
 * calendars sync to other companies and get shared with family.
 */
export function buildReminder(time: ReminderTime, now: Date, url: string): string {
  const start = new Date(now)
  start.setHours(time.hour, time.minute, 0, 0)
  if (start <= now) start.setDate(start.getDate() + 1)
  const day = toDateKey(start).replaceAll("-", "")
  const stamp = now.toISOString().replace(/[-:]|\.\d+/g, "")

  return (
    [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Nurture//Daily check-in//EN",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH",
      "BEGIN:VEVENT",
      `UID:${stamp}-${pad(time.hour)}${pad(time.minute)}@nurture`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${day}T${pad(time.hour)}${pad(time.minute)}00`,
      "DURATION:PT5M",
      "RRULE:FREQ=DAILY",
      "SUMMARY:Check in with your plant",
      `DESCRIPTION:${escape(`Two short answers, about two minutes.\n${url}`)}`,
      `URL:${url}`,
      "TRANSP:TRANSPARENT",
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      "DESCRIPTION:Check in with your plant",
      "TRIGGER:PT0M",
      "END:VALARM",
      "END:VEVENT",
      "END:VCALENDAR",
    ]
      .map(fold)
      .join("\r\n") + "\r\n"
  )
}
