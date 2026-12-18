import { ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'

export function FileManagerBreadcrumb({
  navigationPath,
  currentFolder,
  lastError,
  onNavigateRoot,
  onBreadcrumbClick,
  onClearError,
}: {
  navigationPath: string[]
  currentFolder: string | null
  lastError: string | null
  onNavigateRoot: () => void
  onBreadcrumbClick: (idx: number) => void
  onClearError: () => void
}) {
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-1.5">
      <div className="flex flex-wrap items-center gap-1">
        <button
          type="button"
          className="rounded-sm text-[1.65rem] font-bold leading-none tracking-[-0.03em] text-foreground transition-colors hover:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          onClick={onNavigateRoot}
        >
          MindLane
        </button>
        {navigationPath.map((name, idx) => (
          <div key={name} className="flex items-center gap-1">
            <ChevronRight className="h-[18px] w-[18px] shrink-0 text-muted-foreground/50" />
            <button
              type="button"
              className="rounded-sm text-[1.05rem] font-semibold leading-tight tracking-tight text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              onClick={() => onBreadcrumbClick(idx)}
            >
              {name}
            </button>
          </div>
        ))}
      </div>
      <p className="text-xs font-medium tracking-wide text-muted-foreground/70">
        {currentFolder
          ? `Location: ${currentFolder}`
          : 'Browse the files and folders in your workspace'}
      </p>
      {lastError && (
        <div
          className="mt-1 flex items-center justify-between gap-4 rounded-xl border border-destructive/15 bg-destructive/5 px-4 py-2 text-sm text-destructive"
          role="alert"
        >
          <span>{lastError}</span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 px-2 text-xs text-muted-foreground"
            onClick={onClearError}
          >
            Close
          </Button>
        </div>
      )}
    </div>
  )
}
