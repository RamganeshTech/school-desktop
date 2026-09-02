import { useState, useEffect } from 'react';
import { Pen, Loader2, Info } from 'lucide-react';
import { Button } from '../../../shared/ui/Button';
import { Input } from '../../../shared/ui/Input';
import { SearchSelect } from '../../../shared/ui/SearchSelect';
import { toast } from '../../../shared/ui/ToastContext';

const INITIAL_STATE = {
    employeeNo: '',
    designation: '',
    department: '',
    employmentType: '',
    dateOfJoining: '',
    nationalId: '',
    pfNumber: '',
    yearsOfExperience: 0,
    previousWorkplace: '',
    aadharNumber: ''
};

interface ProfessionalDetailsTabProps {
    userId: string;
    schoolId: string;
    validProfile: any;
    hasProfile: boolean;
    isLoading: boolean;
    refetch: () => void;
    canEdit?: boolean;
}

export function ProfessionalDetailsTab({
    userId,
    schoolId,
    validProfile,
    hasProfile,
    isLoading,
    refetch,
    canEdit = true
}: ProfessionalDetailsTabProps) {
    const [isEditing, setIsEditing] = useState(false);
    const [formData, setFormData] = useState<any>(INITIAL_STATE);
    const [isUpserting, setIsUpserting] = useState(false);

    useEffect(() => {
        if (hasProfile && validProfile) {
            setFormData({
                employeeNo: validProfile.employeeNo || '',
                designation: validProfile.designation || '',
                department: validProfile.department || '',
                employmentType: validProfile.employmentType || '',
                dateOfJoining: validProfile.dateOfJoining ? new Date(validProfile.dateOfJoining).toISOString().split('T')[0] : '',
                nationalId: validProfile.nationalId || '',
                pfNumber: validProfile.pfNumber || '',
                yearsOfExperience: validProfile.yearsOfExperience || 0,
                previousWorkplace: validProfile.previousWorkplace || '',
                aadharNumber: validProfile.aadharNumber || ''
            });
            setIsEditing(false);
        } else {
            setFormData(INITIAL_STATE);
            setIsEditing(true);
        }
    }, [validProfile, hasProfile]);

    const handleSubmit = async () => {
        setIsUpserting(true);
        try {

            // 1. Ensure schoolId is strictly a string ID
            const resolvedSchoolId = typeof schoolId === 'object' && schoolId !== null
                ? (schoolId as any)._id
                : schoolId;

            const payload = {
                schoolId: resolvedSchoolId,
                employeeNo: formData.employeeNo?.trim() || null,
                designation: formData.designation?.trim() || null,
                department: formData.department?.trim() || null,
                employmentType: formData.employmentType?.trim() || 'full_time',
                dateOfJoining: formData.dateOfJoining ? new Date(formData.dateOfJoining).getTime() : null,
                nationalId: formData.nationalId?.trim() || null,
                pfNumber: formData.pfNumber?.trim() || null,
                yearsOfExperience: formData.yearsOfExperience ? Number(formData.yearsOfExperience) : null,
                previousWorkplace: formData.previousWorkplace?.trim() || null,
                aadharNumber: formData.aadharNumber?.trim() || null
            };

            // 3. Strip any undefined/non-cloneable references
            const cleanPayload = JSON.parse(JSON.stringify(payload));

            const res = await window.api.employeeProfile.upsert(userId, cleanPayload);

            if (res.ok) {
                toast.success("Professional details saved successfully!");
                setIsEditing(false);
                refetch();
            } else {
                throw new Error(res.message);
            }
        } catch (error: any) {
            toast.error(error.message || "Failed to save details");
        } finally {
            setIsUpserting(false);
        }
    };

    const handleCancel = () => {
        if (hasProfile && validProfile) {
            setFormData({
                employeeNo: validProfile.employeeNo || '',
                designation: validProfile.designation || '',
                department: validProfile.department || '',
                employmentType: validProfile.employmentType || '',
                dateOfJoining: validProfile.dateOfJoining ? new Date(validProfile.dateOfJoining).toISOString().split('T')[0] : '',
                nationalId: validProfile.nationalId || '',
                pfNumber: validProfile.pfNumber || '',
                yearsOfExperience: validProfile.yearsOfExperience || 0,
                previousWorkplace: validProfile.previousWorkplace || '',
                aadharNumber: validProfile.aadharNumber || ''
            });
        } else {
            setFormData(INITIAL_STATE);
        }
        setIsEditing(false);
    };

    return (
        <div className="bg-surface border border-border rounded-xl p-6 shadow-sm max-w-full flex flex-col gap-6">

            <div className="flex justify-between items-start pb-4 border-b border-border">
                <h2 className="text-lg !font-bold text-foreground">
                    {hasProfile ? "Professional Details" : "Registration Form"}
                </h2>
                {canEdit && hasProfile && !isEditing && (
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setIsEditing(true)}
                        leftIcon={<Pen size={14} />}
                    >
                        Edit
                    </Button>
                )}
            </div>

            {isLoading ? (
                <div className="py-12 text-center text-muted flex flex-col items-center justify-center gap-2">
                    <Loader2 className="animate-spin text-primary" size={28} />
                    <p className="text-sm !font-semibold">Loading details...</p>
                </div>
            ) : (!hasProfile || isEditing) ? (
                <div className="flex flex-col gap-6">

                    {!hasProfile && (
                        <div className="bg-primary-soft/50 border border-primary/20 p-4 rounded-lg flex items-start gap-3">
                            <Info size={18} className="text-primary shrink-0 !mt-0.5" />
                            <p className="text-sm text-foreground !font-medium">
                                No employment record found. Fill out the form below to register them in the HR system.
                            </p>
                        </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 ">
                        <Input
                            label="Employee Number"
                            value={formData.employeeNo}
                            onChange={(e) => setFormData({ ...formData, employeeNo: e.target.value })}
                        />
                        <Input
                            label="Designation"
                            value={formData.designation}
                            onChange={(e) => setFormData({ ...formData, designation: e.target.value })}
                        />
                        <Input
                            label="Department"
                            value={formData.department}
                            onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                        />
                        <SearchSelect
                            label="Employment Type"
                            options={[
                                { label: "Full Time", value: "full_time" },
                                { label: "Part Time", value: "part_time" },
                                { label: "Contract", value: "contract" },
                                { label: "Temporary", value: "temporary" }
                            ]}
                            value={formData.employmentType}
                            onChange={(opt: any) => setFormData({ ...formData, employmentType: opt?.value || 'full_time' })}
                            isClearable={false}
                        />
                        <Input
                            label="Date of Joining"
                            type="date"
                            value={formData.dateOfJoining}
                            onChange={(e) => setFormData({ ...formData, dateOfJoining: e.target.value })}
                        />
                        <Input
                            label="National ID"
                            value={formData.nationalId}
                            onChange={(e) => setFormData({ ...formData, nationalId: e.target.value })}
                        />
                        <Input
                            label="PF Number"
                            value={formData.pfNumber}
                            onChange={(e) => setFormData({ ...formData, pfNumber: e.target.value })}
                        />
                        <Input
                            label="Years of Experience"
                            type="number"
                            min="0"
                            step="0.5"
                            value={formData.yearsOfExperience || ""}
                            onChange={(e) => setFormData({ ...formData, yearsOfExperience: Math.max(0, Number(e.target.value)) })}
                        />
                        <Input
                            label="Previous Workplace"
                            value={formData.previousWorkplace}
                            onChange={(e) => setFormData({ ...formData, previousWorkplace: e.target.value })}
                        />
                        <Input
                            label="Aadhaar Number"
                            value={formData.aadharNumber}
                            onChange={(e) => setFormData({ ...formData, aadharNumber: e.target.value })}
                        />
                    </div>

                    <div className="pt-4 border-t border-border flex justify-end gap-3">
                        {hasProfile && (
                            <Button variant="outline" onClick={handleCancel}>
                                Cancel
                            </Button>
                        )}
                        <Button
                            variant="primary"
                            isLoading={isUpserting}
                            onClick={handleSubmit}
                        >
                            {hasProfile ? "Update Details" : "Save Details"}
                        </Button>
                    </div>
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 animate-in fade-in duration-200">
                    <div className="bg-surface-raised p-3.5 rounded-xl border border-border flex flex-col gap-1">
                        <p className="text-[10px] !font-bold text-muted uppercase tracking-wider">Employee No</p>
                        <p className="!font-semibold text-foreground text-sm">{validProfile?.employeeNo || '-'}</p>
                    </div>
                    <div className="bg-surface-raised p-3.5 rounded-xl border border-border flex flex-col gap-1">
                        <p className="text-[10px] !font-bold text-muted uppercase tracking-wider">Designation</p>
                        <p className="!font-semibold text-foreground text-sm">{validProfile?.designation || '-'}</p>
                    </div>
                    <div className="bg-surface-raised p-3.5 rounded-xl border border-border flex flex-col gap-1">
                        <p className="text-[10px] !font-bold text-muted uppercase tracking-wider">Department</p>
                        <p className="!font-semibold text-foreground text-sm">{validProfile?.department || '-'}</p>
                    </div>
                    <div className="bg-surface-raised p-3.5 rounded-xl border border-border flex flex-col gap-1">
                        <p className="text-[10px] !font-bold text-muted uppercase tracking-wider">Employment Type</p>
                        <p className="!font-semibold text-foreground text-sm capitalize">{validProfile?.employmentType?.replace('_', ' ') || '-'}</p>
                    </div>
                    <div className="bg-surface-raised p-3.5 rounded-xl border border-border flex flex-col gap-1">
                        <p className="text-[10px] !font-bold text-muted uppercase tracking-wider">Date of Joining</p>
                        <p className="!font-semibold text-foreground text-sm">{validProfile?.dateOfJoining ? new Date(validProfile.dateOfJoining).toLocaleDateString() : '-'}</p>
                    </div>
                    <div className="bg-surface-raised p-3.5 rounded-xl border border-border flex flex-col gap-1">
                        <p className="text-[10px] !font-bold text-muted uppercase tracking-wider">National ID</p>
                        <p className="!font-semibold text-foreground text-sm">{validProfile?.nationalId || '-'}</p>
                    </div>
                    <div className="bg-surface-raised p-3.5 rounded-xl border border-border flex flex-col gap-1">
                        <p className="text-[10px] !font-bold text-muted uppercase tracking-wider">PF Number</p>
                        <p className="!font-semibold text-foreground text-sm">{validProfile?.pfNumber || '-'}</p>
                    </div>
                    <div className="bg-surface-raised p-3.5 rounded-xl border border-border flex flex-col gap-1">
                        <p className="text-[10px] !font-bold text-muted uppercase tracking-wider">Experience</p>
                        <p className="!font-semibold text-foreground text-sm">{validProfile?.yearsOfExperience ? `${validProfile?.yearsOfExperience} years` : "-"}</p>
                    </div>
                    <div className="bg-surface-raised p-3.5 rounded-xl border border-border flex flex-col gap-1">
                        <p className="text-[10px] !font-bold text-muted uppercase tracking-wider">Previous Workplace</p>
                        <p className="!font-semibold text-foreground text-sm">{validProfile?.previousWorkplace || "-"}</p>
                    </div>
                    <div className="bg-surface-raised p-3.5 rounded-xl border border-border flex flex-col gap-1">
                        <p className="text-[10px] !font-bold text-muted uppercase tracking-wider">Aadhaar Number</p>
                        <p className="!font-semibold text-foreground text-sm">{validProfile?.aadharNumber || "-"}</p>
                    </div>
                </div>
            )}
        </div>
    );
}