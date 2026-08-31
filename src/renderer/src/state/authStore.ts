// src/renderer/src/shared/state/authStore.ts
export interface AuthUser {
  _id: string
  userName: string
  role: string | null
}

export type UserRole = "correspondent" | "principal" | "teacher" | "administrator" | "accountant" | "viceprincipal" | null;




let currentToken: string | null = null
let currentUser: AuthUser | null = null
let listeners: Array<() => void> = []

function notify(): void {
  listeners.forEach((l) => l())
}

export const authStore = {
  setSession: (token: string, user: AuthUser): void => {
    currentToken = token
    currentUser = user
    notify()
  },
  clearSession: (): void => {
    currentToken = null
    currentUser = null
    notify()
  },
  getToken: (): string | null => currentToken,
  getUser: (): AuthUser | null => currentUser,
  subscribe: (listener: () => void): (() => void) => {
    listeners.push(listener)
    return () => {
      listeners = listeners.filter((l) => l !== listener)
    }
  }
}