// src/main/services/authService.ts
import { randomBytes } from 'crypto'
import bcrypt from 'bcryptjs'
import { userRepo } from '../db/repositories/userRepo'
import { sessionRepo } from '../db/repositories/sessionRepo'
import type { UserOutput } from '../db/repositories/userRepo'

export interface LoginResult {
  success: boolean
  message?: string
  user?: Omit<UserOutput, 'password'>
  token?: string
}

function stripPassword(user: UserOutput): Omit<UserOutput, 'password'> {
  const { password: _password, ...safeUser } = user
  return safeUser
}

export const authService = {
  // authService.ts
  async login(email: string, plainPassword: string): Promise<LoginResult> {
    const user = userRepo.findByEmail(email)
    if (!user) {
      return { success: false, message: 'Invalid email or password' }
    }

    const isValid = await bcrypt.compare(plainPassword, user.password)
    if (!isValid) {
      return { success: false, message: 'Invalid email or password' }
    }

    const token = randomBytes(32).toString('hex')
    sessionRepo.create(user._id, token)

    return { success: true, user: stripPassword(user), token }
  },

  logout(token: string): void {
    sessionRepo.deleteByToken(token)
  },

  logoutAllSessions(userId: string): void {
    sessionRepo.deleteAllForUser(userId)
  },

  validateSession(token: string): Omit<UserOutput, 'password'> | null {
    const session = sessionRepo.findByToken(token)
    if (!session) return null

    if (session.expiresAt < Date.now()) {
      sessionRepo.deleteByToken(token)
      return null
    }

    const user = userRepo.findById(session.userId)
    if (!user) return null

    return stripPassword(user)
  }
}