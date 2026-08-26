// src/main/types/billBook.types.ts

export interface BillBookOutput {
  _id: string
  schoolId: string
  academicYear: string | null
  bookName: string
  billNumber: string
  isActive: boolean
  createdBy: string
  createdAt: number
  updatedAt: number
}

export interface BillBookCreateInput {
  schoolId: string
  academicYear?: string | null
  bookName: string
  billNumber: string
  isActive?: boolean
  createdBy: string
}

export interface BillBookUpdateInput {
  bookName?: string
  isActive?: boolean
  billNumber?: string
}

// --- IPC payload shapes ---
export interface CreateBillBookPayload {
  schoolId: string
  bookName: string
  billNumber: string
  createdBy: string
}

export interface UpdateBillBookPayload {
  id: string
  bookName?: string
  isActive?: boolean
}

export interface EditBillNumberPayload {
  id: string
  newBillNumber: string
}

export interface DeleteBillBookPayload {
  id: string
}