// src/main/db/repositories/sessionRepo.ts
import { db } from '../../config/db'
import { randomUUID } from 'crypto'

export interface SessionRow {
  _id: string
  userId: string
  token: string
  createdAt: number
  expiresAt: number
}

const SESSION_DURATION_MS = 30 * 24 * 60 * 60 * 1000 // 30 days

export const sessionRepo = {
  create(userId: string, token: string): SessionRow {
    const _id = randomUUID()
    const now = Date.now()
    const expiresAt = now + SESSION_DURATION_MS

    db.prepare(
      `INSERT INTO sessions (_id, userId, token, createdAt, expiresAt) VALUES (?, ?, ?, ?, ?)`
    ).run(_id, userId, token, now, expiresAt)

    return { _id, userId, token, createdAt: now, expiresAt }
  },

  findByToken(token: string): SessionRow | null {
    const row = db.prepare('SELECT * FROM sessions WHERE token = ?').get(token) as
      | SessionRow
      | undefined
    return row ?? null
  },

  deleteByToken(token: string): boolean {
    const result = db.prepare('DELETE FROM sessions WHERE token = ?').run(token)
    return result.changes > 0
  },

  deleteAllForUser(userId: string): void {
    db.prepare('DELETE FROM sessions WHERE userId = ?').run(userId)
  },

  deleteExpired(): void {
    db.prepare('DELETE FROM sessions WHERE expiresAt < ?').run(Date.now())
  }
}