import { Plus, ArrowRight, Folder, FileText, FolderOpen, HardDrive } from 'lucide-react'
import { useCallback } from 'react'
import type { MouseEvent } from 'react'
import { displayFileName } from '@/shared/lib/displayFileName'
import { cn } from '@/lib/utils'
import type { WorkspaceTreeEntry } from '../types'

export function FileManagerGrid({
  items,
  busy,
  workspacePath,
  navigationPath,
  onNavigateInto,
  onContextMenu,
  onNewFile,
}: {
  items: WorkspaceTreeEntry[]
  busy: boolean
  workspacePath: string | null
  navigationPath: string[]
  onNavigateInto: (entry: WorkspaceTreeEntry) => void
  onContextMenu: (e: MouseEvent, entry: WorkspaceTreeEntry | null) => void
  onNewFile: () => void
}) {
  const handleGridContextMenu = useCallback(
    (e: MouseEvent) => {
      e.preventDefault()
      onContextMenu(e, null)
    },
    [onContextMenu],
  )

  return (
    <div
      className="grid w-full grid-cols-[repeat(auto-fill,minmax(220px,1fr))] items-stretch gap-3.5 pb-6 max-md:grid-cols-[repeat(auto-fill,minmax(150px,1fr))] max-md:gap-2.5"
      onContextMenu={handleGridContextMenu}
    >
      {items.map((entry) => {
        const isFolder = entry.type === 'directory'
        const displayName = isFolder ? entry.name : displayFileName(entry.name)
        const childCount = isFolder ? (entry.children?.length ?? 0) : 0
        const dateLabel = isFolder ? `${childCount} items` : formatDate(entry.lastModifiedAt)

        return (
          <button
            key={entry.path}
            type="button"
            className={cn(
              'group relative flex h-[200px] flex-col items-center justify-center overflow-hidden rounded-[14px] border bg-white/50 p-5 text-center transition-all duration-150 hover:-translate-y-0.5 hover:border-border hover:bg-white/85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:translate-y-0 active:scale-[0.99] disabled:pointer-events-none disabled:opacity-45 max-md:h-[170px] max-md:rounded-[14px] max-md:p-3',
              isFolder &&
                "border-black/10 bg-white/70 before:absolute before:left-0 before:top-5 before:h-[calc(100%-2.5rem)] before:w-[3px] before:rounded-r-sm before:bg-muted-foreground/25 before:transition-colors before:content-[''] hover:border-black/20 hover:before:bg-foreground/50",
            )}
            onClick={() => onNavigateInto(entry)}
            onContextMenu={(e) => {
              e.stopPropagation()
              onContextMenu(e, entry)
            }}
            disabled={busy}
          >
            <div
              className={cn(
                'relative mb-5 flex h-[72px] w-[72px] items-center justify-center rounded-[14px] bg-muted/40 transition-colors group-hover:bg-muted/70 max-md:mb-3.5 max-md:h-14 max-md:w-14',
                isFolder && 'bg-black/[0.04] group-hover:bg-black/[0.07]',
                entry.previewUrl &&
                  'mb-3 h-[120px] w-full overflow-hidden rounded-[10px] bg-transparent',
              )}
            >
              {isFolder ? (
                <Folder
                  size={32}
                  className="text-muted-foreground/60 transition-transform duration-150 group-hover:scale-105"
                  strokeWidth={1.5}
                />
              ) : entry.previewUrl ? (
                <img
                  src={entry.previewUrl}
                  alt={displayName}
                  className="block h-full w-full rounded-[10px] object-cover"
                  draggable={false}
                />
              ) : (
                <FileText
                  size={32}
                  className="text-muted-foreground/40 transition-transform duration-150 group-hover:scale-105"
                  strokeWidth={1.5}
                />
              )}
            </div>

            <div className="mt-auto flex w-full flex-col items-center gap-0.5">
              <p className="text-[0.7rem] font-medium tracking-wide text-muted-foreground/60">
                {dateLabel}
              </p>
              <h3 className="max-w-[170px] truncate text-[0.95rem] font-semibold leading-snug tracking-tight text-foreground max-md:max-w-[120px] max-md:text-[0.85rem]">
                {displayName}
              </h3>
            </div>

            <div className="absolute right-4 top-4 flex translate-y-0.5 items-center gap-1 text-[0.68rem] font-medium tracking-wide text-muted-foreground opacity-0 transition-all duration-150 group-hover:translate-y-0 group-hover:opacity-100">
              {isFolder ? 'Open' : 'Edit'}
              <ArrowRight size={12} />
            </div>

            {isFolder && (
              <div className="absolute inset-x-6 bottom-0 h-[3px] rounded-t-sm bg-gradient-to-r from-black/[0.12] to-black/[0.06] opacity-60 transition-opacity group-hover:opacity-100" />
            )}
          </button>
        )
      })}

      {navigationPath.length === 0 && (
        <button
          type="button"
          className="flex h-[200px] flex-col items-center justify-center gap-2.5 rounded-[14px] border-[1.5px] border-dashed border-border bg-transparent p-5 transition-all duration-150 hover:-translate-y-0.5 hover:border-border hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:translate-y-0 active:scale-[0.99] disabled:pointer-events-none disabled:opacity-35 max-md:h-[170px]"
          onClick={onNewFile}
          disabled={busy || !workspacePath}
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-muted/40 text-muted-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
            <Plus size={20} strokeWidth={2} />
          </div>
          <div className="flex flex-col items-center gap-0.5">
            <span className="text-[0.85rem] font-semibold text-muted-foreground">New file</span>
            <span className="text-[0.68rem] font-medium tracking-wide text-muted-foreground/60">
              Create .mindlane
            </span>
          </div>
        </button>
      )}

      {items.length === 0 && workspacePath && (
        <div className="col-span-full flex flex-col items-center gap-2 rounded-2xl border-[1.5px] border-dashed border-border bg-muted/20 px-8 py-12 text-center">
          <FolderOpen size={28} strokeWidth={1.5} className="text-muted-foreground/50" />
          <p className="text-base font-semibold text-foreground">This folder is empty</p>
          <p className="max-w-xs text-sm leading-relaxed text-muted-foreground">
            Right-click the empty area, or use the buttons above, to create a file or folder
          </p>
        </div>
      )}

      {!workspacePath && (
        <div className="col-span-full flex flex-col items-center gap-2 rounded-2xl border-[1.5px] border-dashed border-border bg-muted/20 px-8 py-12 text-center">
          <HardDrive size={28} strokeWidth={1.5} className="text-muted-foreground/50" />
          <p className="text-base font-semibold text-foreground">No workspace selected</p>
          <p className="max-w-xs text-sm leading-relaxed text-muted-foreground">
            Use the switch repository button in the top right to pick a directory as your workspace
          </p>
        </div>
      )}
    </div>
  )
}

function formatDate(isoString: string): string {
  try {
    const date = new Date(isoString)
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

    if (diffDays === 0) return 'Today'
    if (diffDays === 1) return 'Yesterday'
    if (diffDays < 7) return `${diffDays} days ago`
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`

    return `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, '0')}.${String(date.getDate()).padStart(2, '0')}`
  } catch {
    return isoString.split('T')[0].replace(/-/g, '.')
  }
}
