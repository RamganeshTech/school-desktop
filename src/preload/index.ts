// src/preload/index.ts
import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'
import type { SchoolInput } from '../main/db/repositories/schoolRepo'
import type { ClassCreateInput, ClassUpdateInput } from '../main/db/repositories/classRepo'
import type { SectionCreateInput, SectionUpdateInput } from '../main/db/repositories/sectionRepo'
import type { UserCreateInput, UserUpdateInput } from '../main/db/repositories/userRepo'

export const api = {
  school: {
    getCurrent: () => ipcRenderer.invoke('school:getCurrent'),
    getById: (id: string) => ipcRenderer.invoke('school:getById', id),
    create: (data: SchoolInput) => ipcRenderer.invoke('school:create', data),
    update: (id: string, data: Partial<SchoolInput>) =>
      ipcRenderer.invoke('school:update', { id, data }),
    updateLogo: (id: string, file: { path: string; originalName: string; mimeType: string }) =>
      ipcRenderer.invoke('school:updateLogo', { id, file }),
    updateSocialPlatform: (id: string, platform: string, link: string) =>
      ipcRenderer.invoke('school:updateSocialPlatform', { id, platform, link }),
    getSocialPlatforms: (id: string) => ipcRenderer.invoke('school:getSocialPlatforms', id),
    delete: (id: string) => ipcRenderer.invoke('school:delete', id)
  },

  class: {
    getAll: (schoolId: string) => ipcRenderer.invoke('class:getAll', schoolId),
    getById: (id: string) => ipcRenderer.invoke('class:getById', id),
    create: (data: ClassCreateInput) => ipcRenderer.invoke('class:create', data),
    update: (id: string, data: ClassUpdateInput) =>
      ipcRenderer.invoke('class:update', { id, data }),
    delete: (id: string) => ipcRenderer.invoke('class:delete', id)
  },

  section: {
    getAllByClass: (classId: string) => ipcRenderer.invoke('section:getAllByClass', classId),
    getById: (id: string) => ipcRenderer.invoke('section:getById', id),
    create: (data: SectionCreateInput) => ipcRenderer.invoke('section:create', data),
    update: (id: string, data: SectionUpdateInput) =>
      ipcRenderer.invoke('section:update', { id, data }),
    delete: (id: string) => ipcRenderer.invoke('section:delete', id)
  },

  user: {
    create: (data: UserCreateInput) => ipcRenderer.invoke('user:create', data),
    update: (id: string, data: UserUpdateInput) =>
      ipcRenderer.invoke('user:update', { id, data }),
    resetPassword: (id: string, newPassword: string) =>
      ipcRenderer.invoke('user:resetPassword', { id, newPassword }),
    getById: (id: string) => ipcRenderer.invoke('user:getById', id),
    getAll: (schoolId: string, role?: string) =>
      ipcRenderer.invoke('user:getAll', { schoolId, role }),
    delete: (id: string) => ipcRenderer.invoke('user:delete', id)
  },

  auth: {
    login: (userName: string, password: string) =>
      ipcRenderer.invoke('auth:login', { userName, password }),
    logout: (token: string) => ipcRenderer.invoke('auth:logout', token),
    validateSession: (token: string) => ipcRenderer.invoke('auth:validateSession', token),
    restoreSession: () => ipcRenderer.invoke('auth:restoreSession')
  },

  dialog: {
    selectFile: (filters?: { name: string; extensions: string[] }[]) =>
      ipcRenderer.invoke('dialog:selectFile', filters)
  }
}

// Expose APIs
if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore (define in dts)
  window.electron = electronAPI
  // @ts-ignore (define in dts)
  window.api = api
}