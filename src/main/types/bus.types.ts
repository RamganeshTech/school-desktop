// src/main/types/bus.types.ts
import type { StoredFile } from '../services/fileStorageService'

export interface StatutoryDocument {
  _id: string
  documentName: string | null
  expiry: number | null       // epoch ms
  lastCost: number
  status: 'valid' | 'expiring_soon' | 'expired'
  files: StoredFile[]
}

export interface BusCreateInput {
  schoolId: string
  busNumber?: string | null
  registrationNo?: string | null
  makeModel?: string | null
  year?: number | null
  seatingCapacity?: number | null
  fuelType?: string | null
  chassisNo?: string | null
  engineNo?: string | null
  purchaseDate?: number | null
  rcOwner?: string | null
  nextServiceDate?: number | null
  lastServiceDate?: number | null
  assignedDriverId?: string | null
  operationalStatus?: 'active' | 'in_service' | 'on_trip' | 'inactive'
  statutoryDocuments?: StatutoryDocument[]
}

export interface BusUpdateInput extends Partial<Omit<BusCreateInput, 'schoolId'>> {}

export interface BusOutput extends BusCreateInput {
  _id: string
  operationalStatus: 'active' | 'in_service' | 'on_trip' | 'inactive'
  statutoryDocuments: StatutoryDocument[]
  createdAt: number
  updatedAt: number
}

export interface BusFilters {
  schoolId: string
  operationalStatus?: string
  search?: string
  nextServiceFrom?: number
  nextServiceTo?: number
}

export interface StatutoryDocumentInput {
  _id?: string
  documentName?: string | null
  expiry?: number | null
  lastCost?: number
  status?: 'valid' | 'expiring_soon' | 'expired'
}

export interface DocumentFileInput {
  documentIndex: number   // matches the index in the submitted statutoryDocuments array
  path?: string
  fileBuffer?: Buffer
  originalName: string
  mimeType: string
}