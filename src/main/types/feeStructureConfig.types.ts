// src/main/types/feeStructureConfig.types.ts

export const ALLOWED_TERMS = ['firstTerm', 'secondTerm', 'thirdTerm'] as const
export type AllowedTerm = (typeof ALLOWED_TERMS)[number]

export interface FeeHeadConfigItem {
  feeHead: string
  associatedTerm: AllowedTerm | null
  isTerm: boolean
  modules: string[]   // NEW — modules that unlock once this feeHead is fully paid

}

export interface FeeStructureConfigOutput {
  _id: string
  schoolId: string
  feeHeads: FeeHeadConfigItem[]
  isActive: boolean
  createdAt: number
  updatedAt: number
}

// --- Raw input from the caller before validation/sanitization ---
export interface RawFeeHeadInput {
  feeHead?: unknown
  associatedTerm?: unknown
  isTerm?: unknown
  modules?: string[]   // NEW
}

export interface UpsertFeeConfigPayload {
  schoolId: string
  feeHeads?: RawFeeHeadInput[]
  isActive?: boolean
}

export interface GetFeeConfigPayload {
  schoolId: string
}