import { ContextMenu, type MenuEntry } from '@/shared/components/ContextMenu'

export type ContextMenuState =
  { scope: 'closed' } | { clientX: number; clientY: number; scope: 'node'; nodeId: string }

type ContextMenuProps = {
  menu: ContextMenuState
  onClose: () => void
  onAddChild: () => void
  onAddSibling: (mode: 'above' | 'below' | 'end') => void
  onAddParent: () => void
  onRemove: () => void
  onRemoveNodeOnly: (nodeId: string) => void
  onReset: () => void
  onInsertImage: () => void
  canAddSibling: boolean
  canAddParent: boolean
  canRemove: boolean
  canRemoveNodeOnly: boolean
}

export function MindmapContextMenu({
  menu,
  onClose,
  onAddChild,
  onAddSibling,
  onAddParent,
  onRemove,
  onRemoveNodeOnly,
  onReset,
  onInsertImage,
  canAddSibling,
  canAddParent,
  canRemove,
  canRemoveNodeOnly,
}: ContextMenuProps) {
  if (menu.scope === 'closed') return null

  const items: MenuEntry[] = [
    { label: 'Child topic', onClick: onAddChild, disabled: false },
    { label: 'Add parent node', onClick: onAddParent, disabled: !canAddParent },
    {
      label: 'Insert sibling above',
      onClick: () => onAddSibling('above'),
      disabled: !canAddSibling,
    },
    {
      label: 'Insert sibling below',
      onClick: () => onAddSibling('below'),
      disabled: !canAddSibling,
    },
    {
      label: 'Insert sibling (at end)',
      onClick: () => onAddSibling('end'),
      disabled: !canAddSibling,
    },
    { label: 'Insert image', onClick: onInsertImage, disabled: false },
    {
      label: 'Delete node only',
      onClick: () => onRemoveNodeOnly(menu.nodeId),
      disabled: !canRemoveNodeOnly,
      modifier: 'danger',
    },
    {
      label: 'Delete subtree',
      onClick: onRemove,
      disabled: !canRemove,
      modifier: 'danger',
    },
    'separator',
    { label: 'Reset', onClick: onReset, disabled: false, modifier: 'muted' },
  ]

  return (
    <ContextMenu
      x={menu.clientX}
      y={menu.clientY}
      ariaLabel="Mindmap menu"
      items={items}
      onClose={onClose}
    />
  )
}
