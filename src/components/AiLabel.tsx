/** Marks words the AI really wrote. Never put it on a fallback line. */
export function AiLabel() {
  return (
    <span className="rounded-full bg-secondary px-2 py-0.5 text-[0.7rem] font-medium text-secondary-foreground">
      <span aria-hidden>AI</span>
      <span className="sr-only">Written by AI</span>
    </span>
  )
}
