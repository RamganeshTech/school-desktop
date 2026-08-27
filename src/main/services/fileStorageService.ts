// // src/main/services/fileStorageService.ts
// import { app } from 'electron'
// import path from 'path'
// import { randomUUID } from 'crypto'
// import { copyFileSync, mkdirSync, existsSync, unlinkSync } from 'fs'
// // import { pathToFileURL } from 'url'

// const storageRoot = path.join(app.getPath('userData'), 'files')

// // src/main/services/fileStorageService.ts
// export interface StoredFile {
//   type: 'image' | 'pdf' | 'video'
//   key: string
//   url: string
//   originalName: string
//   uploadedAt: string
// }

// export const fileStorageService = {
//   save(sourcePath: string, originalName: string, mimeType: string): StoredFile {
//     if (!existsSync(storageRoot)) {
//       mkdirSync(storageRoot, { recursive: true })
//     }

//     const ext = path.extname(originalName)
//     const key = `${randomUUID()}${ext}`
//     const destPath = path.join(storageRoot, key)

//     copyFileSync(sourcePath, destPath)

//     let type: 'image' | 'pdf' | 'video'
//     if (mimeType.startsWith('image')) {
//       type = 'image'
//     } else if (mimeType.startsWith('video')) {
//       type = 'video'
//     } else {
//       type = 'pdf'
//     }

//     return {
//       type,
//       key,
//       // url: `file://${destPath}`,
//       // url: pathToFileURL(destPath).href,   // ← replace the manual `file://${destPath}` with this
//       url: `media://${destPath}`,

//       originalName,
//       uploadedAt: new Date().toISOString()
//     }
//   },

//   delete(key: string): void {
//     const filePath = path.join(storageRoot, key)
//     if (existsSync(filePath)) {
//       unlinkSync(filePath)
//     }
//   }
// }





//  SECOND VERSION

// // src/main/services/fileStorageService.ts
// import { app } from 'electron'
// import path from 'path'
// import { randomUUID } from 'crypto'
// import { copyFileSync, mkdirSync, existsSync, unlinkSync, writeFileSync } from 'fs'

// const storageRoot = path.join(app.getPath('userData'), 'files')

// export interface StoredFile {
//   type: 'image' | 'pdf' | 'video'
//   key: string
//   url: string
//   originalName: string
//   uploadedAt: string
// }

// export const fileStorageService = {
//   // fileBuffer is now the PRIMARY path — renderer-sourced files never have
//   // a real .path once contextIsolation strips it, so sourcePath is only
//   // relied on for main-process-originated calls (if any exist) that pass a
//   // real filesystem path directly, not a renderer File object.
//   save(sourcePath: string, originalName: string, mimeType: string, fileBuffer?: Uint8Array | Buffer): StoredFile {
//     if (!existsSync(storageRoot)) {
//       mkdirSync(storageRoot, { recursive: true })
//     }

//     const ext = path.extname(originalName)
//     const key = `${randomUUID()}${ext}`
//     const destPath = path.join(storageRoot, key)

//     if (fileBuffer && fileBuffer.length > 0) {
//       writeFileSync(destPath, Buffer.from(fileBuffer))
//     } else if (sourcePath && sourcePath.trim() !== '') {
//       copyFileSync(sourcePath, destPath)
//     } else {
//       throw new Error(
//         'File upload failed: no file data received (neither a buffer nor a valid file path was provided).'
//       )
//     }

//     let type: 'image' | 'pdf' | 'video'
//     if (mimeType.startsWith('image')) {
//       type = 'image'
//     } else if (mimeType.startsWith('video')) {
//       type = 'video'
//     } else {
//       type = 'pdf'
//     }

//     return {
//       type,
//       key,
//       url: `media://${destPath}`,
//       originalName,
//       uploadedAt: new Date().toISOString()
//     }
//   },

//   delete(key: string): void {
//     const filePath = path.join(storageRoot, key)
//     if (existsSync(filePath)) {
//       unlinkSync(filePath)
//     }
//   }
// }



import { app } from 'electron'
import path from 'path'
import { randomUUID } from 'crypto'
import { copyFileSync, mkdirSync, existsSync, unlinkSync, writeFileSync } from 'fs'
import { pathToFileURL } from 'url'

const storageRoot = path.join(app.getPath('userData'), 'files')

export interface StoredFile {
  type: 'image' | 'pdf' | 'video'
  key: string
  url: string
  originalName: string
  uploadedAt: string
}

export const fileStorageService = {
  save(sourcePath: string, originalName: string, mimeType: string, fileBuffer?: Uint8Array | Buffer): StoredFile {
    if (!existsSync(storageRoot)) {
      mkdirSync(storageRoot, { recursive: true })
    }

    const ext = path.extname(originalName)
    const key = `${randomUUID()}${ext}`
    const destPath = path.join(storageRoot, key)

    if (fileBuffer && fileBuffer.length > 0) {
      writeFileSync(destPath, Buffer.from(fileBuffer))
    } else if (sourcePath && sourcePath.trim() !== '') {
      copyFileSync(sourcePath, destPath)
    } else {
      throw new Error(
        'File upload failed: no file data received (neither a buffer nor a valid file path was provided).'
      )
    }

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
      // pathToFileURL correctly converts backslashes to forward slashes and
      // percent-encodes spaces/special chars — the piece that was missing.
      url: pathToFileURL(destPath).href.replace(/^file:/, 'media:'),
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