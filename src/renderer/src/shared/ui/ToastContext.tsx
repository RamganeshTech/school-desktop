// src/renderer/src/shared/ui/ToastContext.tsx
import { JSX, useEffect, useState } from 'react'
import { Toast, type ToastType } from './Toast'

interface ToastItem {
  id: string
  message: string
  type: ToastType
  duration?: number
}

// Module-level state — lives outside React, so any file can call toast.success() directly
let toasts: ToastItem[] = []
let listeners: Array<(toasts: ToastItem[]) => void> = []

function notifyListeners(): void {
  listeners.forEach((listener) => listener(toasts))
}

function addToast(message: string, type: ToastType, duration = 3000): void {
  const id = crypto.randomUUID()
  toasts = [...toasts, { id, message, type, duration }]
  notifyListeners()
}

function removeToast(id: string): void {
  toasts = toasts.filter((t) => t.id !== id)
  notifyListeners()
}

// This is the object you import and call directly, anywhere
export const toast = {
  success: (message: string, duration?: number) => addToast(message, 'success', duration),
  error: (message: string, duration?: number) => addToast(message, 'error', duration),
  warning: (message: string, duration?: number) => addToast(message, 'warning', duration),
  info: (message: string, duration?: number) => addToast(message, 'info', duration)
}

// Renders the actual toast stack — mount this ONCE near the root of your app
export function ToastContainer(): JSX.Element {
  const [items, setItems] = useState<ToastItem[]>(toasts)

  useEffect(() => {
    listeners.push(setItems)
    return () => {
      listeners = listeners.filter((l) => l !== setItems)
    }
  }, [])

  return (
    <div
      className="fixed bottom-4 right-4 z-[10000] flex flex-col gap-2 pointer-events-none"
      aria-live="polite"
      aria-atomic="false"
    >
      {items.map((item) => (
        <Toast
          key={item.id}
          id={item.id}
          message={item.message}
          type={item.type}
          duration={item.duration}
          onClose={removeToast}
        />
      ))}
    </div>
  )
}