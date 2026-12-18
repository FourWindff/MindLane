import {
  GitBranch,
  BetweenHorizontalStart,
  Trash2,
  Save,
  FolderInput,
  Settings,
  Locate,
  Palette,
  Undo2,
  Redo2,
} from 'lucide-react'
import { useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'

type Props = {
  onAddChild: () => void
  onAddSibling: () => void
  onRemove: () => void
  onUndo: () => void
  onRedo: () => void
  onOpenSettings: () => void
  onSwitchWorkspace: () => void
  onSave: () => void
  onCenterRoot: () => void
  onToggleStylePanel: () => void
  canAddChild: boolean
  canAddSibling: boolean
  canRemove: boolean
  canUndo: boolean
  canRedo: boolean
  stylePanelOpen: boolean
  /** Style panel content; rendered below the toolbar when open. */
  stylePanel: React.ReactNode
}

function ToolbarButton({
  onClick,
  disabled,
  ariaLabel,
  tooltip,
  icon,
  variant = 'default',
  active,
}: {
  onClick: () => void
  disabled?: boolean
  ariaLabel: string
  tooltip: string
  icon: React.ReactNode
  variant?: 'default' | 'danger'
  active?: boolean
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className={cn(
            'h-9 w-9 rounded-lg text-foreground hover:bg-white/90',
            active && 'bg-primary/5 text-primary hover:bg-primary/5',
            variant === 'danger' && 'text-destructive hover:bg-destructive/10',
          )}
          onClick={onClick}
          disabled={disabled}
          aria-label={ariaLabel}
          aria-pressed={active}
        >
          {icon}
        </Button>
      </TooltipTrigger>
      <TooltipContent side="bottom" className="text-[0.74rem] font-medium">
        {tooltip}
      </TooltipContent>
    </Tooltip>
  )
}

export function MindmapToolbar({
  onAddChild,
  onAddSibling,
  onRemove,
  onUndo,
  onRedo,
  onOpenSettings,
  onSwitchWorkspace,
  onSave,
  onCenterRoot,
  onToggleStylePanel,
  canAddChild,
  canAddSibling,
  canRemove,
  canUndo,
  canRedo,
  stylePanelOpen,
  stylePanel,
}: Props) {
  useEffect(() => {
    if (!stylePanelOpen) return

    const dismissPanel = (event: PointerEvent) => {
      const target = event.target
      if (
        target instanceof Element &&
        (target.closest('[data-style-panel]') || target.closest('[aria-label="Mindmap style"]'))
      ) {
        return
      }
      onToggleStylePanel()
    }

    window.addEventListener('pointerdown', dismissPanel, true)
    return () => window.removeEventListener('pointerdown', dismissPanel, true)
  }, [onToggleStylePanel, stylePanelOpen])

  return (
    <header className="pointer-events-none absolute left-[var(--app-toolbar-right,58px)] right-4 top-0 z-[100] flex min-w-0 justify-center py-1.5">
      <TooltipProvider delayDuration={300}>
        <div className="pointer-events-auto relative inline-flex w-max min-w-0 max-w-full rounded-xl border bg-white/70 p-1 shadow-glass backdrop-blur-xl">
          <div className="inline-flex min-w-0">
            <nav
              className="inline-flex flex-none items-center gap-0 max-[700px]:flex-wrap max-[700px]:justify-center"
              aria-label="Mindmap actions"
            >
              <div className="inline-flex items-center gap-0.5 rounded-[9px] bg-black/5 p-0.5">
                <ToolbarButton
                  onClick={onUndo}
                  disabled={!canUndo}
                  ariaLabel="Undo"
                  tooltip="Undo (Ctrl+Z)"
                  icon={<Undo2 size={22} strokeWidth={1.5} />}
                />
                <ToolbarButton
                  onClick={onRedo}
                  disabled={!canRedo}
                  ariaLabel="Redo"
                  tooltip="Redo (Ctrl+Shift+Z)"
                  icon={<Redo2 size={22} strokeWidth={1.5} />}
                />
                <ToolbarButton
                  onClick={onAddChild}
                  disabled={!canAddChild}
                  ariaLabel="Add child topic"
                  tooltip="Add child topic"
                  icon={<GitBranch size={22} strokeWidth={1.5} />}
                />
                <ToolbarButton
                  onClick={onAddSibling}
                  disabled={!canAddSibling}
                  ariaLabel="Add sibling topic"
                  tooltip={
                    !canAddSibling ? 'The root node cannot have siblings' : 'Add sibling topic'
                  }
                  icon={<BetweenHorizontalStart size={22} strokeWidth={1.5} />}
                />
                <ToolbarButton
                  onClick={onRemove}
                  disabled={!canRemove}
                  ariaLabel="Delete subtree"
                  tooltip="Delete subtree"
                  variant="danger"
                  icon={<Trash2 size={22} strokeWidth={1.5} />}
                />
              </div>

              <Separator orientation="vertical" className="mx-1 h-5" />

              <div className="inline-flex items-center gap-0.5 rounded-[9px] bg-black/[0.025] p-0.5">
                <ToolbarButton
                  onClick={onCenterRoot}
                  ariaLabel="Back to central topic"
                  tooltip="Back to central topic (Ctrl+0)"
                  icon={<Locate size={22} strokeWidth={1.5} />}
                />
                <ToolbarButton
                  onClick={onSave}
                  ariaLabel="Save"
                  tooltip="Save (Ctrl+S)"
                  icon={<Save size={22} strokeWidth={1.5} />}
                />
                <ToolbarButton
                  onClick={onSwitchWorkspace}
                  ariaLabel="Switch workspace"
                  tooltip="Switch workspace"
                  icon={<FolderInput size={22} strokeWidth={1.5} />}
                />
              </div>

              <Separator orientation="vertical" className="mx-1 h-5" />

              <div className="inline-flex items-center gap-0.5 rounded-[9px] bg-black/[0.015] p-0.5">
                <ToolbarButton
                  onClick={onToggleStylePanel}
                  ariaLabel="Mindmap style"
                  tooltip="Mindmap style"
                  active={stylePanelOpen}
                  icon={<Palette size={22} strokeWidth={1.5} />}
                />
                <ToolbarButton
                  onClick={onOpenSettings}
                  ariaLabel="Open settings"
                  tooltip="Open settings"
                  icon={<Settings size={22} strokeWidth={1.5} />}
                />
              </div>
            </nav>
          </div>
          {stylePanel}
        </div>
      </TooltipProvider>
    </header>
  )
}
