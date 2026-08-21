// src/main/services/sessionStorage.ts
import { safeStorage, app } from 'electron'
import { readFileSync, writeFileSync, existsSync, unlinkSync } from 'fs'
import path from 'path'

const sessionFilePath = path.join(app.getPath('userData'), 'session.dat')

export const sessionStorage = {
  save(token: string): void {
    if (!safeStorage.isEncryptionAvailable()) {
      // Fallback: on some Linux setups without a keyring, encryption may be unavailable.
      // We choose not to persist the session in that case rather than store it in plain text.
      console.warn('safeStorage encryption unavailable — session will not persist across restarts')
      return
    }
    const encrypted = safeStorage.encryptString(token)
    writeFileSync(sessionFilePath, encrypted)
  },

  load(): string | null {
    if (!existsSync(sessionFilePath)) return null
    if (!safeStorage.isEncryptionAvailable()) return null

    try {
      const encrypted = readFileSync(sessionFilePath)
      return safeStorage.decryptString(encrypted)
    } catch {
      // Corrupted or undecryptable file — clear it rather than crash
      this.clear()
      return null
    }
  },

  clear(): void {
    if (existsSync(sessionFilePath)) {
      unlinkSync(sessionFilePath)
    }
  }
}