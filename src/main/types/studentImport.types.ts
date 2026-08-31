// src/main/types/studentImport.types.ts

export interface ImportStudentsPayload {
  schoolId: string
  filePath: string
}

export interface ImportRowError {
  row: number
  studentName?: string
  reason: string
}

export interface ImportSummary {
  totalRows: number
  insertedCount: number
  skippedCount: number
  errors: ImportRowError[]
}