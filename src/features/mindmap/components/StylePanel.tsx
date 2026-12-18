import { Brush, Palette, X } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useActiveMindmapStore } from '@/features/mindmap/hooks/useActiveOpenFile'
import { STRUCTURE_TYPES, VISUAL_VARIANTS, COLOR_SCHEMES } from '@/features/mindmap/theme/presets'
import { SCHEME_PALETTES } from '@/features/mindmap/theme/colorPalettes'
import type { ColorSchemeId, StructureType, VisualVariant } from '@/features/mindmap/theme/types'
import { cn } from '@/lib/utils'

type Tab = 'style' | 'color'

export function StylePanel({
  onClose,
  initialTab = 'style',
}: {
  onClose?: () => void
  initialTab?: Tab
}) {
  const [activeTab, setActiveTab] = useState<Tab>(initialTab)
  const style = useActiveMindmapStore((s) => s.style)
  const setStyle = useActiveMindmapStore((s) => s.setStyle)
  const { structureType, visualVariant, colorScheme } = style

  return (
    <div
      data-style-panel
      className="absolute right-1 top-[calc(100%+8px)] z-40 w-[220px] overflow-hidden rounded-xl border bg-popover shadow-glass-lifted animate-[style-panel-in_0.18s_cubic-bezier(0.22,1,0.36,1)_both]"
      role="dialog"
      aria-label="Mindmap style"
    >
      <div className="flex items-center justify-between border-b px-3 pb-2 pt-2.5">
        <span className="text-[0.78rem] font-semibold tracking-[0.02em] text-foreground">
          Mindmap style
        </span>
        {onClose && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-[22px] w-[22px] rounded-md text-muted-foreground"
            onClick={onClose}
            aria-label="Close style panel"
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        )}
      </div>

      <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as Tab)}>
        <TabsList className="grid h-auto w-full grid-cols-2 justify-stretch rounded-none border-b bg-transparent p-0">
          <TabsTrigger
            value="style"
            className="gap-1 rounded-none border-b-2 border-transparent px-1.5 py-[7px] text-[0.73rem] shadow-none data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none"
          >
            <Brush size={14} />
            Style
          </TabsTrigger>
          <TabsTrigger
            value="color"
            className="gap-1 rounded-none border-b-2 border-transparent px-1.5 py-[7px] text-[0.73rem] shadow-none data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none"
          >
            <Palette size={14} />
            Color
          </TabsTrigger>
        </TabsList>

        <TabsContent value="style" className="m-0 flex flex-col gap-1 p-2">
          <div className="px-0.5 pt-0.5 text-[0.68rem] font-semibold uppercase tracking-[0.04em] text-muted-foreground">
            Structure
          </div>
          <div className="mt-1 grid grid-cols-3 gap-1.5">
            {STRUCTURE_TYPES.map((s) => (
              <StyleOptionButton
                key={s.id}
                active={structureType === s.id}
                title={s.description}
                onClick={() => setStyle({ structureType: s.id as StructureType })}
              >
                <StructurePreview id={s.id as StructureType} active={structureType === s.id} />
                <span
                  className={cn(
                    'text-center text-[0.67rem] leading-none text-muted-foreground',
                    structureType === s.id && 'font-semibold text-primary',
                  )}
                >
                  {s.label}
                </span>
              </StyleOptionButton>
            ))}
          </div>

          <div className="mt-3 px-0.5 text-[0.68rem] font-semibold uppercase tracking-[0.04em] text-muted-foreground">
            Visual style
          </div>
          <div className="mt-1 grid grid-cols-3 gap-1.5">
            {Object.values(VISUAL_VARIANTS).map((v) => (
              <StyleOptionButton
                key={v.id}
                active={visualVariant === v.id}
                title={v.description}
                onClick={() => setStyle({ visualVariant: v.id as VisualVariant })}
              >
                <VariantPreview variant={v.id as VisualVariant} active={visualVariant === v.id} />
                <span
                  className={cn(
                    'text-center text-[0.67rem] leading-none text-muted-foreground',
                    visualVariant === v.id && 'font-semibold text-primary',
                  )}
                >
                  {v.label}
                </span>
              </StyleOptionButton>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="color" className="m-0 flex flex-col gap-1 p-2.5">
          {COLOR_SCHEMES.map((cs) => (
            <button
              key={cs.id}
              type="button"
              className={cn(
                'flex items-center justify-between gap-2.5 rounded-lg border-[1.5px] border-transparent px-2 py-1.5 transition-colors hover:bg-muted/40',
                colorScheme === cs.id && 'border-primary bg-primary/5',
              )}
              onClick={() => setStyle({ colorScheme: cs.id as ColorSchemeId })}
              aria-label={cs.label}
              aria-pressed={colorScheme === cs.id}
              title={cs.label}
            >
              <span
                className={cn(
                  'text-[0.74rem] leading-none text-foreground',
                  colorScheme === cs.id && 'font-semibold text-primary',
                )}
              >
                {cs.label}
              </span>
              <ColorSwatch schemeId={cs.id as ColorSchemeId} />
            </button>
          ))}
        </TabsContent>
      </Tabs>
    </div>
  )
}

function StyleOptionButton({
  active,
  title,
  onClick,
  children,
}: {
  active: boolean
  title: string
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      className={cn(
        'flex flex-col items-center gap-1 rounded-lg border-[1.5px] border-transparent px-1 py-1.5 transition-colors hover:bg-muted/40',
        active && 'border-primary bg-primary/5',
      )}
      onClick={onClick}
      title={title}
      aria-pressed={active}
    >
      {children}
    </button>
  )
}

function ColorSwatch({ schemeId }: { schemeId: ColorSchemeId }) {
  const palette = SCHEME_PALETTES[schemeId]

  return (
    <span className="flex h-[18px] w-24 shrink-0 overflow-hidden rounded border border-black/10">
      {palette.branches.map((branch, i) => (
        <span
          key={i}
          data-swatch-bar
          className="flex-1"
          style={{ background: branch.depth1.nodeBg }}
        />
      ))}
    </span>
  )
}

function StructurePreview({ id, active }: { id: StructureType; active: boolean }) {
  const color = active ? 'hsl(var(--primary))' : 'hsl(var(--muted-foreground))'
  const fill = active ? 'hsl(var(--primary) / 0.08)' : 'rgba(0,0,0,0.06)'

  if (id === 'mindmap') {
    return (
      <svg className="h-9 w-[54px] shrink-0" viewBox="0 0 64 36" fill="none">
        <rect
          x="24"
          y="13"
          width="16"
          height="10"
          rx="2"
          fill={fill}
          stroke={color}
          strokeWidth="1.3"
        />
        <rect
          x="2"
          y="5"
          width="13"
          height="7"
          rx="1.5"
          fill={fill}
          stroke={color}
          strokeWidth="1"
        />
        <rect
          x="2"
          y="24"
          width="13"
          height="7"
          rx="1.5"
          fill={fill}
          stroke={color}
          strokeWidth="1"
        />
        <rect
          x="49"
          y="5"
          width="13"
          height="7"
          rx="1.5"
          fill={fill}
          stroke={color}
          strokeWidth="1"
        />
        <rect
          x="49"
          y="24"
          width="13"
          height="7"
          rx="1.5"
          fill={fill}
          stroke={color}
          strokeWidth="1"
        />
        <path d="M24 18 L15 8.5 L15 8.5 L15 8.5" stroke={color} strokeWidth="1" fill="none" />
        <path d="M24 18 L15 18 L15 27.5 L15 27.5" stroke={color} strokeWidth="1" fill="none" />
        <path d="M40 18 L49 8.5" stroke={color} strokeWidth="1" fill="none" />
        <path d="M40 18 L49 27.5" stroke={color} strokeWidth="1" fill="none" />
      </svg>
    )
  }
  return (
    <svg className="h-9 w-[54px] shrink-0" viewBox="0 0 64 36" fill="none">
      <rect
        x="2"
        y="13"
        width="16"
        height="10"
        rx="2"
        fill={fill}
        stroke={color}
        strokeWidth="1.3"
      />
      <rect
        x="30"
        y="3"
        width="14"
        height="7"
        rx="1.5"
        fill={fill}
        stroke={color}
        strokeWidth="1"
      />
      <rect
        x="30"
        y="15"
        width="14"
        height="7"
        rx="1.5"
        fill={fill}
        stroke={color}
        strokeWidth="1"
      />
      <rect
        x="30"
        y="27"
        width="14"
        height="7"
        rx="1.5"
        fill={fill}
        stroke={color}
        strokeWidth="1"
      />
      <path d="M18 18 L30 6.5" stroke={color} strokeWidth="1" fill="none" />
      <path d="M18 18 L30 18.5" stroke={color} strokeWidth="1" fill="none" />
      <path d="M18 18 L30 30.5" stroke={color} strokeWidth="1" fill="none" />
    </svg>
  )
}

function VariantPreview({ variant, active }: { variant: VisualVariant; active: boolean }) {
  const color = active ? 'hsl(var(--primary))' : 'hsl(var(--muted-foreground))'
  const fill = active ? 'hsl(var(--primary) / 0.08)' : 'rgba(0,0,0,0.06)'

  if (variant === 'card') {
    return (
      <svg className="h-9 w-[54px] shrink-0" viewBox="0 0 64 36" fill="none">
        <rect
          x="2"
          y="13"
          width="18"
          height="10"
          rx="3"
          fill={fill}
          stroke={color}
          strokeWidth="1.3"
        />
        <rect
          x="42"
          y="13"
          width="18"
          height="10"
          rx="3"
          fill={fill}
          stroke={color}
          strokeWidth="1"
        />
        <path d="M20 16.5 L28 16 L36 17.3 L36 18.7 L28 19 L20 18.5 Z" fill={color} />
      </svg>
    )
  }
  if (variant === 'outline') {
    return (
      <svg className="h-9 w-[54px] shrink-0" viewBox="0 0 64 36" fill="none">
        <rect x="2" y="13" width="18" height="10" rx="2" stroke={color} strokeWidth="1.3" />
        <rect x="42" y="13" width="18" height="10" rx="2" stroke={color} strokeWidth="1" />
        <path d="M20 18 L27 18 L27 18 L34 18" stroke={color} strokeWidth="1.5" fill="none" />
      </svg>
    )
  }
  return (
    <svg className="h-9 w-[54px] shrink-0" viewBox="0 0 64 36" fill="none">
      <line x1="2" y1="18" x2="20" y2="18" stroke={color} strokeWidth="1.5" />
      <line x1="42" y1="18" x2="62" y2="18" stroke={color} strokeWidth="1.5" />
      <path d="M11 18 L11 23 L51.5 23 L51.5 18" stroke={color} strokeWidth="1.2" fill="none" />
    </svg>
  )
}
