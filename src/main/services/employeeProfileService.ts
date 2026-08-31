import { employeeProfileRepo } from '../db/repositories/employeeProfileRepo'
import { fileStorageService } from './fileStorageService'
import { randomUUID } from 'crypto'

export const employeeProfileService = {
  async upsertProfile(userId: string, input: any) {
    const existing = employeeProfileRepo.findByUserId(userId)
    const dataToSave = { ...input }

    // Process specific ID documents
    if (input.panFile) {
      dataToSave.panDocument = fileStorageService.save('', input.panFile.originalName, input.panFile.mimeType, input.panFile.fileBuffer)
    }
    if (input.aadhaarFile) {
      dataToSave.aadhaarDocument = fileStorageService.save('', input.aadhaarFile.originalName, input.aadhaarFile.mimeType, input.aadhaarFile.fileBuffer)
    }
    if (input.appointmentLetterFile) {
      dataToSave.appointmentLetter = fileStorageService.save('', input.appointmentLetterFile.originalName, input.appointmentLetterFile.mimeType, input.appointmentLetterFile.fileBuffer)
    }

    // Process general documents
    if (input.newDocuments && input.newDocuments.length > 0) {
      const savedDocs = input.newDocuments.map((f: any) => 
        fileStorageService.save('', f.originalName, f.mimeType, f.fileBuffer)
      )
      dataToSave.documents = [...(existing?.documents || []), ...savedDocs]
    }

    // Process salary slip
    if (input.salaryAmount || input.salaryDate || input.salarySlipFile) {
      let savedSlipDoc: any = null
      if (input.salarySlipFile) {
        savedSlipDoc = fileStorageService.save('', input.salarySlipFile.originalName, input.salarySlipFile.mimeType, input.salarySlipFile.fileBuffer)
      }
      
      const newSlip = {
        _id: randomUUID(),
        amount: input.salaryAmount ? Number(input.salaryAmount) : null,
        salaryDate: input.salaryDate ? new Date(input.salaryDate).getTime() : null,
        file: savedSlipDoc
      }
      dataToSave.salarySlips = [...(existing?.salarySlips || []), newSlip]
    }

    return employeeProfileRepo.upsert(userId, dataToSave)
  },

  deleteSpecificDocument(userId: string, field: string) {
    const allowedFields = ['panDocument', 'aadhaarDocument', 'appointmentLetter']
    if (!allowedFields.includes(field)) throw new Error('Invalid document field')
    
    // Deleting the document sets that field to null in the database
    return employeeProfileRepo.upsert(userId, { [field]: null })
  },

  deleteGeneralDocument(userId: string, documentKey: string) {
    const profile = employeeProfileRepo.findByUserId(userId)
    if (!profile) throw new Error('Profile not found')

    const updatedDocs = profile.documents.filter((doc: any) => doc.key !== documentKey)
    fileStorageService.delete(documentKey) // Remove from disk
    
    return employeeProfileRepo.upsert(userId, { documents: updatedDocs })
  },

  deleteSalarySlip(userId: string, slipId: string) {
    const profile = employeeProfileRepo.findByUserId(userId)
    if (!profile) throw new Error('Profile not found')

    const slipToDelete = profile.salarySlips.find((s: any) => s._id === slipId)
    if (slipToDelete && slipToDelete.file) {
      fileStorageService.delete(slipToDelete.file.key)
    }

    const updatedSlips = profile.salarySlips.filter((s: any) => s._id !== slipId)
    return employeeProfileRepo.upsert(userId, { salarySlips: updatedSlips })
  }
}