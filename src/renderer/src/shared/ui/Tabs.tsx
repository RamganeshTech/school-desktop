// src/renderer/src/components/ui/Tabs.tsx
import { JSX } from 'react/jsx-runtime'
import { cn } from '../../lib/cn'

export interface TabItem {
  id: string
  label: string
}

interface TabsProps {
  tabs: TabItem[]
  activeTab: string
  onChange: (id: string) => void
  className?: string
}

export function Tabs({ tabs, activeTab, onChange, className }: TabsProps): JSX.Element {
  return (
    <div role="tablist" className={cn('flex items-center gap-1 border-b border-border', className)}>
      {tabs.map((tab) => {
        const isActive = tab.id === activeTab
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(tab.id)}
            className={cn(
              'px-4 py-2.5 text-sm cursor-pointer !font-medium transition-colors outline-none border-b-2 -mb-px',
              'focus-visible:ring-2 focus-visible:ring-focus-ring/30 rounded-t',
              isActive
                ? 'border-primary text-primary'
                : 'border-transparent text-muted hover:text-heading'
            )}
          >
            {tab.label}
          </button>
        )
      })}
    </div>
  )
}