// src/renderer/src/components/ui/Toast.tsx
import { JSX, useEffect } from 'react'
import { CheckCircle2, XCircle, AlertTriangle, Info, X } from 'lucide-react'
import { cn } from '../../lib/cn'

export type ToastType = 'success' | 'error' | 'info' | 'warning'

export interface ToastProps {
  id: string
  message: string
  type?: ToastType
  onClose: (id: string) => void
  duration?: number // default 3000ms, pass 0 to disable auto-dismiss
}

const styles: Record<ToastType, { icon: typeof CheckCircle2; iconColor: string; border: string }> = {
  success: { icon: CheckCircle2, iconColor: 'text-success', border: 'border-success' },
  error: { icon: XCircle, iconColor: 'text-danger', border: 'border-danger' },
  warning: { icon: AlertTriangle, iconColor: 'text-warning', border: 'border-warning' },
  info: { icon: Info, iconColor: 'text-primary', border: 'border-primary' }
}

export function Toast({ id, message, type = 'info', onClose, duration = 3000 }: ToastProps): JSX.Element {
  useEffect(() => {
    if (duration > 0) {
      const timer = setTimeout(() => onClose(id), duration)
      return () => clearTimeout(timer)
    }
    return undefined
  }, [id, duration, onClose])

  const { icon: Icon, iconColor, border } = styles[type]

  return (
    <div
      role="alert"
      className={cn(
        'pointer-events-auto flex items-center gap-3 w-full max-w-sm p-4 rounded-xl shadow-lg border bg-surface animate-fade-in-up',
        border
      )}
    >
      <Icon size={20} className={cn('shrink-0', iconColor)} aria-hidden="true" />
      <p className="flex-1 text-sm font-medium text-heading">{message}</p>
      <button
        type="button"
        onClick={() => onClose(id)}
        aria-label="Dismiss notification"
        className="text-muted hover:text-body transition-colors shrink-0"
      >
        <X size={16} aria-hidden="true" />
      </button>
    </div>
  )
}