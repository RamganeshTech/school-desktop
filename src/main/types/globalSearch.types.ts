// src/main/types/globalSearch.types.ts

export interface SearchResult {
  type: string
  _id: string
  uniqueId: string
  title: string
  subtitle?: string
  path: string
}