// src/renderer/src/components/school/SchoolConfiguration.tsx
import { JSX, useEffect, useState, type ReactNode } from 'react'
import { Building2, Mail, Phone, MapPin, Calendar, Link2, Camera, Users, Play } from 'lucide-react'

import { toast } from '../../shared/ui/ToastContext'
import { TabItem, Tabs } from '@renderer/shared/ui/Tabs'
import { Card, CardContent, CardHeader } from '@renderer/shared/ui/Card'
import { Badge } from '@renderer/shared/ui/Badge'
import { SchoolOutput } from '@renderer/types/school.types'

const TABS: TabItem[] = [
    { id: 'general', label: 'General' },
    { id: 'social', label: 'Social' }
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

function SocialRow({ icon, label, value }: { icon: ReactNode; label: string; value: string | null }): JSX.Element {
    return (
        <div className="flex items-center gap-3 py-3 border-b border-border-soft last:border-b-0">
            <span className="text-subtle shrink-0">{icon}</span>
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
}

export function SchoolConfiguration(): JSX.Element {
    const [school, setSchool] = useState<SchoolOutput | null>(null)
    const [isLoading, setIsLoading] = useState(true)
    const [activeTab, setActiveTab] = useState('general')

    useEffect(() => {
        let cancelled = false

        window.api.school
            .getCurrent()
            .then((result: SchoolOutput | null) => {
                if (!cancelled) setSchool(result)
            })
            .catch(() => {
                if (!cancelled) toast.error('Could not load school details')
            })
            .finally(() => {
                if (!cancelled) setIsLoading(false)
            })

        return () => {
            cancelled = true
        }
    }, [])

    if (isLoading) {
        return <div className="text-sm text-muted py-8 text-center">Loading school details...</div>
    }

    if (!school) {
        return <div className="text-sm text-muted py-8 text-center">No school found. Register a school to get started.</div>
    }

    return (
        <div className="w-full max-w-4xl mx-auto flex flex-col gap-6">
            <Tabs tabs={TABS} activeTab={activeTab} onChange={setActiveTab} />

            {activeTab === 'general' && (
                <div className="grid grid-cols-1 md:grid-cols-[220px_1fr] gap-6">
                    <Card>
                        <CardContent className="flex flex-col items-center gap-3 py-6">
                            <div className="w-32 h-32 rounded-xl border border-border bg-surface-hover flex items-center justify-center overflow-hidden shrink-0">
                                {school.logo?.url ? (
                                    <img src={school.logo.url} alt={`${school.name} logo`} className="w-full h-full object-cover" />
                                ) : (
                                    <Building2 size={36} className="text-subtle" aria-hidden="true" />
                                )}
                            </div>
                            <Badge variant={school.isActive ? 'success' : 'danger'}>
                                {school.isActive ? 'Active' : 'Inactive'}
                            </Badge>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader title="School details" />
                        <CardContent>
                            <InfoRow icon={<Building2 size={16} />} label="School name" value={school.name} />
                            <InfoRow label="School code" value={school.schoolCode} />
                            <InfoRow icon={<Mail size={16} />} label="Email" value={school.email} />
                            <InfoRow icon={<Phone size={16} />} label="Phone number" value={school.phoneNo} />
                            <InfoRow icon={<MapPin size={16} />} label="Address" value={school.address} />
                            <InfoRow
                                icon={<Calendar size={16} />}
                                label="Academic year"
                                value={school.currentAcademicYear}
                            />
                        </CardContent>
                    </Card>
                </div>
            )}

            {activeTab === 'social' && (
                <Card>
                    <CardHeader title="Social platforms" />
                    <CardContent>
                        <SocialRow
                            icon={<Link2 size={16} />}
                            label="Facebook"
                            value={(school.socialPlatform?.facebook as string) ?? null}
                        />
                        <SocialRow
                            icon={<Camera size={16} />}
                            label="Instagram"
                            value={(school.socialPlatform?.instagram as string) ?? null}
                        />
                        <SocialRow
                            icon={<Users size={16} />}
                            label="LinkedIn"
                            value={(school.socialPlatform?.linkedin as string) ?? null}
                        />
                        <SocialRow
                            icon={<Play size={16} />}
                            label="YouTube"
                            value={(school.socialPlatform?.youtube as string) ?? null}
                        />
                    </CardContent>
                </Card>
            )}
        </div>
    )
}