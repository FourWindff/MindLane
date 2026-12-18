import type { MindmapOperationController } from '@/features/mindmap/model/operationController'
import type { ShortcutRow } from '@/shared/shortcuts/useRegisterShortcut'

type MindmapShortcutContext = {
  controller: MindmapOperationController
  selectedId: string | null
  canAddSibling: boolean
  save: () => Promise<void>
}

/**
 * Mindmap shortcut table: one row = combo -> one action.
 * The table itself is recomputed on every render; the registry side only remounts on a metadata
 * signature change, and handlers always read the latest table.
 */
export function shortcutRows({
  controller,
  selectedId,
  canAddSibling,
  save,
}: MindmapShortcutContext): ShortcutRow[] {
  return [
    ['mindmap.addChild', 'mod+enter', 'Add child topic', controller.addChild],
    [
      'mindmap.addSibling',
      'mod+shift+enter',
      'Add sibling topic',
      () => controller.addSibling(),
      { enabled: () => canAddSibling },
    ],
    [
      'mindmap.delete',
      'delete',
      'Delete the selected node (with its subtree)',
      controller.removeSelected,
    ],
    [
      'mindmap.backspace',
      'backspace',
      'Delete the selected node (with its subtree)',
      controller.removeSelected,
    ],
    [
      'mindmap.edit',
      'f2',
      'Edit the selected node',
      () => {
        if (selectedId) controller.startEditing(selectedId)
      },
    ],
    ['mindmap.reset', 'mod+shift+r', 'Reset to the sample mindmap', controller.reset],
    ['mindmap.navLeft', 'arrowleft', 'Select the parent node', controller.navigateLeft],
    [
      'mindmap.navRight',
      'arrowright',
      'Select the child node (remembers the last one)',
      controller.navigateRight,
    ],
    ['mindmap.navUp', 'arrowup', 'Select the sibling above', controller.navigateUp],
    ['mindmap.navDown', 'arrowdown', 'Select the sibling below', controller.navigateDown],
    [
      'mindmap.centerRoot',
      'mod+0',
      'Back to the central topic',
      () => void controller.centerRoot(),
    ],
    ['mindmap.undo', 'mod+z', 'Undo', controller.undo],
    ['mindmap.redo', 'mod+shift+z', 'Redo', controller.redo],
    ['mindmap.save', 'mod+s', 'Save file', () => void save(), { preventWhenTyping: false }],
  ]
}
