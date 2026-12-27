import assert from "node:assert/strict"
import { test } from "node:test"
import { buildReminder, fromTimeValue, reminderTimeFor, toTimeValue } from "../src/lib/reminder.ts"

const URL = "https://nurture-app-eight.vercel.app/"
const field = (ics: string, name: string) => ics.split("\r\n").find((l) => l.startsWith(name + ":"))?.slice(name.length + 1)

test("each part of the day has its own time", () => {
  assert.deepEqual(["Morning", "Afternoon", "Evening", "Anytime", ""].map((w) => toTimeValue(reminderTimeFor(w))), ["08:00", "14:00", "20:00", "18:00", "18:00"])
})

test("the event repeats daily with an alert, in a valid file", () => {
  const ics = buildReminder(reminderTimeFor("Evening"), new Date(2026, 5, 10, 9, 30), URL)
  assert.ok(ics.startsWith("BEGIN:VCALENDAR\r\n") && ics.endsWith("END:VCALENDAR\r\n"))
  assert.ok(!/[^\r]\n/.test(ics), "every line ends in CRLF")
  assert.ok(ics.split("\r\n").every((l) => l.length <= 75), "no line is over 75 characters")
  assert.equal(field(ics, "DTSTART"), "20260610T200000")
  assert.equal(field(ics, "RRULE"), "FREQ=DAILY")
  assert.equal(field(ics, "TRIGGER"), "PT0M")
  assert.equal(field(ics, "URL"), URL)
  assert.match(field(ics, "DTSTAMP")!, /^\d{8}T\d{6}Z$/)
  for (const part of ["VEVENT", "VALARM"]) assert.equal(ics.split(`BEGIN:${part}`).length, ics.split(`END:${part}`).length)
})

test("it starts tomorrow once today's time has passed, even across a month", () => {
  assert.equal(field(buildReminder({ hour: 8, minute: 0 }, new Date(2026, 5, 30, 9, 0), URL), "DTSTART"), "20260701T080000")
  assert.equal(field(buildReminder({ hour: 8, minute: 5 }, new Date(2026, 5, 30, 8, 5), URL), "DTSTART"), "20260701T080500")
})

test("time inputs are read safely", () => {
  assert.deepEqual(fromTimeValue("07:45"), { hour: 7, minute: 45 })
  assert.deepEqual(fromTimeValue("07:45:00"), { hour: 7, minute: 45 })
  for (const bad of ["", "24:00", "7:45", "12:60"]) assert.equal(fromTimeValue(bad), null, bad)
})
