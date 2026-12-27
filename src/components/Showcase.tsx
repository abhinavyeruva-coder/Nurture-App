import qr from "@/assets/qr.svg"

const POINTS = ["Two short answers a day.", "Showing up grows it. Reflecting roots it.", "A missed day never sends you back to a seed."]

/** The short pitch beside the app on big screens. Phones never load it. */
export default function Showcase() {
  return (
    <aside aria-label="About Nurture" className="w-64 shrink-0 lg:w-[26rem]">
      <p className="flex items-center gap-3">
        <img src="/favicon.svg" alt="" className="size-9" />
        <span className="heading text-2xl text-foreground">Nurture</span>
      </p>
      <h2 className="heading mt-8 text-[1.6875rem] leading-[1.12] text-foreground lg:text-[2.875rem]">
        One habit. Honest&nbsp;reflection. <span className="block">Watch it take&nbsp;root.</span>
      </h2>
      <ul className="mt-7 space-y-3">
        {POINTS.map((point) => (
          <li key={point} className="flex gap-3 text-base leading-relaxed text-muted-foreground lg:text-[1.0625rem]">
            <span className="mt-[0.6rem] size-1.5 shrink-0 rounded-full bg-sprout" aria-hidden />
            {point}
          </li>
        ))}
      </ul>
      <figure className="mt-10 flex items-center gap-4">
        <img src={qr} alt="QR code that opens nurture-app-eight.vercel.app" className="size-28 rounded-2xl bg-card p-1.5 shadow-raised" />
        <figcaption className="max-w-[8rem] text-sm leading-relaxed text-muted-foreground">Scan to start one on your phone.</figcaption>
      </figure>
    </aside>
  )
}
