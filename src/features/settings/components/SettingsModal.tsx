import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'
import { Modal } from '@/shared/components/Modal'
import { Button } from '@/components/ui/button'
import { SettingsPanel, type SettingsFileActions } from './SettingsPanel'

type Props = {
  open: boolean
  onClose: () => void
  fileActions: SettingsFileActions
}

export function SettingsModal({ open, onClose, fileActions }: Props) {
  const panelRef = useRef<HTMLDivElement>(null)

  // Focus the first control after the dialog opens.
  useEffect(() => {
    if (!open) return
    const timer = window.setTimeout(() => {
      const target = panelRef.current?.querySelector('button, input, [role="combobox"]')
      if (target instanceof HTMLElement) {
        target.focus()
      }
    }, 0)
    return () => window.clearTimeout(timer)
  }, [open])

  if (!open) return null

  return (
    <Modal
      labelledBy="settings-modal-title"
      onCancel={onClose}
      panelRef={panelRef}
      panelClassName="flex h-[700px] max-h-[calc(100dvh-3rem)] w-[min(960px,calc(100vw-3rem))] max-w-none flex-col gap-0 overflow-hidden rounded-[20px] border-white/70 bg-white/85 p-0 shadow-glass-lifted backdrop-blur-2xl max-md:h-[calc(100dvh-1.5rem)] max-md:w-[calc(100vw-1.5rem)] max-md:max-h-[calc(100dvh-1.5rem)] max-md:rounded-2xl"
    >
      <div className="flex shrink-0 items-center justify-between gap-4 border-b px-5 py-2.5 pl-5">
        <h2 id="settings-modal-title" className="text-[0.95rem] font-semibold tracking-tight">
          Settings
        </h2>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="rounded-lg text-muted-foreground"
          onClick={onClose}
          aria-label="Close"
        >
          <X className="h-[18px] w-[18px]" strokeWidth={2} />
        </Button>
      </div>
      <div className="min-h-0 flex-1 overflow-hidden">
        <SettingsPanel fileActions={fileActions} />
      </div>
    </Modal>
  )
}
