import { useId } from 'react'
import { Modal } from '@/shared/components/Modal'
import { Button } from '@/components/ui/button'

interface ConfirmDialogProps {
  title: string
  message: string
  confirmLabel?: string
  danger?: boolean
  onConfirm: () => void
  onCancel: () => void
}

export function ConfirmDialog({
  title,
  message,
  confirmLabel = 'Confirm',
  danger,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const titleId = useId()

  return (
    <Modal
      labelledBy={titleId}
      onCancel={onCancel}
      onSubmit={onConfirm}
      panelClassName="gap-4 rounded-[18px] p-6"
    >
      <div className="text-xs font-medium tracking-wide text-muted-foreground/70">
        Confirm action
      </div>
      <h2 id={titleId} className="text-xl font-semibold tracking-tight">
        {title}
      </h2>
      <p className="text-sm leading-relaxed text-muted-foreground">{message}</p>
      <div className="flex justify-end gap-2.5 pt-1">
        <Button type="button" variant="outline" className="rounded-full px-4" onClick={onCancel}>
          Cancel
        </Button>
        <Button
          type="button"
          variant={danger ? 'destructive' : 'default'}
          className="rounded-full px-4"
          onClick={onConfirm}
        >
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  )
}
