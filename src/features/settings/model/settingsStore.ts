import { create } from 'zustand'

interface SettingsState {
  loaded: boolean
  autoSaveIntervalMs: number

  hydrate: (data: Partial<SettingsState>) => void
  setAutoSaveIntervalMs: (ms: number) => void
}

function persistToBackend(partial: Record<string, unknown>) {
  window.mindlane?.settings.update(partial).catch(() => {})
}

export const useSettingsStore = create<SettingsState>((set) => ({
  loaded: false,
  autoSaveIntervalMs: 30_000,

  hydrate: (data) => set({ ...data, loaded: true }),

  setAutoSaveIntervalMs: (ms) => {
    set({ autoSaveIntervalMs: ms })
    persistToBackend({ editor: { autoSaveIntervalMs: ms } })
  },
}))

export async function loadSettingsFromBackend(): Promise<void> {
  const settings = await window.mindlane?.settings.load()
  if (!settings) return

  useSettingsStore.getState().hydrate({
    autoSaveIntervalMs: settings.editor?.autoSaveIntervalMs ?? 30_000,
  })
}
