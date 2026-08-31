// src/main/services/feeStructureConfigService.ts
import { feeStructureConfigRepo } from '../../db/repositories/fee_structure/feeStructureConfigRepo'
import {
  type FeeHeadConfigItem,
  type RawFeeHeadInput,
  type UpsertFeeConfigPayload,
  type GetFeeConfigPayload,
  ALLOWED_TERMS
} from '../../types/feeStructureConfig.types'

function validateAndSanitizeFeeHeads(feeHeads: RawFeeHeadInput[] | undefined): FeeHeadConfigItem[] {
  const validated: FeeHeadConfigItem[] = []
  if (!feeHeads || !Array.isArray(feeHeads)) return validated

  const seenCombinations = new Set<string>()

  for (const item of feeHeads) {
    if (!item.feeHead || typeof item.feeHead !== 'string' || item.feeHead.trim() === '') {
      throw new Error('A valid feeHead name is required for all entries.')
    }

    const cleanedFeeHead = item.feeHead.trim()
    let finalAssociatedTerm: FeeHeadConfigItem['associatedTerm'] = null

    if (item.isTerm === true) {
      if (!ALLOWED_TERMS.includes(item.associatedTerm as any)) {
        throw new Error(
          `Invalid term for '${cleanedFeeHead}'. If isTerm is true, associatedTerm must be one of: ${ALLOWED_TERMS.join(', ')}`
        )
      }
      finalAssociatedTerm = item.associatedTerm as FeeHeadConfigItem['associatedTerm']
    }

    const combinationKey = `${cleanedFeeHead.toLowerCase()}_${finalAssociatedTerm || 'global'}`
    if (seenCombinations.has(combinationKey)) {
      throw new Error(
        `Duplicate entry detected: '${cleanedFeeHead}' is already assigned to ${finalAssociatedTerm || 'the global non-term list'}.`
      )
    }
    seenCombinations.add(combinationKey)

    const sanitizedModules = Array.isArray(item.modules)
      ? Array.from(
        new Set(
          item.modules
            .filter((m) => typeof m === 'string' && m.trim() !== '')
            .map((m) => m.trim().toUpperCase())
        )
      )
      : []

    validated.push({
      feeHead: cleanedFeeHead,
      associatedTerm: finalAssociatedTerm,
      isTerm: item.isTerm === true,
      modules: sanitizedModules
    })
  }

  return validated
}

export const feeStructureConfigService = {
  upsertFeeConfig(payload: UpsertFeeConfigPayload) {
    if (!payload.schoolId) {
      throw new Error('School ID is required')
    }

    const validatedFeeHeads = validateAndSanitizeFeeHeads(payload.feeHeads)

    return feeStructureConfigRepo.upsertFeeStructureConfig({
      schoolId: payload.schoolId,
      feeHeads: validatedFeeHeads,
      isActive: payload.isActive !== undefined ? payload.isActive : true
    })
  },

  getFeeConfig(payload: GetFeeConfigPayload) {
    if (!payload.schoolId) {
      throw new Error('School ID is required')
    }

    const config = feeStructureConfigRepo.findFeeStructureConfigBySchool(payload.schoolId)
    if (!config) {
      throw new Error('No fee configuration found for this school')
    }
    return config
  }
}