import { X, FolderInput, FilePlus, FolderPlus, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'

export function FileManagerToolbar({
  busy,
  workspacePath,
  onNewFile,
  onNewFolder,
  onRefresh,
  onSwitchWorkspace,
  onClose,
}: {
  busy: boolean
  workspacePath: string | null
  onNewFile: () => void
  onNewFolder: () => void
  onRefresh: () => void
  onSwitchWorkspace: () => void
  onClose: () => void
}) {
  return (
    <div className="flex shrink-0 items-center gap-0.5 rounded-xl border bg-white/70 p-1 shadow-glass backdrop-blur-xl">
      <div className="flex items-center gap-0.5">
        <Button
          type="button"
          size="sm"
          className="h-9 gap-1.5 rounded-lg px-3"
          onClick={onNewFile}
          disabled={busy || !workspacePath}
          title="New file"
        >
          <FilePlus className="h-[18px] w-[18px]" strokeWidth={1.5} />
          <span>File</span>
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-9 gap-1.5 rounded-lg px-3"
          onClick={onNewFolder}
          disabled={busy || !workspacePath}
          title="New folder"
        >
          <FolderPlus className="h-[18px] w-[18px]" strokeWidth={1.5} />
          <span>Folder</span>
        </Button>
      </div>

      <Separator orientation="vertical" className="mx-1 h-5" />

      <div className="flex items-center gap-0.5">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-9 w-9 rounded-lg text-muted-foreground"
          onClick={onRefresh}
          disabled={busy || !workspacePath}
          title="Refresh"
          aria-label="Refresh"
        >
          <RefreshCw className="h-[18px] w-[18px]" strokeWidth={1.5} />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-9 w-9 rounded-lg text-muted-foreground"
          onClick={onSwitchWorkspace}
          disabled={busy}
          title="Switch repository"
          aria-label="Switch repository"
        >
          <FolderInput className="h-[18px] w-[18px]" strokeWidth={1.5} />
        </Button>
      </div>

      <Separator orientation="vertical" className="mx-1 h-5" />

      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="h-9 w-9 rounded-lg text-muted-foreground"
        onClick={onClose}
        title="Close"
        aria-label="Close"
      >
        <X className="h-[18px] w-[18px]" strokeWidth={1.5} />
      </Button>
    </div>
  )
}
