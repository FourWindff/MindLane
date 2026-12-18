import { useMemo, useSyncExternalStore } from 'react'
import { formatComboLabel } from './formatComboLabel'
import { shortcutRegistry } from '@/shared/shortcuts/ShortcutRegistry'
import type { ShortcutRegistration } from '@/shared/shortcuts/types'

const GROUP_LABEL: Record<string, string> = {
  app: 'App',
  mindmap: 'Mindmap',
}

const GROUP_ORDER = ['app', 'mindmap']

function groupLabel(id: string): string {
  return GROUP_LABEL[id] ?? id
}

export function ShortcutsList() {
  const entries = useSyncExternalStore(
    shortcutRegistry.subscribe,
    shortcutRegistry.getSnapshot,
    shortcutRegistry.getSnapshot,
  )

  const grouped = useMemo(() => {
    const map = new Map<string, ShortcutRegistration[]>()
    for (const e of entries) {
      const list = map.get(e.group)
      if (list) list.push(e)
      else map.set(e.group, [e])
    }
    const pairs = [...map.entries()].sort(([a], [b]) => {
      const ia = GROUP_ORDER.indexOf(a)
      const ib = GROUP_ORDER.indexOf(b)
      if (ia !== -1 && ib !== -1) return ia - ib
      if (ia !== -1) return -1
      if (ib !== -1) return 1
      return a.localeCompare(b)
    })
    return pairs.map(([id, items]) => ({ id, label: groupLabel(id), items }))
  }, [entries])

  return (
    <div className="flex flex-col gap-4">
      {grouped.map((block) => (
        <section key={block.id}>
          <h3 className="mb-2 text-[0.72rem] font-semibold uppercase tracking-[0.06em] text-muted-foreground">
            {block.label}
          </h3>
          <ul className="overflow-hidden rounded-xl border bg-white/50">
            {block.items.map((item) => (
              <li
                key={item.id}
                className="grid grid-cols-[minmax(7rem,38%)_1fr] items-baseline gap-2.5 border-b px-3.5 py-2.5 last:border-b-0"
              >
                <kbd className="inline-block w-fit whitespace-nowrap rounded-md border bg-white/90 px-2 py-1 font-mono text-[0.72rem] shadow-[0_1.5px_0_rgba(28,25,23,0.08)]">
                  {formatComboLabel(item.combo)}
                </kbd>
                <span className="text-sm text-foreground">{item.description}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
