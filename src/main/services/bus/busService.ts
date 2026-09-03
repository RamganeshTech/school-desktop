// src/main/services/busService.ts
import { randomUUID } from 'crypto'
import { fileStorageService } from '../fileStorageService'
import type {
    BusCreateInput,
    BusUpdateInput,
    BusOutput,
    BusFilters,
    StatutoryDocument,
    StatutoryDocumentInput,
    DocumentFileInput
} from '../../types/bus.types'
import { busRepo } from '../../db/repositories/bus/busRepo'

// Fixed set — every bus must have exactly these 5 statutory documents, nothing
// more, nothing less. Mirrors the online controller's ALLOWED_BUS_DOCUMENT_NAMES.
const ALLOWED_BUS_DOCUMENT_NAMES = ['FC', 'Insurance', 'Permit', 'Pollution', 'Road Tax']

function validateBusDocuments(documents: { documentName?: string | null }[]): void {
    const seen = new Set<string>()

    for (const doc of documents) {
        if (!doc.documentName) continue // allow a placeholder row without a name yet

        const name = String(doc.documentName).trim()
        const isAllowed = ALLOWED_BUS_DOCUMENT_NAMES.some(
            (allowed) => allowed.toLowerCase() === name.toLowerCase()
        )
        if (!isAllowed) {
            throw new Error(
                `"${name}" is not a valid statutory document name. Allowed: ${ALLOWED_BUS_DOCUMENT_NAMES.join(', ')}`
            )
        }

        const key = name.toLowerCase()
        if (seen.has(key)) {
            throw new Error(`Duplicate statutory document: "${name}" already exists for this bus`)
        }
        seen.add(key)
    }
}

function buildStoredFile(file: { path?: string; fileBuffer?: Buffer; originalName: string; mimeType: string }) {
    //   return fileStorageService.save(file.fileBuffer || file.path || '', file.originalName, file.mimeType)
    return fileStorageService.save(
        file.path || '',
        file.originalName,
        file.mimeType,
        file.fileBuffer
    )
}

export const busService = {

    create(
        payload: Omit<BusCreateInput, 'statutoryDocuments'> & { statutoryDocuments?: StatutoryDocumentInput[] },
        files: DocumentFileInput[] = []
    ): BusOutput {
        if (!payload.schoolId) throw new Error('schoolId is required.')

        const documentsPayload = payload.statutoryDocuments ?? []
        validateBusDocuments(documentsPayload)

        const builtDocuments: StatutoryDocument[] = documentsPayload.map((doc, index) => {
            const docFiles = files.filter((f) => f.documentIndex === index)
            const uploadedFiles = docFiles.map(buildStoredFile)

            return {
                _id: randomUUID(),
                documentName: doc.documentName ?? null,
                expiry: doc.expiry ?? null,
                lastCost: doc.lastCost ?? 0,
                status: doc.status ?? 'valid',
                files: uploadedFiles
            }
        })

        return busRepo.create({
            ...payload,
            statutoryDocuments: builtDocuments
        })
    },

    getAll(filters: BusFilters): BusOutput[] {
        if (!filters.schoolId) throw new Error('schoolId is required.')
        return busRepo.findAll(filters)
    },

    getDropdown(schoolId: string) {
        if (!schoolId) throw new Error('schoolId is required.')
        return busRepo.findDropdown(schoolId)
    },

    getById(id: string): BusOutput {
        const bus = busRepo.findById(id)
        if (!bus) throw new Error('Bus not found')
        return bus
    },

    update(
        id: string,
        payload: Omit<BusUpdateInput, 'statutoryDocuments'> & { statutoryDocuments?: StatutoryDocumentInput[] },
        files: DocumentFileInput[] = []
    ): BusOutput {
        const existing = busRepo.findById(id)
        if (!existing) throw new Error('Bus not found')

        let finalDocuments = existing.statutoryDocuments

        if (payload.statutoryDocuments !== undefined) {
            const updatedDocuments: StatutoryDocument[] = [...existing.statutoryDocuments]

            for (let index = 0; index < payload.statutoryDocuments.length; index++) {
                const doc = payload.statutoryDocuments[index]
                const docFiles = files.filter((f) => f.documentIndex === index)
                const uploadedFiles = docFiles.map(buildStoredFile)

                if (doc._id) {
                    const existingIndex = updatedDocuments.findIndex((d) => d._id === doc._id)
                    if (existingIndex === -1) continue

                    const existingDoc = updatedDocuments[existingIndex]
                    updatedDocuments[existingIndex] = {
                        _id: existingDoc._id,
                        documentName: doc.documentName ?? existingDoc.documentName ?? null,
                        expiry: doc.expiry ?? existingDoc.expiry ?? null,
                        lastCost: doc.lastCost ?? existingDoc.lastCost ?? 0,
                        status: doc.status ?? existingDoc.status ?? 'valid',
                        files: [...(existingDoc.files ?? []), ...uploadedFiles]
                    }
                } else {
                    updatedDocuments.push({
                        _id: randomUUID(),
                        documentName: doc.documentName ?? null,
                        expiry: doc.expiry ?? null,
                        lastCost: doc.lastCost ?? 0,
                        status: doc.status ?? 'valid',
                        files: uploadedFiles
                    })
                }
            }

            validateBusDocuments(updatedDocuments)
            finalDocuments = updatedDocuments
        }

        const updated = busRepo.update(id, {
            ...payload,
            statutoryDocuments: finalDocuments
        })

        return updated as BusOutput
    },

    delete(id: string): boolean {
        const existing = busRepo.findById(id)
        if (!existing) throw new Error('Bus not found')
        return busRepo.delete(id)
    },

    deleteDocumentAttachment(busId: string, documentId: string, fileKey: string): BusOutput {
        const bus = busRepo.findById(busId)
        if (!bus) throw new Error('Bus not found')

        const document = bus.statutoryDocuments.find((d) => d._id === documentId)
        if (!document) throw new Error('Document not found')

        const file = document.files.find((f) => f.key === fileKey)
        if (!file) throw new Error('File not found')

        fileStorageService.delete(file.key)

        document.files = document.files.filter((f) => f.key !== fileKey)

        const updated = busRepo.update(busId, { statutoryDocuments: bus.statutoryDocuments })
        return updated as BusOutput
    }
}