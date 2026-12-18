import { Menu } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { displayFileName } from '@/shared/lib/displayFileName'

type Props = {
  onOpenFileManager: () => void
  fileManagerOpen: boolean
  filePath?: string
}

export function AppToolbar({ onOpenFileManager, fileManagerOpen, filePath }: Props) {
  const fileName = filePath ? displayFileName(filePath) : null

  return (
    <div className="pointer-events-auto absolute left-2.5 top-2.5 z-10 inline-flex select-none items-center rounded-xl border bg-white/70 p-1 shadow-glass backdrop-blur-xl">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className={cn('h-9 w-9 rounded-lg text-foreground', fileManagerOpen && 'bg-accent')}
        onClick={onOpenFileManager}
        title="Open file manager"
        aria-label="Open file manager"
      >
        <Menu className="h-[18px] w-[18px]" strokeWidth={1.5} />
      </Button>
      {fileName && (
        <>
          <span className="mx-1 h-5 w-px shrink-0 self-center bg-black/[0.08]" aria-hidden />
          <span
            className="block w-40 shrink-0 truncate text-center text-[0.82rem] font-semibold text-neutral-900"
            title={fileName}
          >
            {fileName}
          </span>
        </>
      )}
    </div>
  )
}
