// src/main/services/fileStorageService.ts
import { app } from 'electron'
import path from 'path'
import { randomUUID } from 'crypto'
import { copyFileSync, mkdirSync, existsSync, unlinkSync } from 'fs'
// import { pathToFileURL } from 'url'

const storageRoot = path.join(app.getPath('userData'), 'files')

// src/main/services/fileStorageService.ts
export interface StoredFile {
  type: 'image' | 'pdf' | 'video'
  key: string
  url: string
  originalName: string
  uploadedAt: string
}

export const fileStorageService = {
  save(sourcePath: string, originalName: string, mimeType: string): StoredFile {
    if (!existsSync(storageRoot)) {
      mkdirSync(storageRoot, { recursive: true })
    }

    const ext = path.extname(originalName)
    const key = `${randomUUID()}${ext}`
    const destPath = path.join(storageRoot, key)

    copyFileSync(sourcePath, destPath)

    let type: 'image' | 'pdf' | 'video'
    if (mimeType.startsWith('image')) {
      type = 'image'
    } else if (mimeType.startsWith('video')) {
      type = 'video'
    } else {
      type = 'pdf'
    }

    return {
      type,
      key,
      // url: `file://${destPath}`,
      // url: pathToFileURL(destPath).href,   // ← replace the manual `file://${destPath}` with this
      url: `media://${destPath}`,

      originalName,
      uploadedAt: new Date().toISOString()
    }
  },

  delete(key: string): void {
    const filePath = path.join(storageRoot, key)
    if (existsSync(filePath)) {
      unlinkSync(filePath)
    }
  }
}