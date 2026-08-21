// src/renderer/src/shared/state/schoolEvents.ts
type Listener = () => void

let listeners: Listener[] = []

export const schoolEvents = {
  onSchoolCreated: (listener: Listener): (() => void) => {
    listeners.push(listener)
    return () => {
      listeners = listeners.filter((l) => l !== listener)
    }
  },
  emitSchoolCreated: (): void => {
    listeners.forEach((listener) => listener())
  }
}