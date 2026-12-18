import { ReactFlowProvider } from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import type { CSSProperties } from 'react'
import { MindmapToolbar } from './Toolbar'
import { MindmapCanvas } from './Canvas'
import { MindmapContextMenu } from './ContextMenu'
import { HiddenThumbnailFlow } from './HiddenThumbnailFlow'
import { StylePanel } from './StylePanel'
import { useActiveMindmapStore } from '@/features/mindmap/hooks/useActiveOpenFile'
import { useMindmapView } from '@/features/mindmap/hooks/useMindmapView'
import type { ColorSchemeId } from '@/features/mindmap/theme/types'

type MindmapViewProps = {
  onSwitchWorkspace: () => void
  onOpenSettings: () => void
  syncAfterFileSaved: (filePath: string) => Promise<void>
  updateFilePreviewUrl: (filePath: string, previewUrl: string) => void
}

const CANVAS_THEMES: Record<ColorSchemeId, { bg: string; dot: string }> = {
  default: { bg: '#f8f8f8', dot: 'rgba(0, 0, 0, 0.06)' },
  rainbow: { bg: '#fafafa', dot: 'rgba(0, 0, 0, 0.06)' },
  warm: { bg: '#f5f4f2', dot: 'rgba(0, 0, 0, 0.07)' },
  ocean: { bg: '#eef6fb', dot: 'rgba(13, 45, 69, 0.07)' },
  forest: { bg: '#edf5ec', dot: 'rgba(26, 51, 32, 0.07)' },
  sunset: { bg: '#fdf3ea', dot: 'rgba(61, 31, 10, 0.07)' },
  night: { bg: '#1a1b2e', dot: 'rgba(255, 255, 255, 0.04)' },
}

function MindmapWorkspace({
  onSwitchWorkspace,
  onOpenSettings,
  syncAfterFileSaved,
  updateFilePreviewUrl,
}: MindmapViewProps) {
  const view = useMindmapView({ syncAfterFileSaved, updateFilePreviewUrl })
  const { visualVariant, colorScheme } = useActiveMindmapStore((s) => s.style)
  const canvasTheme = CANVAS_THEMES[colorScheme] ?? CANVAS_THEMES.default
  const canvasStyle = {
    '--canvas-bg': canvasTheme.bg,
    '--canvas-dot': canvasTheme.dot,
  } as CSSProperties

  return (
    <div
      className="relative flex h-full min-h-0 flex-col bg-card text-foreground"
      data-map-style={visualVariant}
      data-color-scheme={colorScheme}
    >
      <MindmapToolbar
        onAddChild={view.actions.addChild}
        onAddSibling={view.actions.addSibling}
        onRemove={view.actions.removeSelected}
        onUndo={view.actions.undo}
        onRedo={view.actions.redo}
        onOpenSettings={onOpenSettings}
        onSwitchWorkspace={onSwitchWorkspace}
        onSave={view.actions.save}
        onCenterRoot={() => void view.actions.centerRoot()}
        onToggleStylePanel={view.actions.toggleStylePanel}
        canAddChild={view.canAddChild}
        canAddSibling={view.canAddSibling}
        canRemove={view.canRemove}
        canUndo={view.canUndo}
        canRedo={view.canRedo}
        stylePanelOpen={view.stylePanelOpen}
        stylePanel={
          view.stylePanelOpen ? <StylePanel onClose={view.actions.closeStylePanel} /> : null
        }
      />
      <div className="relative min-h-0 flex-1" style={canvasStyle}>
        <MindmapCanvas
          nodes={view.nodes}
          edges={view.edges}
          nodeTypes={view.nodeTypes}
          edgeTypes={view.edgeTypes}
          {...view.canvas}
        />
        <MindmapContextMenu
          menu={view.contextMenu}
          onClose={view.actions.closeContextMenu}
          onAddChild={view.actions.addChild}
          onAddSibling={view.actions.addSibling}
          onAddParent={view.actions.addParent}
          onRemove={view.actions.removeSelected}
          onRemoveNodeOnly={view.actions.removeNodeOnly}
          onReset={view.actions.reset}
          onInsertImage={view.actions.insertImage}
          canAddSibling={view.canAddSibling}
          canAddParent={view.canAddParent}
          canRemove={view.canRemove}
          canRemoveNodeOnly={view.canRemoveNodeOnly}
        />
      </div>
      <div
        ref={view.hiddenFlowRef}
        aria-hidden="true"
        className="pointer-events-none fixed left-0 top-0 -z-10 h-[800px] w-[1200px] opacity-0"
      >
        <ReactFlowProvider>
          <HiddenThumbnailFlow
            nodes={view.nodes}
            edges={view.edges}
            nodeTypes={view.nodeTypes}
            edgeTypes={view.edgeTypes}
            onInit={view.hiddenRfInstanceRef}
          />
        </ReactFlowProvider>
      </div>
    </div>
  )
}

export function MindmapView(props: MindmapViewProps) {
  return (
    <ReactFlowProvider>
      <MindmapWorkspace {...props} />
    </ReactFlowProvider>
  )
}
