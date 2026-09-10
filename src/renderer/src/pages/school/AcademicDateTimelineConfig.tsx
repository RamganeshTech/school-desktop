// src/renderer/src/components/school/AcademicDateTimelineConfig.tsx
import { JSX, useEffect, useState, type FormEvent } from 'react'
import { MousePointerClick, Save, Trash2, Pencil, Info } from 'lucide-react'
import { Card, CardHeader, CardContent } from '@renderer/shared/ui/Card'
import { Button } from '@renderer/shared/ui/Button'
import { Input } from '@renderer/shared/ui/Input'
import { SearchSelect } from '@renderer/shared/ui/SearchSelect'
import { toast } from '@renderer/shared/ui/ToastContext'
import { getAcademicYears } from '@renderer/lib/getAcademicYears'
import type { AcademicTermDate, SchoolOutput } from '@renderer/types/school.types'
import InfoTooltip from '@renderer/shared/ui/InfoTooltip'

const formatForInput = (value?: string | null): string => {
    if (!value) return ''
    const d = new Date(value)
    return isNaN(d.getTime()) ? '' : d.toISOString().split('T')[0]
}

const formatForDisplay = (value?: string | null): JSX.Element | string => {
    if (!value) return <span className="text-subtle italic text-xs">Not set</span>
    const d = new Date(value)
    return isNaN(d.getTime())
        ? '—'
        : d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

interface FormState {
    firstTerm: string
    secondTerm: string
    thirdTerm: string
}

const EMPTY_FORM: FormState = { firstTerm: '', secondTerm: '', thirdTerm: '' }

export function AcademicDateTimelineConfig(): JSX.Element {
    const [school, setSchool] = useState<SchoolOutput | null>(null)
    const [selectedYear, setSelectedYear] = useState<string>('')
    const [isEditing, setIsEditing] = useState(false)
    const [form, setForm] = useState<FormState>(EMPTY_FORM)
    const [isSaving, setIsSaving] = useState(false)
    const [isDeleting, setIsDeleting] = useState(false)

    const academicYearOptions = getAcademicYears()

    const loadSchool = (): void => {
        window.api.school.getCurrent().then((result: SchoolOutput | null) => {
            setSchool(result)
            if (result && !selectedYear) setSelectedYear(result.currentAcademicYear ?? '')
        })
    }

    useEffect(() => {
        loadSchool()
    }, [])

    const existingConfig: AcademicTermDate | undefined = school?.academicTermDates?.find(
        (term) => term.academicYear === selectedYear
    )

    useEffect(() => {
        if (!selectedYear) return
        if (existingConfig) {
            setIsEditing(false)
            setForm({
                firstTerm: formatForInput(existingConfig.firstTerm),
                secondTerm: formatForInput(existingConfig.secondTerm),
                thirdTerm: formatForInput(existingConfig.thirdTerm)
            })
        } else {
            setIsEditing(true)
            setForm(EMPTY_FORM)
        }
    }, [selectedYear, school?.academicTermDates])

    const handleSave = async (e: FormEvent): Promise<void> => {
        e.preventDefault()
        if (!selectedYear || !school) return

        setIsSaving(true)
        try {
            const result = await window.api.school.updateAcademicTermDates(school._id, {
                academicYear: selectedYear,
                firstTerm: form.firstTerm || null,
                secondTerm: form.secondTerm || null,
                thirdTerm: form.thirdTerm || null
            })

            // console.log("result", result)
            if (!result.ok) {
                toast.error(result.message ?? 'Could not save term dates')
                return
            }
            toast.success('Term dates saved successfully')
            setIsEditing(false)
            loadSchool()
        } catch (error: any) {
            // console.log("error form the udpate academic dates", error)
            toast.error(error?.message || 'Something went wrong while saving')
        } finally {
            setIsSaving(false)
        }
    }

    const handleDelete = async (): Promise<void> => {
        if (!existingConfig || !school) return
        if (!confirm(`Delete the timeline for ${selectedYear}?`)) return

        setIsDeleting(true)
        try {
            const result = await window.api.school.deleteAcademicTermDates(school._id, selectedYear)
            if (!result.ok) {
                toast.error(result.message ?? 'Could not delete timeline')
                return
            }
            toast.success('Timeline deleted')
            loadSchool()
        } catch {
            toast.error('Something went wrong while deleting')
        } finally {
            setIsDeleting(false)
        }
    }

    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            {/* LEFT: Year selector + configured list */}
            <Card className="lg:col-span-1">
                <CardHeader title="Select timeline" subtitle="Choose an academic year to manage" />
                <CardContent className="flex flex-col gap-4">
                    <SearchSelect
                        label="Academic year"
                        options={academicYearOptions}
                        value={selectedYear}
                        onChange={(opt) => setSelectedYear(String(opt.value))}
                        placeholder="Select year..."
                    />

                    {(school?.academicTermDates?.length ?? 0) > 0 && (
                        <div className="pt-3 border-t border-border-soft">
                            <p className="text-[10px] font-bold text-muted uppercase tracking-wider mb-2">
                                Configured years
                            </p>
                            <div className="flex flex-col gap-1.5 max-h-60 overflow-y-auto show-scrollbar pr-1">
                                {school?.academicTermDates.map((term) => {
                                    const isSelected = selectedYear === term.academicYear
                                    return (
                                        <button
                                            key={term.academicYear}
                                            type="button"
                                            onClick={() => setSelectedYear(term.academicYear)}
                                            className={`flex items-center justify-between px-3 py-2 rounded-lg border text-sm transition-colors ${isSelected
                                                    ? 'bg-primary-chip border-primary text-primary font-semibold'
                                                    : 'bg-surface border-border hover:border-primary/40 text-foreground'
                                                }`}
                                        >
                                            <span>{term.academicYear}</span>
                                            {school.currentAcademicYear === term.academicYear && (
                                                <span className="px-2 py-0.5 bg-success-soft text-success text-[10px] uppercase rounded font-bold">
                                                    Current
                                                </span>
                                            )}
                                        </button>
                                    )
                                })}
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* RIGHT: Details / form */}
            <Card className="lg:col-span-2">
                <div className="flex justify-between items-center border-b border-border px-5 py-4">
                    <div>
                        <h3 className="text-sm font-semibold text-heading">
                            {selectedYear ? `Timeline: ${selectedYear}` : 'Timeline details'}
                        </h3>
                        <p className="text-xs text-muted mt-0.5">
                            {selectedYear ? 'Term start dates for this academic year' : 'Select a year to begin'}
                        </p>
                    </div>
                    <InfoTooltip  description='This Academic Date configuration is used to for update and track the Fee Status of each student.' />
                </div>

                <CardContent>
                    {!selectedYear ? (
                        <div className="flex flex-col items-center justify-center py-16 text-center border border-dashed border-border rounded-xl">
                            <MousePointerClick size={26} className="text-subtle mb-2" aria-hidden="true" />
                            <p className="text-sm font-semibold text-heading">No year selected</p>
                            <p className="text-xs text-muted mt-1 max-w-sm">
                                Select an academic year on the left to view or edit its term dates.
                            </p>
                        </div>
                    ) : existingConfig && !isEditing ? (
                        <div className="flex flex-col gap-4">
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                {(['firstTerm', 'secondTerm', 'thirdTerm'] as const).map((key, i) => (
                                    <div
                                        key={key}
                                        className="flex flex-col items-center justify-center p-4 bg-surface-hover rounded-lg border border-border-soft text-center"
                                    >
                                        <p className="text-[11px] font-bold text-muted uppercase tracking-wider mb-2">
                                            Term {i + 1}
                                        </p>
                                        <p className="text-sm font-semibold text-heading">
                                            {formatForDisplay(existingConfig[key])}
                                        </p>
                                    </div>
                                ))}
                            </div>

                            <div className="flex items-center justify-end gap-3 pt-4 border-t border-border-soft">
                                <Button
                                    type="button"
                                    variant="danger"
                                    leftIcon={<Trash2 size={15} />}
                                    onClick={handleDelete}
                                    isLoading={isDeleting}
                                >
                                    Delete
                                </Button>
                                <Button
                                    type="button"
                                    leftIcon={<Pencil size={15} />}
                                    onClick={() => setIsEditing(true)}
                                >
                                    Edit dates
                                </Button>
                            </div>
                        </div>
                    ) : (
                        <form onSubmit={handleSave} className="flex flex-col gap-6">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <Input
                                    type="date"
                                    label="Term 1 start date"
                                    value={form.firstTerm}
                                    onChange={(e) => setForm((prev) => ({ ...prev, firstTerm: e.target.value }))}
                                />
                                <Input
                                    type="date"
                                    label="Term 2 start date"
                                    value={form.secondTerm}
                                    onChange={(e) => setForm((prev) => ({ ...prev, secondTerm: e.target.value }))}
                                />
                                <Input
                                    type="date"
                                    label="Term 3 start date"
                                    value={form.thirdTerm}
                                    onChange={(e) => setForm((prev) => ({ ...prev, thirdTerm: e.target.value }))}
                                />
                            </div>

                            <div className="pt-4 border-t border-border-soft flex items-center justify-end gap-3">
                                {existingConfig && (
                                    <Button type="button" variant="outline" onClick={() => setIsEditing(false)}>
                                        Cancel
                                    </Button>
                                )}
                                <Button type="submit" leftIcon={<Save size={15} />} isLoading={isSaving}>
                                    {existingConfig ? 'Update timeline' : 'Save timeline'}
                                </Button>
                            </div>

                            {!existingConfig && (
                                <div className="bg-primary-chip border border-primary/20 rounded-lg p-3 flex items-start gap-2.5">
                                    <Info size={15} className="text-primary shrink-0 mt-0.5" aria-hidden="true" />
                                    <p className="text-xs text-muted leading-relaxed">
                                        No timeline exists yet for <strong className="text-heading">{selectedYear}</strong>.
                                        Saving will create one.
                                    </p>
                                </div>
                            )}
                        </form>
                    )}
                </CardContent>
            </Card>
        </div>
    )
}