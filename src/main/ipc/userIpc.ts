// src/main/ipc/userIpc.ts
import { ipcMain } from 'electron'
import bcrypt from 'bcryptjs'
import { userRepo } from '../db/repositories/userRepo'
import type { UserCreateInput, UserUpdateInput } from '../db/repositories/userRepo'
import { PermissionsMap } from '../constants/permissions'
import { fileStorageService } from '../services/fileStorageService'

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

  ipcMain.handle('user:updateProfileImage', (_event, userId: string, fileData: any) => {
    try {
      // 1. Rehydrate the buffer from the frontend
      if (fileData.fileBuffer) {
        fileData.fileBuffer = Buffer.from(fileData.fileBuffer)
      }

      // 2. Process and save the file to disk using your robust storage service
      const storedFile = fileStorageService.save(
        fileData.path || '',
        fileData.originalName,
        fileData.mimeType,
        fileData.fileBuffer
      )

      // 3. Update only the profileImage field in the user record
      const updatedUser = userRepo.update(userId, { profileImage: storedFile as any })

      return { ok: true, data: updatedUser }
    } catch (error: any) {
      return { ok: false, message: error.message || 'Failed to update profile picture' }
    }
  })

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


  ipcMain.handle(
    'user:updatePermissions',
    (_event, userId: string, newPermissions: Partial<PermissionsMap>) => {
      try {
        const updatedUser = userRepo.updatePermissions(userId, newPermissions)
        return { ok: true, data: updatedUser }
      } catch (error: any) {
        return { ok: false, message: error.message || 'Failed to update user permissions' }
      }
    }
  )

  ipcMain.handle('user:delete', (_event, id: string) => {
    return userRepo.delete(id)
  })
}