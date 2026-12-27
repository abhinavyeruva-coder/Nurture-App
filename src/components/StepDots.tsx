/** Where someone is in a few steps. The current one stretches; the ones behind it stay filled. */
export function StepDots({ count, current }: { count: number; current: number }) {
  return (
    <div className="flex items-center justify-center gap-1.5" aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <span
          key={i}
          className={
            "h-1.5 rounded-full transition-[width,background-color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none " +
            (i === current ? "w-5 bg-primary" : i < current ? "w-1.5 bg-primary" : "w-1.5 bg-primary/15")
          }
        />
      ))}
    </div>
  )
}
