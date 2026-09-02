// src/renderer/src/shared/state/authStore.ts
export interface AuthUser {
  _id: string
  userName: string
  role: string | null
  schoolId: string | null
  schoolName: string | null
  schoolLogoUrl: string | null
  isAuthenticated: boolean
}

export type UserRole = "correspondent" | "principal" | "teacher" | "administrator" | "accountant" | "viceprincipal" | null;


let currentToken: string | null = null
let currentUser: AuthUser | null = null
let listeners: Array<() => void> = []

function notify(): void {
  listeners.forEach((l) => l())
}

export const authStore = {
  // setSession: (token: string, user: AuthUser): void => {
  setSession: (token: string, user: Omit<AuthUser, 'isAuthenticated'>): void => {
    currentToken = token
    currentUser = { ...user, isAuthenticated: true }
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