// src/main/ipc/userIpc.ts
import { ipcMain } from 'electron'
import bcrypt from 'bcryptjs'
import { userRepo } from '../db/repositories/userRepo'
import type { UserCreateInput, UserUpdateInput } from '../db/repositories/userRepo'

export function registerUserIpc(): void {
  ipcMain.handle('user:create', async (_event, data: UserCreateInput) => {
    const hashedPassword = await bcrypt.hash(data.password, 10)
    return userRepo.create({ ...data, password: hashedPassword })
  })

  ipcMain.handle(
    'user:update',
    (_event, { id, data }: { id: string; data: UserUpdateInput }) => {
      return userRepo.update(id, data)
    }
  )

  ipcMain.handle(
    'user:resetPassword',
    async (_event, { id, newPassword }: { id: string; newPassword: string }) => {
      const hashedPassword = await bcrypt.hash(newPassword, 10)
      return userRepo.updatePassword(id, hashedPassword)
    }
  )

  ipcMain.handle('user:getById', (_event, id: string) => {
    return userRepo.findById(id)
  })

  ipcMain.handle(
    'user:getAll',
    (_event, { schoolId, role }: { schoolId: string; role?: string }) => {
      return userRepo.findByRole(schoolId, role)
    }
  )

  ipcMain.handle('user:delete', (_event, id: string) => {
    return userRepo.delete(id)
  })
}