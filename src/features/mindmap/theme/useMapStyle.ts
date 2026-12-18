import { useActiveMindmapStore } from '@/features/mindmap/hooks/useActiveOpenFile'
import { VISUAL_VARIANTS } from './presets'

/**
 * Current mindmap style, read straight from the active store.
 *
 * Styles read directly from the active store; `MindmapView` also exposes the
 * current variant as data attributes on its wrapper.
 */
export function useMapStyle() {
  const { structureType, visualVariant, colorScheme } = useActiveMindmapStore((s) => s.style)
  return {
    structureType,
    visualVariant,
    colorScheme,
    /** Current visual variant's edge config */
    edge: VISUAL_VARIANTS[visualVariant].edge,
  }
}
