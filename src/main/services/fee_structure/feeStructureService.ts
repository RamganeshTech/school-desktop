// src/main/services/feeStructureService.ts
import { feeStructureConfigRepo } from '../../db/repositories/fee_structure/feeStructureConfigRepo'
import { feeStructureRepo } from '../../db/repositories/fee_structure/feeStructureRepo'
import type {
  SetFeeStructurePayload,
  GetFeeStructureByClassPayload,
  DeleteFeeStructurePayload,
  FeeStructureOutput
} from '../../types/feeStructure.types'

export const feeStructureService = {
  setFeeStructure(payload: SetFeeStructurePayload): FeeStructureOutput {
    const { schoolId, classId, feeHead, type } = payload

    if (!schoolId || !classId || !feeHead) {
      throw new Error('schoolId, classId, and feeHead are required')
    }
    if (!type || (type !== 'old' && type !== 'new')) {
      throw new Error('type is required, it should be either new or old only')
    }

    const config = feeStructureConfigRepo.findFeeStructureConfigBySchool(schoolId)
    if (!config || !config.feeHeads || config.feeHeads.length === 0) {
      throw new Error('No FeeStructureConfig found for this school. Please configure fee heads first.')
    }

    const allowedHeads = config.feeHeads.map((h) => h.feeHead)
    const submittedHeads = Object.keys(feeHead)
    const invalidHeads = submittedHeads.filter((h) => !allowedHeads.includes(h))
    if (invalidHeads.length > 0) {
      throw new Error(
        `Invalid fee heads: [${invalidHeads.join(', ')}]. Allowed heads: [${allowedHeads.join(', ')}]`
      )
    }

    const cleanFeeHeads: Record<string, number> = {}
    for (const head of allowedHeads) {
      cleanFeeHeads[head] = Number(feeHead[head] || 0)
    }

    const totalAmount = Object.values(cleanFeeHeads).reduce((sum, val) => sum + val, 0)

    const updated = feeStructureRepo.upsertFeeStructure({
      schoolId,
      classId,
      type,
      feeHeads: cleanFeeHeads,
      totalAmount
    })

    // TODO: audit log offline — mirrors createAuditLog(action: 'create', module: 'fee_structure', ...)

    return updated
  },

  getFeeStructureByClass(payload: GetFeeStructureByClassPayload): FeeStructureOutput[] {
    const { schoolId, classId } = payload
    if (!schoolId || !classId) {
      throw new Error('schoolId and classId are required')
    }

    const structures = feeStructureRepo.findAllFeeStructuresByClass(schoolId, classId)

    if (structures.length === 0) {
      // No structure yet — return a default shell built from the config's
      // fee heads (all zeroed) so the frontend knows what heads to render.
      const config = feeStructureConfigRepo.findFeeStructureConfigBySchool(schoolId)
      const emptyHeads: Record<string, number> = {}
      if (config) {
        for (const h of config.feeHeads) emptyHeads[h.feeHead] = 0
      }
      return [
        {
          type: null,
          feeHeads: emptyHeads,
          totalAmount: 0
        } as FeeStructureOutput
      ]
    }

    return structures
  },

  deleteFeeStructure(payload: DeleteFeeStructurePayload): FeeStructureOutput {
    const deleted = feeStructureRepo.deleteFeeStructureById(payload.id)
    if (!deleted) {
      // Source silently crashes into a generic 500 here (null-deref on the
      // deleted doc) instead of a real "not found" — not reproducing that,
      // see flag above.
      throw new Error('Fee structure not found')
    }

    // TODO: archive-before-delete offline — no equivalent to archiveData()
    // yet, same gap flagged for deleteStudentRecord.

    return deleted
  }
}