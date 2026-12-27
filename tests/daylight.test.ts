import assert from "node:assert/strict"
import { test } from "node:test"
import { HALO, lightAt } from "../src/lib/daylight.ts"

test("the light follows the day, and every hour has one", () => {
  assert.equal(lightAt(4), "night")
  assert.equal(lightAt(5), "morning")
  assert.equal(lightAt(11), "midday")
  assert.equal(lightAt(16), "evening")
  assert.equal(lightAt(21), "night")
  for (let hour = 0; hour < 24; hour++) assert.ok(HALO[lightAt(hour)])
})

/** WCAG luminance of an oklch color. */
function luminance(l: number, c: number, h: number): number {
  const a = c * Math.cos((h * Math.PI) / 180)
  const b = c * Math.sin((h * Math.PI) / 180)
  const [L, M, S] = [l + 0.3963377774 * a + 0.2158037573 * b, l - 0.1055613458 * a - 0.0638541728 * b, l - 0.0894841775 * a - 1.291485548 * b].map((x) => x ** 3)
  const rgb = [4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S, -1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S, -0.0041960863 * L - 0.7034186147 * M + 1.707614701 * S]
  const [r, g, bl] = rgb.map((x) => Math.min(1, Math.max(0, x)))
  return 0.2126 * r + 0.7152 * g + 0.0722 * bl
}

test("muted text stays readable even at the very middle of every halo", () => {
  const text = luminance(0.45, 0.035, 140)
  for (const [name, { core }] of Object.entries(HALO)) {
    // as if fully opaque, which is darker than it's ever drawn
    const [l, c, h] = core.match(/[\d.]+/g)!.map(Number)
    const ratio = (luminance(l, c, h) + 0.05) / (text + 0.05)
    assert.ok(ratio >= 4.5, `${name}: ${ratio.toFixed(2)}`)
    // no blues or purples
    assert.ok(h > 40 && h < 160, name)
  }
})
