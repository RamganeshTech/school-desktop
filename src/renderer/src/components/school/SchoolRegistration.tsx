// src/renderer/src/components/school/SchoolRegistration.tsx
import { useState, useCallback, JSX } from 'react'
import { Building2, Mail, Phone, MapPin, Image as ImageIcon, X } from 'lucide-react'
import { Card, CardContent, CardHeader } from '@renderer/shared/ui/Card'
import { Input } from '@renderer/shared/ui/Input'
import { Button } from '@renderer/shared/ui/Button'
import { toast } from '@renderer/shared/ui/ToastContext'
import { getAcademicYears } from '@renderer/lib/getAcademicYears'
import { SearchSelect } from '@renderer/shared/ui/SearchSelect'
import { schoolEvents } from '@renderer/events/schoolEvents'


interface FormState {
    name: string
    schoolCode: string
    email: string
    phoneNo: string
    address: string
    currentAcademicYear: string

}

interface LogoState {
    path: string
    name: string
    previewUrl: string
}

const INITIAL_FORM: FormState = {
    name: '',
    schoolCode: '',
    email: '',
    phoneNo: '',
    address: '',
    currentAcademicYear: ''

}

function isValidEmail(value: string): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
}

function isValidPhone(value: string): boolean {
    return /^[0-9]{10}$/.test(value)
}

export function SchoolRegistration(): JSX.Element {
    const [form, setForm] = useState<FormState>(INITIAL_FORM)
    const [logo, setLogo] = useState<LogoState | null>(null)
    const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({})
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [submitError, setSubmitError] = useState<string | null>(null)
    const [submitSuccess, setSubmitSuccess] = useState(false)

    const academicYearOptions = getAcademicYears()

    const updateField = useCallback((field: keyof FormState, value: string) => {
        setForm((prev) => ({ ...prev, [field]: value }))
        setErrors((prev) => ({ ...prev, [field]: undefined }))
    }, [])

    const handlePickLogo = useCallback(async () => {
        const result = await window.api.dialog.selectFile([
            { name: 'Images', extensions: ['jpg', 'jpeg', 'png', 'webp'] }
        ])
        if (!result) return
        setLogo({ path: result.path, name: result.name, previewUrl: `file://${result.path}` })
    }, [])

    const validate = useCallback((): boolean => {
        const nextErrors: Partial<Record<keyof FormState, string>> = {}

        if (!form.name.trim()) nextErrors.name = 'School name is required'
        if (!form.schoolCode.trim()) nextErrors.schoolCode = 'School code is required'
        if (!form.email.trim()) {
            nextErrors.email = 'Email is required'
        } else if (!isValidEmail(form.email.trim())) {
            nextErrors.email = 'Enter a valid email address'
        }
        if (!form.phoneNo.trim()) {
            nextErrors.phoneNo = 'Phone number is required'
        } else if (!isValidPhone(form.phoneNo.trim())) {
            nextErrors.phoneNo = 'Enter a 10-digit phone number'
        }

        if (!form.currentAcademicYear.trim()) {
            nextErrors.currentAcademicYear = 'Academic year is required'
        }

        setErrors(nextErrors)
        return Object.keys(nextErrors).length === 0
    }, [form])

    const handleSubmit = useCallback(
        async (e: React.FormEvent) => {
            e.preventDefault()
            setSubmitError(null)
            setSubmitSuccess(false)

            if (!validate()) return

            setIsSubmitting(true)
            try {

                const result = await window.api.school.create({
                    name: form.name.trim(),
                    schoolCode: form.schoolCode.trim(),
                    email: form.email.trim(),
                    phoneNo: form.phoneNo.trim(),
                    address: form.address.trim() || null,
                    currentAcademicYear: form.currentAcademicYear,
                    logo: null // attached below via updateLogo, once the school has an _id
                })

                toast.success('Created successfully!')

                if (!result.ok) {
                    setSubmitError(result.message ?? 'Could not create school')
                    return
                }

                // Logo upload needs an existing school id, so it runs as a follow-up call
                if (logo && result.data) {
                    await window.api.school.updateLogo(result.data._id, {
                        path: logo.path,
                        originalName: logo.name,
                        mimeType: 'image/*'
                    })
                }

                setSubmitSuccess(true)
                setForm(INITIAL_FORM)
                setLogo(null)
                schoolEvents.emitSchoolCreated()   // ← add this line
            } catch (error) {
                setSubmitError('Something went wrong. Please try again.')
                toast.error(error instanceof Error ? error.message : 'Failed to update')
            } finally {
                setIsSubmitting(false)
            }
        },
        [form, logo, validate]
    )

    return (
        <form onSubmit={handleSubmit} className="w-full max-w-3xl mx-auto flex flex-col gap-6">
            {submitSuccess && (
                <div className="rounded-lg border border-success bg-success-soft px-4 py-3 text-sm text-success">
                    School registered successfully.
                </div>
            )}
            {submitError && (
                <div role="alert" className="rounded-lg border border-danger bg-danger-soft px-4 py-3 text-sm text-danger">
                    {submitError}
                </div>
            )}

            <Card>
                <CardHeader title="School details" subtitle="Basic information used across the app" />
                <CardContent>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
                        <Input
                            label="School name"
                            required
                            value={form.name}
                            onChange={(e) => updateField('name', e.target.value)}
                            error={errors.name}
                            leftIcon={<Building2 size={18} />}
                            placeholder="Rams Public School"
                        />
                        <Input
                            label="School code"
                            required
                            value={form.schoolCode}
                            onChange={(e) => updateField('schoolCode', e.target.value)}
                            error={errors.schoolCode}
                            placeholder="RPS001"
                        />
                        <Input
                            label="Email"
                            type="email"
                            required
                            value={form.email}
                            onChange={(e) => updateField('email', e.target.value)}
                            error={errors.email}
                            leftIcon={<Mail size={18} />}
                            placeholder="office@school.edu"
                        />
                        <Input
                            label="Phone number"
                            type="tel"
                            required
                            value={form.phoneNo}
                            onChange={(e) => updateField('phoneNo', e.target.value)}
                            error={errors.phoneNo}
                            leftIcon={<Phone size={18} />}
                            placeholder="9876543210"
                        />
                        <div className="sm:col-span-2">
                            <Input
                                label="Address"
                                optional
                                value={form.address}
                                onChange={(e) => updateField('address', e.target.value)}
                                leftIcon={<MapPin size={18} />}
                                placeholder="Street, city, state, PIN"
                            />
                        </div>

                        <div className="sm:col-span-2">
                            <SearchSelect
                                label="Academic year"
                                required
                                options={academicYearOptions}
                                value={form.currentAcademicYear || null}
                                onChange={(option) => {
                                    setForm((prev) => ({ ...prev, currentAcademicYear: String(option.value) }))
                                    setErrors((prev) => ({ ...prev, currentAcademicYear: undefined }))
                                }}
                                onClear={() => setForm((prev) => ({ ...prev, currentAcademicYear: '' }))}
                                error={errors.currentAcademicYear}
                                placeholder="Select academic year"
                            />
                        </div>
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader title="Logo" subtitle="Optional — shown on receipts and the app header" />
                <CardContent>
                    <div className="flex items-center gap-4">
                        <div className="w-16 h-16 rounded-lg border border-border bg-surface-hover flex items-center justify-center overflow-hidden shrink-0">
                            {logo ? (
                                <img src={logo.previewUrl} alt="School logo preview" className="w-full h-full object-cover" />
                            ) : (
                                <ImageIcon size={22} className="text-subtle" aria-hidden="true" />
                            )}
                        </div>
                        <div className="flex items-center gap-2">
                            <Button type="button" variant="outline" size="sm" onClick={handlePickLogo}>
                                {logo ? 'Change logo' : 'Choose logo'}
                            </Button>
                            {logo && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => setLogo(null)}
                                    leftIcon={<X size={14} />}
                                >
                                    Remove
                                </Button>
                            )}
                        </div>
                    </div>
                </CardContent>
            </Card>

            <div className="flex justify-end gap-3">
                <Button type="submit" isLoading={isSubmitting} loadingText="Saving...">
                    Register school
                </Button>
            </div>
        </form>
    )
}



