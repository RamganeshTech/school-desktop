// src/main/db/repositories/busRepo.ts
import { randomUUID } from 'crypto'
import { db } from '../../../config/db'
import type { BusCreateInput, BusUpdateInput, BusOutput, BusFilters } from '../../../types/bus.types'

function parseRow(row: any): BusOutput {
  return {
    ...row,
    statutoryDocuments: row.statutoryDocuments ? JSON.parse(row.statutoryDocuments) : [],
    isActive: undefined // no isActive field on bus — omit if accidentally spread
  } as BusOutput
}

export const busRepo = {

  create(input: BusCreateInput): BusOutput {
    const _id = randomUUID()
    const now = Date.now()

    db.prepare(
      `
      INSERT INTO buses (
        _id, schoolId, busNumber, registrationNo, makeModel, year, seatingCapacity,
        fuelType, chassisNo, engineNo, purchaseDate, rcOwner,
        statutoryDocuments, nextServiceDate, lastServiceDate,
        assignedDriverId, operationalStatus, createdAt, updatedAt
      ) VALUES (
        @_id, @schoolId, @busNumber, @registrationNo, @makeModel, @year, @seatingCapacity,
        @fuelType, @chassisNo, @engineNo, @purchaseDate, @rcOwner,
        @statutoryDocuments, @nextServiceDate, @lastServiceDate,
        @assignedDriverId, @operationalStatus, @createdAt, @updatedAt
      )
      `
    ).run({
      _id,
      schoolId: input.schoolId,
      busNumber: input.busNumber ?? null,
      registrationNo: input.registrationNo ?? null,
      makeModel: input.makeModel ?? null,
      year: input.year ?? null,
      seatingCapacity: input.seatingCapacity ?? null,
      fuelType: input.fuelType ?? null,
      chassisNo: input.chassisNo ?? null,
      engineNo: input.engineNo ?? null,
      purchaseDate: input.purchaseDate ?? null,
      rcOwner: input.rcOwner ?? null,
      statutoryDocuments: JSON.stringify(input.statutoryDocuments ?? []),
      nextServiceDate: input.nextServiceDate ?? null,
      lastServiceDate: input.lastServiceDate ?? null,
      assignedDriverId: input.assignedDriverId ?? null,
      operationalStatus: input.operationalStatus ?? 'active',
      createdAt: now,
      updatedAt: now
    })

    return this.findById(_id) as BusOutput
  },

  findById(_id: string): BusOutput | null {
    const row = db.prepare(`SELECT * FROM buses WHERE _id = ?`).get(_id)
    return row ? parseRow(row) : null
  },

  findAll(filters: BusFilters): BusOutput[] {
    const where: string[] = ['schoolId = @schoolId']
    const params: Record<string, any> = { schoolId: filters.schoolId }

    if (filters.operationalStatus) {
      where.push('operationalStatus = @operationalStatus')
      params.operationalStatus = filters.operationalStatus
    }
    if (filters.nextServiceFrom) {
      where.push('nextServiceDate >= @nextServiceFrom')
      params.nextServiceFrom = filters.nextServiceFrom
    }
    if (filters.nextServiceTo) {
      where.push('nextServiceDate <= @nextServiceTo')
      params.nextServiceTo = filters.nextServiceTo
    }
    if (filters.search) {
      where.push(`(
        busNumber LIKE @search OR registrationNo LIKE @search OR
        chassisNo LIKE @search OR engineNo LIKE @search OR
        rcOwner LIKE @search OR makeModel LIKE @search
      )`)
      params.search = `%${filters.search}%`
    }

    const rows = db
      .prepare(`SELECT * FROM buses WHERE ${where.join(' AND ')} ORDER BY createdAt DESC`)
      .all(params)

    return rows.map(parseRow)
  },

  findDropdown(schoolId: string): { _id: string; busNumber: string | null; registrationNo: string | null; assignedDriverId: string | null }[] {
    const rows = db
      .prepare(`SELECT _id, busNumber, registrationNo, assignedDriverId FROM buses WHERE schoolId = ? ORDER BY createdAt DESC`)
      .all(schoolId) as any[]
    return rows
  },

  update(_id: string, input: BusUpdateInput): BusOutput | null {
    const existing = db.prepare('SELECT * FROM buses WHERE _id = ?').get(_id) as any
    if (!existing) return null

    db.prepare(
      `
      UPDATE buses SET
        busNumber = @busNumber,
        registrationNo = @registrationNo,
        makeModel = @makeModel,
        year = @year,
        seatingCapacity = @seatingCapacity,
        fuelType = @fuelType,
        chassisNo = @chassisNo,
        engineNo = @engineNo,
        purchaseDate = @purchaseDate,
        rcOwner = @rcOwner,
        statutoryDocuments = @statutoryDocuments,
        nextServiceDate = @nextServiceDate,
        lastServiceDate = @lastServiceDate,
        assignedDriverId = @assignedDriverId,
        operationalStatus = @operationalStatus,
        updatedAt = @updatedAt
      WHERE _id = @_id
      `
    ).run({
      _id,
      busNumber: input.busNumber !== undefined ? input.busNumber : existing.busNumber,
      registrationNo: input.registrationNo !== undefined ? input.registrationNo : existing.registrationNo,
      makeModel: input.makeModel !== undefined ? input.makeModel : existing.makeModel,
      year: input.year !== undefined ? input.year : existing.year,
      seatingCapacity: input.seatingCapacity !== undefined ? input.seatingCapacity : existing.seatingCapacity,
      fuelType: input.fuelType !== undefined ? input.fuelType : existing.fuelType,
      chassisNo: input.chassisNo !== undefined ? input.chassisNo : existing.chassisNo,
      engineNo: input.engineNo !== undefined ? input.engineNo : existing.engineNo,
      purchaseDate: input.purchaseDate !== undefined ? input.purchaseDate : existing.purchaseDate,
      rcOwner: input.rcOwner !== undefined ? input.rcOwner : existing.rcOwner,
      statutoryDocuments: input.statutoryDocuments !== undefined
        ? JSON.stringify(input.statutoryDocuments)
        : existing.statutoryDocuments,
      nextServiceDate: input.nextServiceDate !== undefined ? input.nextServiceDate : existing.nextServiceDate,
      lastServiceDate: input.lastServiceDate !== undefined ? input.lastServiceDate : existing.lastServiceDate,
      assignedDriverId: input.assignedDriverId !== undefined ? input.assignedDriverId : existing.assignedDriverId,
      operationalStatus: input.operationalStatus !== undefined ? input.operationalStatus : existing.operationalStatus,
      updatedAt: Date.now()
    })

    return this.findById(_id)
  },

  delete(_id: string): boolean {
    const result = db.prepare('DELETE FROM buses WHERE _id = ?').run(_id)
    return result.changes > 0
  }
}