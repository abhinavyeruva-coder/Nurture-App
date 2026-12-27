import { useRef, useState, type ChangeEvent, type ReactNode } from "react"
import { Copy, Download, FolderOpen, RotateCcw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { MAX_BACKUP_BYTES, createBackup, readBackup } from "@/lib/backup"
import { toDateKey } from "@/lib/checkins"
import { canShareFile, downloadFile, shareFile } from "@/lib/files"
import { onIphoneSafari } from "@/lib/install"
import type { UserProfile } from "@/lib/profile"

export interface BackupProps {
  /** the plant on this device, if there is one yet */
  profile: UserProfile | null
  onRestore: (profile: UserProfile) => void
}

const NOT_A_BACKUP = "That doesn't look like a Nurture backup. Nothing was changed."

/** Save a copy of the plant, or bring one back. Everything here stays on the device. */
export function BackupPanel({ profile, onRestore }: BackupProps) {
  const [status, setStatus] = useState("")
  const [restoring, setRestoring] = useState(false)
  const [pasted, setPasted] = useState("")
  /** a backup that checked out, waiting for a yes */
  const [found, setFound] = useState<UserProfile | null>(null)
  const picker = useRef<HTMLInputElement>(null)

  const save = async () => {
    if (!profile) return
    const file = new File([createBackup(profile)], `nurture-backup-${toDateKey(new Date())}.json`, { type: "application/json" })
    // Downloads are unreliable inside an installed iPhone app; its share sheet isn't.
    const shared = canShareFile(file) && (await shareFile(file))
    if (!shared) downloadFile(file)
    setStatus(shared === "cancelled" ? "" : "Done. Keep that file somewhere private.")
  }

  const copy = async () => {
    if (!profile) return
    try {
      await navigator.clipboard.writeText(createBackup(profile))
      setStatus("Copied. Paste it into a private note to keep it.")
    } catch {
      setStatus("Your browser wouldn't copy that. Try Save a copy instead.")
    }
  }

  const check = (text: string) => {
    const backup = readBackup(text)
    setFound(backup)
    setStatus(backup ? "" : NOT_A_BACKUP)
  }

  const pickFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    // Lets the same file be picked again after an error.
    e.target.value = ""
    if (!file) return
    if (file.size > MAX_BACKUP_BYTES) {
      setFound(null)
      setStatus(NOT_A_BACKUP)
      return
    }
    try {
      check(await file.text())
    } catch {
      setStatus("That file couldn't be opened. Nothing was changed.")
    }
  }

  return (
    <section className="rounded-3xl bg-well p-5 shadow-well">
      <h3 className="heading text-lg text-foreground">{profile ? "Back up your plant" : "Bring back a plant"}</h3>
      <p className="mt-1 text-[0.95rem] leading-relaxed text-foreground/80">
        {profile
          ? "Save a copy so you can bring your plant back on a new phone or after clearing your browser. It includes everything you've written."
          : "Have a Nurture backup? Pick up right where you left off."}
      </p>

      {/* installing now would open an empty app, with this plant left behind in Safari */}
      {profile && onIphoneSafari() && (
        <p className="mt-3 text-[0.95rem] leading-relaxed text-foreground/80">
          Adding Nurture to your Home Screen? It opens empty there, so save a copy first, then restore it in the new one.
        </p>
      )}

      {profile && (
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <Tile onClick={save} icon={<Download className="size-[1.125rem]" aria-hidden />}>
            Save a copy
          </Tile>
          <Tile onClick={copy} icon={<Copy className="size-[1.125rem]" aria-hidden />}>
            Copy as text
          </Tile>
        </div>
      )}

      {!restoring ? (
        <button
          type="button"
          onClick={() => {
            setRestoring(true)
            setStatus("")
          }}
          className="press mt-2 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold text-primary"
        >
          <RotateCcw className="size-4" aria-hidden />
          Restore from a backup
        </button>
      ) : found ? (
        <div className="mt-4 space-y-3">
          <p className="text-[0.95rem] leading-relaxed text-foreground">
            Found {found.name}'s plant: “{found.habit}”, with{" "}
            <span className="tabular-nums">
              {found.checkIns.length} check-in{found.checkIns.length === 1 ? "" : "s"}
            </span>
            .{profile && " This will replace the plant on this device."}
          </p>
          <Button size="cta" onClick={() => onRestore(found)}>
            {profile ? "Replace my plant" : "Restore this plant"}
          </Button>
          <Button size="cta" variant="ghost" data-tap="back" className="h-11" onClick={() => setFound(null)}>
            Cancel
          </Button>
        </div>
      ) : (
        <div className="mt-4 space-y-2.5">
          <input ref={picker} type="file" accept=".json,application/json,text/plain" onChange={pickFile} className="hidden" tabIndex={-1} aria-hidden />
          <Tile onClick={() => picker.current?.click()} icon={<FolderOpen className="size-[1.125rem]" aria-hidden />}>
            Choose a backup file
          </Tile>
          <Textarea
            value={pasted}
            onChange={(e) => setPasted(e.target.value)}
            aria-label="Paste your backup text"
            placeholder="Or paste your backup text here"
            className="max-h-28 min-h-20 resize-none rounded-2xl border-none bg-card px-4 py-3 text-base shadow-raised"
          />
          {pasted.trim() && (
            <Button size="cta" variant="secondary" className="h-12" onClick={() => check(pasted)}>
              Check backup
            </Button>
          )}
        </div>
      )}

      <p role="status" className={"text-center text-sm text-muted-foreground " + (status ? "mt-3" : "")}>
        {status}
      </p>
    </section>
  )
}

function Tile({ onClick, icon, children }: { onClick: () => void; icon: ReactNode; children: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="press flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-card px-3 text-sm font-semibold text-foreground shadow-raised"
    >
      {icon}
      {children}
    </button>
  )
}
