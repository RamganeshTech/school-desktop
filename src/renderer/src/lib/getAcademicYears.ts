// src/renderer/src/lib/getAcademicYears.ts

import { SelectOption } from "@renderer/shared/ui/SearchSelect"

export function getAcademicYears(): SelectOption[] {
  const currentYear = new Date().getFullYear()
  const startYear = currentYear - 10 // 10 years back

  const options: SelectOption[] = []

  for (let i = 0; i <= 20; i++) {
    const year = startYear + i
    const academicYear = `${year}-${year + 1}`
    options.push({ label: academicYear, value: academicYear })
  }

  return options
}