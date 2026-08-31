// src/renderer/src/components/school/SchoolConfiguration.tsx
import { JSX, useEffect, useState, type ReactNode } from 'react'
import {
    Building2,
    Mail,
    Phone,
    MapPin,
    Calendar,
    Link2,
    Camera,
    Users,
    Play,
    Pencil,
    X,
    Save,
    ImagePlus,
    Settings
} from 'lucide-react'
import { toast } from '@renderer/shared/ui/ToastContext'
import { Tabs, type TabItem } from '@renderer/shared/ui/Tabs'
import { Card, CardContent, CardHeader } from '@renderer/shared/ui/Card'
import { Badge } from '@renderer/shared/ui/Badge'
import { Button } from '@renderer/shared/ui/Button'
import { Input } from '@renderer/shared/ui/Input'
import { SearchSelect } from '@renderer/shared/ui/SearchSelect'
import { getAcademicYears } from '@renderer/lib/getAcademicYears'
import type { SchoolOutput } from '@renderer/types/school.types'
import { AcademicDateTimelineConfig } from './AcademicDateTimelineConfig'
import { AdmissionBookConfiguration } from './admission/AdmissionBookConfiguration'
import BillBookConfig from './billBook/BillBookConfig'
import { ActivationKeyConfig } from './schoolFeeKey/ActivationKeyConfig'

const TABS: TabItem[] = [
    { id: 'general', label: 'General' },
    { id: 'social', label: 'Social' },
    { id: 'academic-term-date', label: 'Academic Dates' },
    { id: 'admission', label: 'Admission Book' },
    { id: 'billBook', label: 'Bill Book' },
    { id: 'activation', label: 'Activation Keys' } // <-- ADD THIS
]

function InfoRow({ icon, label, value }: { icon?: ReactNode; label: string; value: ReactNode }): JSX.Element {
    return (
        <div className="flex items-start gap-3 py-3 border-b border-border-soft last:border-b-0">
            {icon && <span className="text-subtle shrink-0 mt-0.5">{icon}</span>}
            <div className="min-w-0 flex-1">
                <p className="text-xs text-muted">{label}</p>
                <p className="text-sm text-heading mt-0.5 break-words">{value || '—'}</p>
            </div>
        </div>
    )
}

interface GeneralFormState {
    name: string
    email: string
    phoneNo: string
    address: string
    currentAcademicYear: string
}

interface SocialFormState {
    facebook: string
    instagram: string
    linkedin: string
    youtube: string
}

const SOCIAL_FIELDS: { key: keyof SocialFormState; label: string; icon: typeof Link2 }[] = [
    { key: 'facebook', label: 'Facebook', icon: Link2 },
    { key: 'instagram', label: 'Instagram', icon: Camera },
    { key: 'linkedin', label: 'LinkedIn', icon: Users },
    { key: 'youtube', label: 'YouTube', icon: Play }
]

export function SchoolConfiguration(): JSX.Element {
    const [school, setSchool] = useState<SchoolOutput | null>(null)
    const [isLoading, setIsLoading] = useState(true)
    const [activeTab, setActiveTab] = useState('general')

    const [isEditingGeneral, setIsEditingGeneral] = useState(false)
    const [generalForm, setGeneralForm] = useState<GeneralFormState>({
        name: '',
        email: '',
        phoneNo: '',
        address: '',
        currentAcademicYear: ''
    })
    const [nameError, setNameError] = useState<string | undefined>()
    const [isSavingGeneral, setIsSavingGeneral] = useState(false)

    const [isEditingSocial, setIsEditingSocial] = useState(false)
    const [socialForm, setSocialForm] = useState<SocialFormState>({
        facebook: '',
        instagram: '',
        linkedin: '',
        youtube: ''
    })
    const [isSavingSocial, setIsSavingSocial] = useState(false)

    const [isUploadingLogo, setIsUploadingLogo] = useState(false)

    const academicYearOptions = getAcademicYears()

    const loadSchool = (): void => {
        window.api.school
            .getCurrent()
            .then((result: SchoolOutput | null) => setSchool(result))
            .catch(() => toast.error('Could not load school details'))
            .finally(() => setIsLoading(false))
    }

    useEffect(() => {
        loadSchool()
    }, [])

    const startEditingGeneral = (): void => {
        if (!school) return
        setGeneralForm({
            name: school.name,
            email: school.email ?? '',
            phoneNo: school.phoneNo ?? '',
            address: school.address ?? '',
            currentAcademicYear: school.currentAcademicYear ?? ''
        })
        setNameError(undefined)
        setIsEditingGeneral(true)
    }

    const handleSaveGeneral = async (): Promise<void> => {
        if (!school) return
        if (!generalForm.name.trim()) {
            setNameError('School name is required')
            return
        }

        setIsSavingGeneral(true)
        try {
            const result = await window.api.school.update(school._id, {
                name: generalForm.name.trim(),
                email: generalForm.email.trim() || null,
                phoneNo: generalForm.phoneNo.trim() || null,
                address: generalForm.address.trim() || null,
                currentAcademicYear: generalForm.currentAcademicYear || null
            })
            if (!result.ok) {
                toast.error(result.message ?? 'Could not update school')
                return
            }
            toast.success('School details updated')
            setIsEditingGeneral(false)
            loadSchool()
        } catch {
            toast.error('Something went wrong while saving')
        } finally {
            setIsSavingGeneral(false)
        }
    }

    const handleChangeLogo = async (): Promise<void> => {
        if (!school) return
        const picked = await window.api.dialog.selectFile([
            { name: 'Images', extensions: ['jpg', 'jpeg', 'png', 'webp'] }
        ])
        if (!picked) return

        setIsUploadingLogo(true)
        try {
            const result = await window.api.school.updateLogo(school._id, {
                path: picked.path,
                originalName: picked.name,
                mimeType: 'image/*'
            })
            if (!result.ok) {
                toast.error(result.message ?? 'Could not update logo')
                return
            }
            toast.success('Logo updated')
            loadSchool()
        } catch {
            toast.error('Something went wrong while uploading')
        } finally {
            setIsUploadingLogo(false)
        }
    }

    const startEditingSocial = (): void => {
        if (!school) return
        setSocialForm({
            facebook: (school.socialPlatform?.facebook as string) ?? '',
            instagram: (school.socialPlatform?.instagram as string) ?? '',
            linkedin: (school.socialPlatform?.linkedin as string) ?? '',
            youtube: (school.socialPlatform?.youtube as string) ?? ''
        })
        setIsEditingSocial(true)
    }

    const handleSaveSocial = async (): Promise<void> => {
        if (!school) return

        setIsSavingSocial(true)
        try {
            for (const field of SOCIAL_FIELDS) {
                const value = socialForm[field.key].trim()
                await window.api.school.updateSocialPlatform(school._id, field.key, value || '')
            }
            toast.success('Social platforms updated')
            setIsEditingSocial(false)
            loadSchool()
        } catch {
            toast.error('Something went wrong while saving')
        } finally {
            setIsSavingSocial(false)
        }
    }

    if (isLoading) {
        return <div className="text-sm text-muted py-8 text-center">Loading school details...</div>
    }

    if (!school) {
        return (
            <div className="text-sm text-muted py-8 text-center">
                No school found. Register a school to get started.
            </div>
        )
    }


    // console.log("school log", school.logo)

    function getSafeMediaUrl(url?: string): string | undefined {
        if (!url) return undefined;

        // Normalize all backslashes to forward slashes first
        let cleanUrl = url.replace(/\\/g, '/');

        // 1. Convert raw Windows disk paths (e.g., C:/Users/...) to 3-slash media URLs
        if (/^[a-zA-Z]:\//.test(cleanUrl)) {
            return `media:///${cleanUrl}`;
        }

        // 2. Fix broken 2-slash media URLs (e.g., media://C:/...) by adding the 3rd slash
        if (/^media:\/\/[a-zA-Z]:\//i.test(cleanUrl)) {
            return cleanUrl.replace(/^media:\/\//i, 'media:///');
        }

        // 3. Convert old file:// URLs
        if (cleanUrl.startsWith('file://')) {
            const rawPath = cleanUrl.replace(/^file:\/\/\/?/i, '');
            return `media:///${decodeURIComponent(rawPath)}`;
        }

        return cleanUrl;
    }

    return (
        <div className="w-full max-w-full mx-auto flex flex-col gap-6">

            {/* --- PAGE HEADING --- */}
            <div className="flex items-center gap-3 border-b border-border pb-4 shrink-0 mt-2">
                <div className="w-10 h-10 rounded-lg flex items-center justify-center text-primary">
                    <Settings size={20} strokeWidth={2.5} />
                </div>
                <div className="flex flex-col">
                    <h1 className="text-xl !font-bold text-heading">School Configuration</h1>
                    <p className="text-xs text-muted !font-medium mt-0.5">
                        Manage general settings, academic terms, admission books, and bill books.
                    </p>
                </div>
            </div>

            <Tabs tabs={TABS} activeTab={activeTab} onChange={setActiveTab} />

            {activeTab === 'general' && (
                <div className="grid grid-cols-1 md:grid-cols-[220px_1fr] gap-6">
                    <Card>
                        <CardContent className="flex flex-col items-center gap-3 py-6">
                            <div className="w-32 h-32 rounded-xl border border-border bg-surface-hover flex items-center justify-center overflow-hidden shrink-0">
                                {school.logo?.url ? (
                                    //   <img src={school.logo.url} alt={`${school.name} logo`} className="w-full h-full object-cover" />
                                    // wherever you render the logo image:
                                    <img
                                        // src={school.logo?.url ? `${school.logo.url}?t=${school.updatedAt}` : undefined}
                                        src={school.logo?.url ? `${getSafeMediaUrl(school.logo.url)}?t=${school.updatedAt}` : undefined}
                                        alt={`${school.name} logo`}
                                        className="w-full h-full object-cover"
                                    />
                                ) : (
                                    <Building2 size={36} className="text-subtle" aria-hidden="true" />
                                )}
                            </div>
                            <Badge variant={school.isActive ? 'success' : 'danger'}>
                                {school.isActive ? 'Active' : 'Inactive'}
                            </Badge>
                            <Button
                                size="sm"
                                variant="outline"
                                leftIcon={<ImagePlus size={14} />}
                                onClick={handleChangeLogo}
                                isLoading={isUploadingLogo}
                            >
                                {school.logo ? 'Change logo' : 'Add logo'}
                            </Button>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader
                            title="School details"
                            action={
                                !isEditingGeneral ? (
                                    <Button size="sm" variant="outline" leftIcon={<Pencil size={14} />} onClick={startEditingGeneral}>
                                        Edit
                                    </Button>
                                ) : (
                                    <div className="flex gap-2">
                                        <Button size="sm" variant="ghost" leftIcon={<X size={14} />} onClick={() => setIsEditingGeneral(false)}>
                                            Cancel
                                        </Button>
                                        <Button size="sm" leftIcon={<Save size={14} />} onClick={handleSaveGeneral} isLoading={isSavingGeneral}>
                                            Save
                                        </Button>
                                    </div>
                                )
                            }
                        />
                        <CardContent>
                            {!isEditingGeneral ? (
                                <>
                                    <InfoRow icon={<Building2 size={16} />} label="School name" value={school.name} />
                                    <InfoRow label="School code" value={school.schoolCode} />
                                    <InfoRow icon={<Mail size={16} />} label="Email" value={school.email} />
                                    <InfoRow icon={<Phone size={16} />} label="Phone number" value={school.phoneNo} />
                                    <InfoRow icon={<MapPin size={16} />} label="Address" value={school.address} />
                                    <InfoRow icon={<Calendar size={16} />} label="Academic year" value={school.currentAcademicYear} />
                                </>
                            ) : (
                                <div className="flex flex-col gap-4 py-2">
                                    <Input
                                        label="School name"
                                        required
                                        value={generalForm.name}
                                        onChange={(e) => {
                                            setGeneralForm((prev) => ({ ...prev, name: e.target.value }))
                                            setNameError(undefined)
                                        }}
                                        error={nameError}
                                    />
                                    <Input
                                        label="Email"
                                        type="email"
                                        optional
                                        value={generalForm.email}
                                        onChange={(e) => setGeneralForm((prev) => ({ ...prev, email: e.target.value }))}
                                    />
                                    {/* <Input
                                        label="Phone number"
                                        type="tel"
                                        optional
                                        value={generalForm.phoneNo}
                                        onChange={(e) => setGeneralForm((prev) => ({ ...prev, phoneNo: e.target.value }))}
                                    /> */}

                                    <Input
                                        label="Phone number"
                                        type="tel"
                                        optional
                                        value={generalForm.phoneNo}
                                        onChange={(e) => {
                                            const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 10)
                                            setGeneralForm((prev) => ({ ...prev, phoneNo: digitsOnly }))
                                        }}
                                        maxLength={10}
                                    />
                                    <Input
                                        label="Address"
                                        optional
                                        value={generalForm.address}
                                        onChange={(e) => setGeneralForm((prev) => ({ ...prev, address: e.target.value }))}
                                    />
                                    <SearchSelect
                                        label="Academic year"
                                        options={academicYearOptions}
                                        value={generalForm.currentAcademicYear || null}
                                        onChange={(opt) =>
                                            setGeneralForm((prev) => ({ ...prev, currentAcademicYear: String(opt.value) }))
                                        }
                                        onClear={() => setGeneralForm((prev) => ({ ...prev, currentAcademicYear: '' }))}
                                    />
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>
            )}

            {activeTab === 'social' && (
                <Card>
                    <CardHeader
                        title="Social platforms"
                        action={
                            !isEditingSocial ? (
                                <Button size="sm" variant="outline" leftIcon={<Pencil size={14} />} onClick={startEditingSocial}>
                                    Edit
                                </Button>
                            ) : (
                                <div className="flex gap-2">
                                    <Button size="sm" variant="ghost" leftIcon={<X size={14} />} onClick={() => setIsEditingSocial(false)}>
                                        Cancel
                                    </Button>
                                    <Button size="sm" leftIcon={<Save size={14} />} onClick={handleSaveSocial} isLoading={isSavingSocial}>
                                        Save
                                    </Button>
                                </div>
                            )
                        }
                    />
                    <CardContent>
                        {!isEditingSocial ? (
                            SOCIAL_FIELDS.map(({ key, label, icon: Icon }) => {
                                const value = (school.socialPlatform?.[key] as string) ?? null
                                return (
                                    <div key={key} className="flex items-center gap-3 py-3 border-b border-border-soft last:border-b-0">
                                        <Icon size={16} className="text-subtle shrink-0" aria-hidden="true" />
                                        <div className="min-w-0 flex-1">
                                            <p className="text-xs text-muted">{label}</p>
                                            {value ? (
                                                <a
                                                    href={value}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className="text-sm text-primary hover:underline mt-0.5 block truncate"
                                                >
                                                    {value}
                                                </a>
                                            ) : (
                                                <p className="text-sm text-subtle mt-0.5">Not added</p>
                                            )}
                                        </div>
                                    </div>
                                )
                            })
                        ) : (
                            <div className="flex flex-col gap-4 py-2">
                                {SOCIAL_FIELDS.map(({ key, label }) => (
                                    <Input
                                        key={key}
                                        label={label}
                                        optional
                                        value={socialForm[key]}
                                        onChange={(e) => setSocialForm((prev) => ({ ...prev, [key]: e.target.value }))}
                                        placeholder={`https://${key}.com/...`}
                                    />
                                ))}
                            </div>
                        )}
                    </CardContent>
                </Card>
            )}

            {activeTab === 'academic-term-date' && (
                <AcademicDateTimelineConfig />
            )}


            {activeTab === 'admission' && (
                <AdmissionBookConfiguration />
            )}

            {activeTab === 'billBook' && (
                <BillBookConfig />
            )}

            {activeTab === 'activation' && school && (
                <ActivationKeyConfig schoolId={school._id} />
            )}
        </div>
    )
}