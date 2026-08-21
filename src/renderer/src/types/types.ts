// src/shared/types/storedFile.ts
export interface StoredFile {
  type: 'image' | 'pdf' | 'video'
  key: string
  url: string
  originalName: string
  uploadedAt: string
}