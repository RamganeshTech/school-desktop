// src/main/types/feeStructure.types.ts

export interface FeeStructureOutput {
  _id: string
  schoolId: string
  classId: string
  type: 'old' | 'new' | null
  feeHeads: Record<string, number>
  totalAmount: number
  createdAt: number
  updatedAt: number
}

export interface SetFeeStructurePayload {
  schoolId: string
  classId: string
  type: 'old' | 'new'
  feeHead: Record<string, number> // matches source payload key name — dynamic head amounts submitted by caller
}

export interface GetFeeStructureByClassPayload {
  schoolId: string
  classId: string
}

export interface DeleteFeeStructurePayload {
  id: string
}