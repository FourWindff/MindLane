import { Clock3, FolderOpen, Plus } from 'lucide-react'
import { useState } from 'react'
import { TextPromptDialog } from '@/features/workspace/components/TextPromptDialog'
import { Button } from '@/components/ui/button'
import { useWorkspaceStore } from '../store'

function workspaceName(workspacePath: string): string {
  const normalizedPath = workspacePath.replace(/\\/g, '/')
  const parts = normalizedPath.split('/').filter(Boolean)
  return parts[parts.length - 1] ?? workspacePath
}

export function WorkspaceHome() {
  const [createOpen, setCreateOpen] = useState(false)
  const busy = useWorkspaceStore((s) => s.busy)
  const recentWorkspacePaths = useWorkspaceStore((s) => s.recentWorkspacePaths)
  const lastError = useWorkspaceStore((s) => s.lastError)
  const clearError = useWorkspaceStore((s) => s.clearError)
  const openWorkspaceDirectory = useWorkspaceStore((s) => s.openWorkspaceDirectory)
  const createWorkspaceDirectory = useWorkspaceStore((s) => s.createWorkspaceDirectory)
  const switchWorkspace = useWorkspaceStore((s) => s.switchWorkspace)

  const handleCreateWorkspace = async (name: string) => {
    const ok = await createWorkspaceDirectory(name)
    if (ok) setCreateOpen(false)
  }

  return (
    <section className="relative flex h-full flex-1 items-center justify-center overflow-auto p-8">
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(0,0,0,0.04),transparent_28%),radial-gradient(circle_at_82%_22%,rgba(0,0,0,0.03),transparent_24%),radial-gradient(circle_at_50%_80%,rgba(0,0,0,0.025),transparent_22%)]"
        aria-hidden
      />
      <div className="relative z-10 grid w-full max-w-[980px] grid-cols-1 justify-center gap-4 lg:grid-cols-[minmax(260px,320px)_minmax(360px,560px)]">
        <div className="flex max-h-[560px] min-h-0 flex-col rounded-3xl border bg-card p-4 pb-5 shadow-glass">
          <div className="text-xs uppercase tracking-[0.08em] text-muted-foreground/70">
            Recently opened
          </div>
          <h2 className="mt-1 text-xl font-semibold leading-tight tracking-tight">
            Workspace directories
          </h2>
          {recentWorkspacePaths.length > 0 ? (
            <div className="mt-4 flex flex-col gap-2.5 overflow-auto">
              {recentWorkspacePaths.map((workspacePath) => (
                <button
                  key={workspacePath}
                  type="button"
                  className="flex flex-col gap-1 rounded-2xl border bg-card px-3.5 py-3 text-left transition-colors hover:bg-muted/70 disabled:cursor-not-allowed disabled:opacity-50"
                  onClick={() => void switchWorkspace(workspacePath)}
                  disabled={busy}
                >
                  <span className="flex items-center gap-2 font-semibold">
                    <Clock3 className="h-3.5 w-3.5 text-muted-foreground" />
                    {workspaceName(workspacePath)}
                  </span>
                  <span className="truncate text-xs text-muted-foreground">{workspacePath}</span>
                </button>
              ))}
            </div>
          ) : (
            <div className="mt-4 rounded-2xl border border-dashed bg-muted/40 p-3.5 text-sm leading-relaxed text-muted-foreground">
              No recently opened workspace directories yet. Create a repository or open a local one
              first.
            </div>
          )}
        </div>

        <div className="flex min-h-[560px] flex-col items-start justify-center gap-4 rounded-3xl border bg-card p-6">
          <img
            className="block h-[88px] w-[88px] object-contain"
            src="/assets/mindlane-logo.svg"
            alt="MindLane logo"
          />
          <div className="flex max-w-[420px] flex-col gap-2">
            <div className="text-xs uppercase tracking-[0.08em] text-muted-foreground/70">
              MindLane
            </div>
            <h1 className="text-[1.9rem] font-semibold leading-tight tracking-tight">
              Manage your mindmap files around workspace directories
            </h1>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Once you open a workspace directory, only the available `.mindlane` documents are
              shown; on the next launch the last repository and file are restored automatically.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button
              type="button"
              className="rounded-full px-5"
              onClick={() => setCreateOpen(true)}
              disabled={busy}
            >
              <Plus />
              Create a new repository
            </Button>
            <Button
              type="button"
              variant="outline"
              className="rounded-full px-5"
              onClick={() => void openWorkspaceDirectory()}
              disabled={busy}
            >
              <FolderOpen />
              Open a local repository
            </Button>
          </div>
          {lastError && (
            <div
              className="flex w-full items-center justify-between gap-4 rounded-xl border border-destructive/15 bg-destructive/5 px-4 py-3 text-sm text-destructive"
              role="alert"
            >
              <span>{lastError}</span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 px-2 text-muted-foreground"
                onClick={clearError}
              >
                Close
              </Button>
            </div>
          )}
        </div>
      </div>
      {createOpen && (
        <TextPromptDialog
          label="New repository"
          title="Repository name"
          subtitle="After you confirm the name, you pick a parent folder and the workspace is created there with the same name."
          placeholder="e.g. My knowledge base"
          confirmLabel="Choose location"
          disabled={busy}
          onConfirm={(name) => void handleCreateWorkspace(name)}
          onCancel={() => setCreateOpen(false)}
        />
      )}
    </section>
  )
}
