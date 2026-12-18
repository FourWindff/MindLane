import { useId, useRef, useState } from 'react'
import { Modal } from '@/shared/components/Modal'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

interface TextPromptDialogProps {
  /** Small caption at the top of the panel */
  label: string
  title: string
  subtitle?: string
  placeholder?: string
  confirmLabel?: string
  initialValue?: string
  selectInitial?: boolean
  canSubmit?: (value: string) => boolean
  disabled?: boolean
  onConfirm: (value: string) => void
  onCancel: () => void
  backdropClassName?: string
}

export function TextPromptDialog({
  label,
  title,
  subtitle,
  placeholder,
  confirmLabel = 'Confirm',
  initialValue = '',
  selectInitial,
  canSubmit,
  disabled,
  onConfirm,
  onCancel,
  backdropClassName,
}: TextPromptDialogProps) {
  const [value, setValue] = useState(initialValue)
  const inputRef = useRef<HTMLInputElement>(null)
  const titleId = useId()
  const inputId = useId()
  const trimmed = value.trim()
  const canConfirm = trimmed.length > 0 && (canSubmit?.(trimmed) ?? true)

  const submit = () => {
    if (canConfirm && !disabled) onConfirm(trimmed)
  }

  return (
    <Modal
      labelledBy={titleId}
      onCancel={onCancel}
      onSubmit={submit}
      initialFocusRef={inputRef}
      selectInitial={selectInitial}
      backdropClassName={backdropClassName}
      panelClassName="gap-4 rounded-[18px] p-6"
    >
      <div className="text-xs font-medium tracking-wide text-muted-foreground/70">{label}</div>
      <h2 id={titleId} className="text-xl font-semibold tracking-tight">
        {title}
      </h2>
      {subtitle && <p className="text-sm leading-relaxed text-muted-foreground">{subtitle}</p>}
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={inputId} className="sr-only">
          {title}
        </Label>
        <Input
          id={inputId}
          ref={inputRef}
          className="h-11 rounded-xl bg-muted/50 px-3.5 focus-visible:ring-2"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder={placeholder}
        />
      </div>
      <div className="flex justify-end gap-2.5 pt-1">
        <Button
          type="button"
          variant="outline"
          className="rounded-full px-4"
          onClick={onCancel}
          disabled={disabled}
        >
          Cancel
        </Button>
        <Button
          type="button"
          className="rounded-full px-4"
          onClick={submit}
          disabled={disabled || !canConfirm}
        >
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  )
}
