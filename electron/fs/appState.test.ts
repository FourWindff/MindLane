import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { AppState } from './appState.js'

describe('AppState', () => {
  let tmpDir: string
  let appState: AppState

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ml-appstate-'))
    appState = new AppState(tmpDir)
  })

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true })
  })

  it('starts from defaults and deep merges editor settings', async () => {
    const result = await appState.update({
      editor: { autoSaveIntervalMs: 10000 },
      restoreLastWorkspaceOnLaunch: false,
    })
    expect(result.ok).toBe(true)

    const settings = await appState.load()
    expect(settings.editor).toEqual({ autoSaveIntervalMs: 10000 })
    expect(settings.restoreLastWorkspaceOnLaunch).toBe(false)
    expect(settings.recentFilesMax).toBe(10)
  })

  it('drops legacy settings keys and AI-only fields when saving', async () => {
    fs.writeFileSync(
      path.join(tmpDir, 'settings.json'),
      JSON.stringify({
        apiKey: 'legacy-global-key',
        lastOpenedFilePath: '/old/file.mindlane',
        providerConfigs: { dashscope: { apiKey: 'provider-key' } },
        chatModel: 'old-model',
        palaceArtworkStyle: 'raster',
        activeProviders: { chat: 'dashscope' },
      }),
    )

    const result = await appState.update({ restoreLastWorkspaceOnLaunch: false })
    expect(result.ok).toBe(true)

    const raw = fs.readFileSync(path.join(tmpDir, 'settings.json'), 'utf-8')
    const parsed = JSON.parse(raw)

    expect(parsed.restoreLastWorkspaceOnLaunch).toBe(false)
    expect(parsed.lastOpenedFilePath).toBeUndefined()
    expect(parsed.apiKey).toBeUndefined()
    expect(parsed.providerConfigs).toBeUndefined()
    expect(parsed.chatModel).toBeUndefined()
    expect(parsed.palaceArtworkStyle).toBeUndefined()
    expect(parsed.activeProviders).toBeUndefined()
  })

  it('migrates legacy workspace-scoped keys once when lastWorkspacePath matches', async () => {
    const workspacePath = path.join(tmpDir, 'workspace')
    fs.mkdirSync(workspacePath, { recursive: true })
    fs.writeFileSync(
      path.join(tmpDir, 'settings.json'),
      JSON.stringify({
        lastWorkspacePath: workspacePath,
        lastOpenedFilePath: '/old/file.mindlane',
      }),
    )

    const migrated = await appState.migrateLegacyWorkspaceState(workspacePath)

    expect(migrated.ok).toBe(true)
    if (!migrated.ok) return
    expect(migrated.data).toEqual({ lastOpenedFilePath: '/old/file.mindlane' })

    const raw = fs.readFileSync(path.join(tmpDir, 'settings.json'), 'utf-8')
    const parsed = JSON.parse(raw)
    expect(parsed.lastOpenedFilePath).toBeUndefined()
    expect(parsed.lastWorkspacePath).toBe(workspacePath)
  })

  it('does not migrate legacy keys when lastWorkspacePath does not match', async () => {
    const workspacePath = path.join(tmpDir, 'workspace')
    fs.mkdirSync(workspacePath, { recursive: true })
    fs.writeFileSync(
      path.join(tmpDir, 'settings.json'),
      JSON.stringify({
        lastWorkspacePath: '/other/workspace',
        lastOpenedFilePath: '/old/file.mindlane',
      }),
    )

    const migrated = await appState.migrateLegacyWorkspaceState(workspacePath)

    expect(migrated.ok).toBe(true)
    if (!migrated.ok) return
    expect(migrated.data).toBeNull()
  })

  it('returns null when no legacy workspace-scoped keys exist', async () => {
    const workspacePath = path.join(tmpDir, 'workspace')
    fs.mkdirSync(workspacePath, { recursive: true })
    fs.writeFileSync(
      path.join(tmpDir, 'settings.json'),
      JSON.stringify({ lastWorkspacePath: workspacePath }),
    )

    const migrated = await appState.migrateLegacyWorkspaceState(workspacePath)

    expect(migrated.ok).toBe(true)
    if (!migrated.ok) return
    expect(migrated.data).toBeNull()
  })

  it('switchWorkspace updates lastWorkspacePath and dedupes recentWorkspacePaths', async () => {
    const workspaceA = path.join(tmpDir, 'workspace-a')
    const workspaceB = path.join(tmpDir, 'workspace-b')
    fs.mkdirSync(workspaceA, { recursive: true })
    fs.mkdirSync(workspaceB, { recursive: true })

    expect((await appState.switchWorkspace(workspaceB)).ok).toBe(true)
    expect((await appState.switchWorkspace(workspaceA)).ok).toBe(true)
    expect((await appState.switchWorkspace(workspaceB)).ok).toBe(true)

    const settings = await appState.load()
    expect(settings.lastWorkspacePath).toBe(workspaceB)
    expect(settings.recentWorkspacePaths).toEqual([workspaceB, workspaceA])
  })

  it('switchWorkspace respects recentFilesMax', async () => {
    const workspaces = Array.from({ length: 4 }, (_, i) => path.join(tmpDir, `workspace-${i}`))
    for (const workspacePath of workspaces) fs.mkdirSync(workspacePath, { recursive: true })
    fs.writeFileSync(path.join(tmpDir, 'settings.json'), JSON.stringify({ recentFilesMax: 2 }))

    for (const workspacePath of workspaces) {
      expect((await appState.switchWorkspace(workspacePath)).ok).toBe(true)
    }

    const settings = await appState.load()
    expect(settings.recentWorkspacePaths).toHaveLength(2)
    expect(settings.recentWorkspacePaths[0]).toBe(workspaces[3])
    expect(settings.recentWorkspacePaths[1]).toBe(workspaces[2])
  })

  it('getLaunchSession restores the last workspace when it exists and restore is enabled', async () => {
    const workspacePath = path.join(tmpDir, 'workspace')
    fs.mkdirSync(workspacePath, { recursive: true })
    await appState.update({
      lastWorkspacePath: workspacePath,
      recentWorkspacePaths: [workspacePath],
      restoreLastWorkspaceOnLaunch: true,
    })

    const session = await appState.getLaunchSession()
    expect(session.ok).toBe(true)
    if (!session.ok) return
    expect(session.data.workspacePath).toBe(workspacePath)
    expect(session.data.restoreLastWorkspaceOnLaunch).toBe(true)
  })

  it('getLaunchSession clears an invalid lastWorkspacePath and prunes stale recent paths', async () => {
    const missing = path.join(tmpDir, 'missing-workspace')
    const existing = path.join(tmpDir, 'existing-workspace')
    fs.mkdirSync(existing, { recursive: true })
    await appState.update({
      lastWorkspacePath: missing,
      recentWorkspacePaths: [missing, existing],
    })

    const session = await appState.getLaunchSession()
    expect(session.ok).toBe(true)
    if (!session.ok) return
    expect(session.data.workspacePath).toBeNull()
    expect(session.data.recentWorkspacePaths).toEqual([existing])

    const settings = await appState.load()
    expect(settings.lastWorkspacePath).toBeNull()
    expect(settings.recentWorkspacePaths).toEqual([existing])
  })

  it('getLaunchSession returns no workspace when restore is disabled', async () => {
    const workspacePath = path.join(tmpDir, 'workspace')
    fs.mkdirSync(workspacePath, { recursive: true })
    await appState.update({
      lastWorkspacePath: workspacePath,
      recentWorkspacePaths: [workspacePath],
      restoreLastWorkspaceOnLaunch: false,
    })

    const session = await appState.getLaunchSession()
    expect(session.ok).toBe(true)
    if (!session.ok) return
    expect(session.data.workspacePath).toBeNull()

    const settings = await appState.load()
    expect(settings.lastWorkspacePath).toBe(workspacePath)
  })

  it('skips the write when a path is already bound to the uuid', async () => {
    const filePath = path.join(tmpDir, 'a.mindlane')
    fs.writeFileSync(filePath, '{}')
    await appState.claimFileUuid(filePath, 'uuid-a')

    const writeFile = vi.spyOn(fs.promises, 'writeFile')
    const claimed = await appState.claimFileUuid(filePath, 'uuid-a')
    const calls = writeFile.mock.calls.length
    writeFile.mockRestore()

    expect(claimed).toBe('uuid-a')
    expect(calls).toBe(0)
  })

  it('keeps both entries when two file records are claimed at once', async () => {
    const first = path.join(tmpDir, 'first.mindlane')
    const second = path.join(tmpDir, 'second.mindlane')
    fs.writeFileSync(first, '{}')
    fs.writeFileSync(second, '{}')

    const [firstUuid, secondUuid] = await Promise.all([
      appState.claimFileUuid(first, 'uuid-a'),
      appState.claimFileUuid(second, 'uuid-b'),
    ])

    const settings = await appState.load()
    expect(settings.filePathsByUuid).toEqual({
      [firstUuid]: first,
      [secondUuid]: second,
    })
  })
})
