import { SunlitShelf } from "@/components/SunlitShelf"
import type { PlantType } from "@/lib/profile"

/** The greenhouse before anything has moved in: morning light, one shelf, and the shape of what's coming. */
export function EmptyShelf({ plant, ready }: { plant: PlantType; ready: boolean }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center pb-12 text-center">
      <SunlitShelf ghost={plant} label="An empty wooden shelf in the sun, with the faint shape of a potted plant" className="w-full max-w-[21rem]" />
      <p className="mt-4 max-w-[18rem] text-base leading-relaxed text-balance text-muted-foreground">
        {"Plants that reach full bloom (Day\u00a031) graduate here. "}
        {ready ? "Your first one is ready. Move it in from Home." : "Your first one is growing."}
      </p>
    </div>
  )
}
