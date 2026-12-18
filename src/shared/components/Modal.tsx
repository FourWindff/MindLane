import { useEffect, type ReactNode, type RefObject } from 'react'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { cn } from '@/lib/utils'

interface ModalProps {
  /** Id of the title element, wired to `aria-labelledby` */
  labelledBy: string
  /** Escape and backdrop clicks both route here */
  onCancel: () => void
  /** Enter submits; without it Enter is not intercepted (e.g. while busy) */
  onSubmit?: () => void
  /** Element to focus after mount; without it focus is left alone */
  initialFocusRef?: RefObject<HTMLInputElement | null>
  /** Select the initial value on focus */
  selectInitial?: boolean
  /** Extra classes for the overlay (e.g. positioning inside a container) */
  backdropClassName?: string
  /** Extra classes for the dialog panel */
  panelClassName?: string
  panelRef?: RefObject<HTMLDivElement>
  children: ReactNode
}

export function Modal({
  labelledBy,
  onCancel,
  onSubmit,
  initialFocusRef,
  selectInitial,
  backdropClassName,
  panelClassName,
  panelRef,
  children,
}: ModalProps) {
  useEffect(() => {
    if (!initialFocusRef) return
    const timer = window.setTimeout(() => {
      const input = initialFocusRef.current
      input?.focus()
      if (selectInitial) input?.select()
    }, 0)
    return () => window.clearTimeout(timer)
  }, [initialFocusRef, selectInitial])

  return (
    <Dialog open onOpenChange={(open) => (!open ? onCancel() : undefined)}>
      <DialogContent
        ref={panelRef}
        aria-labelledby={labelledBy}
        hideClose
        overlayClassName={cn('bg-foreground/20 backdrop-blur-md', backdropClassName)}
        className={cn(
          'w-[min(420px,calc(100%-2rem))] max-w-none gap-4 rounded-2xl border bg-background p-6 shadow-glass-lifted',
          panelClassName,
        )}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && onSubmit) {
            event.preventDefault()
            onSubmit()
          }
        }}
      >
        {children}
      </DialogContent>
    </Dialog>
  )
}
