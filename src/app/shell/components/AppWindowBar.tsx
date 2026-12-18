import { Minus, Square, X } from 'lucide-react'
import { Button } from '@/components/ui/button'

export function AppWindowBar() {
  return (
    <header className="window-drag relative flex h-[46px] shrink-0 items-center justify-between gap-4 border-b border-black/[0.06] bg-gradient-to-b from-white/95 to-white/85 px-3 pl-[0.95rem] backdrop-blur-xl">
      <div className="flex min-w-0 items-center">
        <div className="flex min-w-0 items-center gap-2">
          <span
            className="h-3.5 w-3.5 rounded-[5px] bg-gradient-to-br from-neutral-700 to-neutral-950 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.15)]"
            aria-hidden
          />
          <span className="text-[0.85rem] font-bold tracking-[0.02em] text-foreground">
            MindLane
          </span>
        </div>
      </div>

      <div className="window-no-drag flex items-center gap-1.5">
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          className="rounded-[10px] border-border/80 bg-white/70 text-muted-foreground shadow-none hover:bg-accent hover:text-foreground"
          onClick={() => void window.mindlane?.window.minimize()}
          title="Minimize"
          aria-label="Minimize"
        >
          <Minus />
        </Button>
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          className="rounded-[10px] border-border/80 bg-white/70 text-muted-foreground shadow-none hover:bg-accent hover:text-foreground"
          onClick={() => void window.mindlane?.window.toggleMaximize()}
          title="Maximize"
          aria-label="Maximize"
        >
          <Square className="scale-90" />
        </Button>
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          className="rounded-[10px] border-border/80 bg-white/70 text-muted-foreground shadow-none hover:border-destructive hover:bg-destructive hover:text-white"
          onClick={() => void window.mindlane?.window.close()}
          title="Close"
          aria-label="Close"
        >
          <X />
        </Button>
      </div>
    </header>
  )
}
