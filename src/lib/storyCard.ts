// Draws the 9:16 story card. The preview shows this exact image, so what
// someone sees is what they share. Colors are hex because canvas support for
// oklch() is newer than ours for everything else; they match index.css.
import type { Growth } from "./growth"
import { STAGE_META } from "./stages"

export const CARD = { width: 1080, height: 1920 }

const INK = "#152015"
const MUTED = "#4f5a4c"
const CREAM = "#f9f5eb"
const HAIRLINE = "rgba(60, 58, 30, 0.16)"

export interface CardText {
  stage: string
  /** left out when they'd rather keep it to themselves */
  habit: string | null
  stats: { value: string; label: string }[]
}

/** `countDays` puts every day they've shown up on it instead of the streak, for a card about reaching Day 7, 14 or 30. */
export function cardText(growth: Pick<Growth, "stage" | "streak" | "reflections" | "growthDays">, habit: string | null, countDays = false): CardText {
  const { stage, streak, reflections, growthDays } = growth
  return {
    stage: STAGE_META[stage].label,
    habit: habit?.trim() || null,
    stats: [
      countDays ? { value: String(growthDays), label: "days shown up" } : { value: String(streak), label: "day streak" },
      { value: String(reflections), label: reflections === 1 ? "reflection" : "reflections" },
    ],
  }
}

/** Splits text into lines that fit, ending with "…" if it runs past `maxLines`. */
export function wrapLines(text: string, maxWidth: number, maxLines: number, measure: (s: string) => number): string[] {
  const lines: string[] = []
  let line = ""
  const trim = (s: string) => {
    let cut = s
    while (cut && measure(cut + "…") > maxWidth) cut = cut.slice(0, -1)
    return cut.trimEnd() + "…"
  }
  for (const word of text.trim().split(/\s+/)) {
    const next = line ? `${line} ${word}` : word
    if (measure(next) <= maxWidth) {
      line = next
      continue
    }
    if (line) lines.push(line)
    line = word
    if (lines.length === maxLines) {
      lines[maxLines - 1] = trim(`${lines[maxLines - 1]} ${word}`)
      return lines
    }
  }
  lines.push(measure(line) > maxWidth ? trim(line) : line)
  return lines
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error("image failed to load"))
    img.src = src
  })
}

/** The plant is drawn on 64x66, but the shadow under its pot runs just past that. */
const ART = { width: 860, height: 914, viewBox: "0 0 64 68" }

/** The plant on the page as an image, sized up so it stays sharp. */
function plantImage(svg: SVGSVGElement): Promise<HTMLImageElement> {
  const copy = svg.cloneNode(true) as SVGSVGElement
  copy.setAttribute("width", String(ART.width))
  copy.setAttribute("height", String(ART.height))
  copy.setAttribute("viewBox", ART.viewBox)
  copy.setAttribute("xmlns", "http://www.w3.org/2000/svg")
  copy.removeAttribute("class")
  return loadImage(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`)
}

function glow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rgb: string, alpha: number) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, `rgba(${rgb}, ${alpha})`)
  g.addColorStop(0.5, `rgba(${rgb}, ${alpha * 0.42})`)
  g.addColorStop(1, `rgba(${rgb}, 0)`)
  ctx.fillStyle = g
  ctx.fillRect(x - r, y - r, r * 2, r * 2)
}

/** Everything important stays clear of the top and bottom, where story apps put their buttons. */
export async function drawStoryCard(plant: SVGSVGElement, grainUrl: string, text: CardText): Promise<Blob> {
  const { width: W, height: H } = CARD
  const serif = (size: number, style = "") => `${style} 420 ${size}px "Fraunces Variable", Georgia, serif`.trim()
  const sans = (size: number, weight = 500) => `${weight} ${size}px "Manrope Variable", sans-serif`
  const [art, grain] = await Promise.all([
    plantImage(plant),
    loadImage(grainUrl).catch(() => null),
    ...[serif(100), serif(50, "italic"), sans(30, 600)].map((f) => document.fonts.load(f).catch(() => [])),
  ])

  const canvas = document.createElement("canvas")
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext("2d")
  if (!ctx) throw new Error("no canvas")

  ctx.fillStyle = CREAM
  ctx.fillRect(0, 0, W, H)
  glow(ctx, 0, 0, 1000, "112, 168, 96", 0.16)
  glow(ctx, W, H * 0.7, 1100, "214, 160, 84", 0.16)
  glow(ctx, W / 2, 645, 720, "250, 214, 140", 0.8)
  const pattern = grain && ctx.createPattern(grain, "repeat")
  if (pattern) {
    ctx.fillStyle = pattern
    ctx.fillRect(0, 0, W, H)
  }

  ctx.drawImage(art, (W - ART.width) / 2, 215, ART.width, ART.height)

  ctx.textAlign = "center"
  ctx.textBaseline = "alphabetic"
  const spaced = (px: number) => {
    if ("letterSpacing" in ctx) ctx.letterSpacing = `${px}px`
  }

  ctx.fillStyle = INK
  ctx.font = serif(128)
  spaced(-2.8)
  ctx.fillText(text.stage, W / 2, 1245)

  let y = 1245
  if (text.habit) {
    ctx.font = serif(54, "italic")
    ctx.fillStyle = MUTED
    spaced(-0.4)
    for (const line of wrapLines(text.habit, 840, 2, (s) => ctx.measureText(s).width)) {
      y += y === 1245 ? 90 : 66
      ctx.fillText(line, W / 2, y)
    }
  }

  // Two quiet numbers either side of a hairline.
  const top = Math.max(y + 76, 1400)
  ctx.fillStyle = HAIRLINE
  ctx.fillRect(W / 2 - 1, top, 2, 140)
  text.stats.forEach(({ value, label }, i) => {
    const x = W / 2 + (i === 0 ? -190 : 190)
    ctx.fillStyle = INK
    ctx.font = serif(100)
    spaced(-1.8)
    ctx.fillText(value, x, top + 76)
    ctx.fillStyle = MUTED
    ctx.font = sans(38)
    spaced(0)
    ctx.fillText(label, x, top + 136)
  })

  ctx.fillStyle = MUTED
  ctx.font = sans(36, 600)
  spaced(0.6)
  ctx.fillText("Grown on Nurture", W / 2, 1726)

  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("no image"))), "image/png"))
}
