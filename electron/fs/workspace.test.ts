import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { Workspace } from './workspace.js'

describe('Workspace', () => {
  let tmpDir: string
  let workspace: Workspace

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ml-workspace-'))
    workspace = new Workspace()
  })

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true })
  })

  it('returns defaults when state file is missing', async () => {
    const workspacePath = path.join(tmpDir, 'workspace')
    fs.mkdirSync(workspacePath, { recursive: true })

    const result = await workspace.load(workspacePath)

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.data.lastOpenedFilePath).toBeNull()
    expect(fs.existsSync(path.join(workspacePath, '.mindlane', 'state.json'))).toBe(false)
  })

  it('reads persisted state from disk and ignores unknown keys', async () => {
    const workspacePath = path.join(tmpDir, 'workspace')
    const statePath = path.join(workspacePath, '.mindlane', 'state.json')
    const docPath = path.join(workspacePath, 'doc.mindlane')
    fs.mkdirSync(path.dirname(statePath), { recursive: true })
    fs.writeFileSync(docPath, '{}')
    fs.writeFileSync(
      statePath,
      JSON.stringify({
        lastOpenedFilePath: docPath,
        workspaceUuid: 'old-identity',
        recentFiles: [{ filePath: docPath }],
      }),
    )

    const result = await workspace.load(workspacePath)

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.data).toEqual({ lastOpenedFilePath: docPath })
  })

  it('corrects an invalid lastOpenedFilePath and persists the fix', async () => {
    const workspacePath = path.join(tmpDir, 'workspace')
    const statePath = path.join(workspacePath, '.mindlane', 'state.json')
    const missingFilePath = path.join(workspacePath, 'deleted.mindlane')
    fs.mkdirSync(path.dirname(statePath), { recursive: true })
    fs.writeFileSync(statePath, JSON.stringify({ lastOpenedFilePath: missingFilePath }))

    const result = await workspace.load(workspacePath)

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.data.lastOpenedFilePath).toBeNull()

    const corrected = JSON.parse(fs.readFileSync(statePath, 'utf-8'))
    expect(corrected).toEqual({ lastOpenedFilePath: null })
  })

  it('openFile records the last opened path', async () => {
    const workspacePath = path.join(tmpDir, 'workspace')
    fs.mkdirSync(workspacePath, { recursive: true })
    const filePath = path.join(workspacePath, 'note.mindlane')
    fs.writeFileSync(filePath, '{}')

    const result = await workspace.openFile(workspacePath, filePath)
    expect(result.ok).toBe(true)

    const loaded = await workspace.load(workspacePath)
    expect(loaded.ok).toBe(true)
    if (!loaded.ok) return
    expect(loaded.data.lastOpenedFilePath).toBe(filePath)
  })

  it('falls back to defaults when state file is corrupt', async () => {
    const workspacePath = path.join(tmpDir, 'workspace')
    const statePath = path.join(workspacePath, '.mindlane', 'state.json')
    fs.mkdirSync(path.dirname(statePath), { recursive: true })
    fs.writeFileSync(statePath, 'not valid json')

    const result = await workspace.load(workspacePath)

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.data.lastOpenedFilePath).toBeNull()
  })

  it('re-validates lastOpenedFilePath on every load', async () => {
    const workspacePath = path.join(tmpDir, 'workspace')
    const statePath = path.join(workspacePath, '.mindlane', 'state.json')
    const docPath = path.join(workspacePath, 'doc.mindlane')
    fs.mkdirSync(path.dirname(statePath), { recursive: true })
    fs.writeFileSync(docPath, '{}')
    fs.writeFileSync(statePath, JSON.stringify({ lastOpenedFilePath: docPath }))

    const first = await workspace.load(workspacePath)
    expect(first.ok).toBe(true)
    if (!first.ok) return
    expect(first.data.lastOpenedFilePath).toBe(docPath)

    fs.unlinkSync(docPath)

    const second = await workspace.load(workspacePath)
    expect(second.ok).toBe(true)
    if (!second.ok) return
    expect(second.data.lastOpenedFilePath).toBeNull()
  })

  it('migrateLegacyState writes legacy keys and subsequent load validates them', async () => {
    const workspacePath = path.join(tmpDir, 'workspace')
    fs.mkdirSync(workspacePath, { recursive: true })
    const existingFile = path.join(workspacePath, 'legacy.mindlane')
    fs.writeFileSync(existingFile, '{}')

    const migrateResult = await workspace.migrateLegacyState(workspacePath, {
      lastOpenedFilePath: existingFile,
    })
    expect(migrateResult.ok).toBe(true)

    const loaded = await workspace.load(workspacePath)
    expect(loaded.ok).toBe(true)
    if (!loaded.ok) return
    expect(loaded.data.lastOpenedFilePath).toBe(existingFile)
  })

  it('serializes concurrent state saves so no update is lost', async () => {
    const workspacePath = path.join(tmpDir, 'workspace')
    fs.mkdirSync(workspacePath, { recursive: true })
    const fileA = path.join(workspacePath, 'a.mindlane')
    const fileB = path.join(workspacePath, 'b.mindlane')
    fs.writeFileSync(fileA, '{}')
    fs.writeFileSync(fileB, '{}')

    await Promise.all([
      workspace.openFile(workspacePath, fileA),
      workspace.openFile(workspacePath, fileB),
    ])

    const loaded = await workspace.load(workspacePath)
    expect(loaded.ok).toBe(true)
    if (!loaded.ok) return
    expect([fileA, fileB]).toContain(loaded.data.lastOpenedFilePath)
  })

  it('keeps only lastOpenedFilePath in state.json, dropping leftovers', async () => {
    const workspacePath = path.join(tmpDir, 'workspace')
    const statePath = path.join(workspacePath, '.mindlane', 'state.json')
    fs.mkdirSync(path.dirname(statePath), { recursive: true })
    fs.writeFileSync(
      statePath,
      JSON.stringify({ workspaceUuid: 'ws-uuid', lastOpenedFilePath: null, recentFiles: [] }),
    )

    await workspace.clearLastOpenedFile(workspacePath)

    expect(JSON.parse(fs.readFileSync(statePath, 'utf-8'))).toEqual({
      lastOpenedFilePath: null,
    })
  })
})
