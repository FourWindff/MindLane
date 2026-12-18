import { useEffect, useState, type CSSProperties } from 'react'
import { MindmapView } from '@/features/mindmap/components/View'
import { useActiveMindmapStore } from '@/features/mindmap/hooks/useActiveOpenFile'
import { SettingsModal } from '@/features/settings/components/SettingsModal'
import type { SettingsFileActions } from '@/features/settings/components/SettingsPanel'
import { loadSettingsFromBackend, useSettingsStore } from '@/features/settings/model/settingsStore'
import { WorkspaceHome } from '@/features/workspace/components/WorkspaceHome'
import { FileManager } from '@/features/workspace/components/FileManager'
import {
  initializeWorkspaceSession,
  saveCurrentDocumentSilently,
  useWorkspaceStore,
} from '@/features/workspace/store'
import { AppWindowBar } from '@/app/shell/components/AppWindowBar'
import { AppToolbar } from '@/app/shell/components/AppToolbar'
import { MindmapEditorProvider } from '@/features/mindmap/components/EditorProvider'
import { useShortcuts } from '@/shared/shortcuts/useRegisterShortcut'
import { openFileRegistry } from '@/features/mindmap/model/openFileRegistry'
import { saveOpenFile } from '@/features/mindmap/model/saveOpenFile'
import { reportRendererError } from '@/shared/lib/reportRendererError'
import { Button } from '@/components/ui/button'
import { TooltipProvider } from '@/components/ui/tooltip'

type SyncAfterFileSaved = (filePath: string) => Promise<void>

/** Settings panel "open file": dialog → load into the registry → sync the workspace tree. */
async function openFileFromDialog(syncAfterFileSaved: SyncAfterFileSaved): Promise<void> {
  const result = await window.mindlane?.file.open()
  if (!result?.ok) return
  const instance = openFileRegistry.getOrCreate(result.data.filePath)
  instance.load(result.data.filePath, result.data.data, null)
  openFileRegistry.setActive(result.data.filePath)
  await syncAfterFileSaved(result.data.filePath)
}

/** Settings panel "save now": the shared save protocol (dirty check + error routing). */
async function saveActiveFile(syncAfterFileSaved: SyncAfterFileSaved): Promise<void> {
  const instance = openFileRegistry.getActive()
  if (!instance) return
  await saveOpenFile(instance.store, {
    syncAfterFileSaved,
    onError: reportRendererError,
  })
}

/** Settings panel "save as": dialog → load the new path → sync the workspace tree. */
async function saveActiveFileAs(
  workspacePath: string | null,
  syncAfterFileSaved: SyncAfterFileSaved,
): Promise<void> {
  const instance = openFileRegistry.getActive()
  if (!instance) return
  const result = await window.mindlane?.file.saveAs({
    data: instance.store.getState().toMindLaneFile(),
  })
  if (!result?.ok) return
  const next = openFileRegistry.getOrCreate(result.data.filePath)
  next.load(result.data.filePath, result.data.data, workspacePath)
  openFileRegistry.setActive(result.data.filePath)
  await syncAfterFileSaved(result.data.filePath)
}

function WorkspaceEmptyState() {
  const busy = useWorkspaceStore((s) => s.busy)
  const openWorkspaceDirectory = useWorkspaceStore((s) => s.openWorkspaceDirectory)
  const createMindLaneFile = useWorkspaceStore((s) => s.createMindLaneFile)

  return (
    <div className="flex flex-1 items-center justify-center p-8">
      <div className="flex w-full max-w-[560px] flex-col gap-4 rounded-[28px] border bg-card p-8 shadow-glass">
        <div className="text-xs uppercase tracking-[0.08em] text-muted-foreground/70">
          Workspace ready
        </div>
        <h2 className="text-xl leading-tight tracking-tight">
          Select a .mindlane file to start editing
        </h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The left side lists documents in the current working directory. You can also edit on a
          blank canvas first, then save it into the current repository with "Save As".
        </p>
        <div className="flex flex-wrap gap-3">
          <Button
            type="button"
            className="rounded-full px-5"
            onClick={() => void createMindLaneFile('Untitled')}
            disabled={busy}
          >
            New .mindlane file
          </Button>
          <Button
            type="button"
            variant="outline"
            className="rounded-full px-5"
            onClick={() => void openWorkspaceDirectory()}
            disabled={busy}
          >
            Switch repository
          </Button>
        </div>
      </div>
    </div>
  )
}

function AppContent() {
  const [fileManagerOpen, setFileManagerOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const loaded = useSettingsStore((s) => s.loaded)
  const workspaceInitialized = useWorkspaceStore((s) => s.initialized)
  const workspaceInitializing = useWorkspaceStore((s) => s.initializing)
  const workspacePath = useWorkspaceStore((s) => s.workspacePath)
  const switchWorkspace = useWorkspaceStore((s) => s.openWorkspaceDirectory)
  const syncAfterFileSaved = useWorkspaceStore((s) => s.syncAfterFileSaved)
  const updateFilePreviewUrl = useWorkspaceStore((s) => s.updateFilePreviewUrl)
  const restoreLastWorkspaceOnLaunch = useWorkspaceStore((s) => s.restoreLastWorkspaceOnLaunch)
  const setRestoreLastWorkspaceOnLaunch = useWorkspaceStore(
    (s) => s.setRestoreLastWorkspaceOnLaunch,
  )
  const settingsFileActions: SettingsFileActions = {
    workspacePath,
    restoreLastWorkspaceOnLaunch,
    setRestoreLastWorkspaceOnLaunch: (enabled) => void setRestoreLastWorkspaceOnLaunch(enabled),
    openWorkspaceDirectory: () => void switchWorkspace(),
    openFile: () => void openFileFromDialog(syncAfterFileSaved),
    saveActiveFile: () => void saveActiveFile(syncAfterFileSaved),
    saveActiveFileAs: () => void saveActiveFileAs(workspacePath, syncAfterFileSaved),
  }
  const hasDocumentOpen = useActiveMindmapStore((s) => s.hasDocumentOpen)
  const filePath = useActiveMindmapStore((s) => s.filePath)

  useEffect(() => {
    void loadSettingsFromBackend()
  }, [])

  useEffect(() => {
    return window.mindlane?.window.onBeforeClose(() => {
      void saveCurrentDocumentSilently().finally(() => {
        window.mindlane?.window.closeConfirmed()
      })
    })
  }, [])

  useEffect(() => {
    if (!loaded || workspaceInitialized || workspaceInitializing) return
    void initializeWorkspaceSession()
  }, [loaded, workspaceInitialized, workspaceInitializing])

  useShortcuts(
    [
      ['app.openSettings', 'mod+comma', 'Open settings', () => setSettingsOpen(true)],
      [
        'app.openFileManager',
        'mod+shift+f',
        'Open file manager',
        () => setFileManagerOpen((open) => !open),
      ],
    ],
    { group: 'app', preventWhenTyping: false },
  )

  return (
    <TooltipProvider delayDuration={200}>
      <div className="flex h-full min-h-0 flex-col bg-background">
        <AppWindowBar />
        <div className="flex min-h-0 min-w-0 flex-1 overflow-hidden">
          {!loaded || !workspaceInitialized ? (
            <div className="flex flex-1 items-center justify-center bg-background">
              <span className="text-sm text-muted-foreground">Loading configuration…</span>
            </div>
          ) : !workspacePath ? (
            <WorkspaceHome />
          ) : (
            <div className="flex min-h-0 min-w-0 flex-1 bg-background">
              <main
                className="relative flex min-h-0 min-w-0 flex-1 flex-col bg-card"
                style={
                  {
                    '--app-toolbar-right': filePath ? '227px' : '58px',
                  } as CSSProperties
                }
              >
                <AppToolbar
                  onOpenFileManager={() => setFileManagerOpen(true)}
                  fileManagerOpen={fileManagerOpen}
                  filePath={filePath ?? undefined}
                />
                {hasDocumentOpen ? (
                  <MindmapView
                    onSwitchWorkspace={() => void switchWorkspace()}
                    onOpenSettings={() => setSettingsOpen(true)}
                    syncAfterFileSaved={syncAfterFileSaved}
                    updateFilePreviewUrl={updateFilePreviewUrl}
                  />
                ) : (
                  <WorkspaceEmptyState />
                )}
              </main>
              <SettingsModal
                open={settingsOpen}
                onClose={() => setSettingsOpen(false)}
                fileActions={settingsFileActions}
              />
              <FileManager isOpen={fileManagerOpen} onClose={() => setFileManagerOpen(false)} />
            </div>
          )}
        </div>
      </div>
    </TooltipProvider>
  )
}

export function App() {
  return (
    <MindmapEditorProvider>
      <AppContent />
    </MindmapEditorProvider>
  )
}
