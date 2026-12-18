import { useState, type ReactNode } from 'react'
import { useSettingsStore } from '@/features/settings/model/settingsStore'
import { ShortcutsList } from './ShortcutsList'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

/**
 * File/workspace actions the panel exposes in its UI, injected by the
 * composition root. The settings feature sits below mindmap and workspace, so
 * it emits intents instead of reaching up into them.
 */
export interface SettingsFileActions {
  workspacePath: string | null
  restoreLastWorkspaceOnLaunch: boolean
  setRestoreLastWorkspaceOnLaunch: (enabled: boolean) => void
  openWorkspaceDirectory: () => void
  openFile: () => void
  saveActiveFile: () => void
  saveActiveFileAs: () => void
}

type SettingsSectionId = 'about' | 'workspace' | 'editor'

const SETTINGS_SECTIONS: { id: SettingsSectionId; label: string; description: string }[] = [
  { id: 'about', label: 'About', description: 'Version and basic info' },
  { id: 'workspace', label: 'Files & Workspace', description: 'Repository and document behavior' },
  { id: 'editor', label: 'Editor', description: 'Saving and shortcuts' },
]

const AUTO_SAVE_OPTIONS = [
  { value: 5_000, label: '5 seconds' },
  { value: 10_000, label: '10 seconds' },
  { value: 30_000, label: '30 seconds' },
  { value: 60_000, label: '1 minute' },
]

function SettingsCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3.5 rounded-[14px] border bg-white/55 p-[1.1rem]">
      <h3 className="text-[0.72rem] font-semibold uppercase tracking-[0.06em] text-muted-foreground/70">
        {title}
      </h3>
      {children}
    </section>
  )
}

function SettingsRow({
  label,
  value,
  hint,
  children,
}: {
  label: string
  value?: ReactNode
  hint?: ReactNode
  children?: ReactNode
}) {
  return (
    <div className="flex flex-col gap-3 border-t pt-3.5 first:border-t-0 first:pt-0 md:flex-row md:items-center md:justify-between">
      <div className="min-w-0">
        <div className="text-sm font-semibold text-foreground">{label}</div>
        {value && <div className="mt-0.5 text-base text-foreground">{value}</div>}
        {hint && <div className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{hint}</div>}
      </div>
      {children && <div className="flex shrink-0 items-center gap-2">{children}</div>}
    </div>
  )
}

export function SettingsPanel({ fileActions }: { fileActions: SettingsFileActions }) {
  const [activeSection, setActiveSection] = useState<SettingsSectionId>('about')
  const autoSaveIntervalMs = useSettingsStore((s) => s.autoSaveIntervalMs)
  const setAutoSaveIntervalMs = useSettingsStore((s) => s.setAutoSaveIntervalMs)
  const {
    workspacePath,
    restoreLastWorkspaceOnLaunch,
    setRestoreLastWorkspaceOnLaunch,
    openWorkspaceDirectory,
    openFile,
    saveActiveFile,
    saveActiveFileAs,
  } = fileActions

  return (
    <Tabs
      value={activeSection}
      onValueChange={(value) => setActiveSection(value as SettingsSectionId)}
      orientation="vertical"
      className="flex h-full min-h-0"
    >
      <aside className="flex w-[200px] shrink-0 flex-col gap-2 border-r p-4 pl-5 max-md:w-auto max-md:border-b max-md:border-r-0 max-md:p-3">
        <TabsList
          aria-label="Settings sections"
          className="flex h-auto w-full flex-col items-stretch justify-start gap-0.5 bg-transparent p-0 max-md:flex-row max-md:flex-wrap"
        >
          {SETTINGS_SECTIONS.map((section) => (
            <TabsTrigger
              key={section.id}
              value={section.id}
              className="h-auto flex-col items-start rounded-lg px-2.5 py-2 text-left shadow-none data-[state=active]:shadow-none max-md:flex-1 max-md:basis-[calc(50%-0.25rem)]"
            >
              <span className="text-[0.84rem] font-semibold text-foreground">{section.label}</span>
              <span className="mt-0.5 text-[0.7rem] font-normal text-muted-foreground">
                {section.description}
              </span>
            </TabsTrigger>
          ))}
        </TabsList>
      </aside>

      <ScrollArea className="min-w-0 flex-1">
        <div className="flex flex-col gap-3.5 p-5 max-md:p-3">
          <TabsContent value="about" className="m-0 flex flex-col gap-3.5">
            <SettingsCard title="About the app">
              <SettingsRow
                label="Current version"
                value="0.0.0"
                hint="This is a desktop preview build."
              />
              <Separator />
              <SettingsRow
                label="Workspace status"
                value={workspacePath ? 'Workspace open' : 'No workspace open'}
                hint={workspacePath ?? 'No local repository selected yet'}
              />
              <Separator />
              <SettingsRow
                label="Troubleshooting logs"
                hint="When something goes wrong, open the log directory and send the log files to the developer."
              >
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void window.mindlane?.shell.openLogs()}
                >
                  Open log directory
                </Button>
              </SettingsRow>
            </SettingsCard>
          </TabsContent>

          <TabsContent value="workspace" className="m-0 flex flex-col gap-3.5">
            <SettingsCard title="Files & Workspace">
              <SettingsRow
                label="Current repository"
                value={workspacePath ?? 'No local repository open'}
                hint="Switching repositories auto-saves the current edits first."
              >
                <Button type="button" size="sm" onClick={openWorkspaceDirectory}>
                  Switch repository
                </Button>
              </SettingsRow>
              <Separator />
              <SettingsRow
                label="Restore on launch"
                value="Open the last workspace and file"
                hint="Restores the previous work context when the app restarts."
              >
                <div className="flex items-center gap-2">
                  <Switch
                    id="restore-last-workspace"
                    checked={restoreLastWorkspaceOnLaunch}
                    onCheckedChange={setRestoreLastWorkspaceOnLaunch}
                  />
                  <span className="text-sm font-medium">
                    {restoreLastWorkspaceOnLaunch ? 'On' : 'Off'}
                  </span>
                </div>
              </SettingsRow>
              <Separator />
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="outline" size="sm" onClick={openFile}>
                  Open file
                </Button>
                <Button type="button" variant="outline" size="sm" onClick={saveActiveFile}>
                  Save now
                </Button>
                <Button type="button" variant="outline" size="sm" onClick={saveActiveFileAs}>
                  Save As
                </Button>
              </div>
            </SettingsCard>
          </TabsContent>

          <TabsContent value="editor" className="m-0 flex flex-col gap-3.5">
            <SettingsCard title="Editor">
              <SettingsRow
                label="Auto save"
                hint="Only applies to documents that already have a real file path."
              >
                <Select
                  value={String(autoSaveIntervalMs)}
                  onValueChange={(value) => setAutoSaveIntervalMs(Number(value))}
                >
                  <SelectTrigger className="w-[140px]" aria-label="Auto save interval">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {AUTO_SAVE_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={String(option.value)}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </SettingsRow>
              <Separator />
              <SettingsRow
                label="Shortcuts"
                hint="Every mindmap and app-level shortcut is listed here."
              />
              <ShortcutsList />
              <div className="text-xs leading-relaxed text-muted-foreground">
                Unsaved drafts are auto-saved first when you switch repositories or open another
                file, so the flow is not interrupted over and over.
              </div>
            </SettingsCard>
          </TabsContent>
        </div>
      </ScrollArea>
    </Tabs>
  )
}
