// src/renderer/src/components/ui/Badge.tsx
import { type ReactNode } from 'react'
import { cn } from '../../lib/cn'

type BadgeVariant = 'default' | 'success' | 'danger' | 'warning' | 'primary'

const variantStyles: Record<BadgeVariant, string> = {
  default: 'bg-secondary-soft text-foreground',
  primary: 'bg-primary-chip text-primary',
  success: 'bg-success-soft text-success',
  danger: 'bg-danger-soft text-danger',
  warning: 'bg-warning-soft text-warning'
}

export function Badge({
  variant = 'default',
  children,
  className
}: {
  variant?: BadgeVariant
  children: ReactNode
  className?: string
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium',
        variantStyles[variant],
        className
      )}
    >
      {children}
    </span>
  )
}
