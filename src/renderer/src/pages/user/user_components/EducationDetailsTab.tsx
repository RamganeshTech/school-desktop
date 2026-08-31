import  { useState, useEffect } from 'react';
import { Button } from '../../../shared/ui/Button';
import { Input } from '../../../shared/ui/Input';
import { toast } from '../../../shared/ui/ToastContext';

interface EducationDetailsTabProps {
    userId: string;
    schoolId: string; // 🌟 Added schoolId for upsert payload
    validProfile: any;
    hasProfile: boolean;
    canEdit?: boolean;
    refetch: () => void;
}

export function EducationDetailsTab({ 
    userId, 
    schoolId, 
    validProfile, 
    hasProfile, 
    canEdit = true, 
    refetch 
}: EducationDetailsTabProps) {
    
    const [isEditing, setIsEditing] = useState(false);
    const [educationDetails, setEducationDetails] = useState<any[]>([]);
    const [isUpserting, setIsUpserting] = useState(false);

    useEffect(() => {
        if (hasProfile && validProfile?.educationDetails?.length) {
            setEducationDetails(validProfile.educationDetails);
            setIsEditing(false);
        } else {
            setEducationDetails([]);
            setIsEditing(!hasProfile); // Auto-open edit mode if no profile exists
        }
    }, [validProfile, hasProfile]);

    const handleAddRow = () => {
        setEducationDetails([...educationDetails, { degree: '', institution: '', yearOfPassing: '', grade: '' }]);
    };

    const handleRemoveRow = (index: number) => {
        setEducationDetails(educationDetails.filter((_, i) => i !== index));
    };

    const handleFieldChange = (index: number, field: string, value: string) => {
        const updated = [...educationDetails];
        updated[index] = { ...updated[index], [field]: value };
        setEducationDetails(updated);
    };

    const handleSubmit = async () => {
        setIsUpserting(true);
        try {
            const payload = {
                schoolId,
                educationDetails
            };

            // 🌟 Electron IPC Call
            const res = await window.api.employeeProfile.upsert(userId, payload);

            if (res.ok) {
                toast.success("Education details saved successfully!");
                setIsEditing(false);
                refetch();
            } else {
                throw new Error(res.message);
            }
        } catch (error: any) {
            toast.error(error.message || "Failed to update education details");
        } finally {
            setIsUpserting(false);
        }
    };

    const handleCancel = () => {
        if (hasProfile && validProfile?.educationDetails?.length) {
            setEducationDetails(validProfile.educationDetails);
        } else {
            setEducationDetails([]);
        }
        setIsEditing(false);
    };

    return (
        <div className="bg-surface border border-border rounded-xl p-6 shadow-sm max-w-7xl animate-in fade-in duration-200">
            <div className="flex justify-between items-start mb-6">
                <h2 className="text-lg font-bold text-foreground">Educational Qualifications</h2>
                {canEdit && hasProfile && !isEditing && (
                    <Button variant="outline" size="sm" onClick={() => setIsEditing(true)} leftIcon={<i className="fas fa-pen text-xs" />}>
                        Edit
                    </Button>
                )}
            </div>

            {isEditing ? (
                <div className="space-y-4 animate-in fade-in duration-200">
                    {!hasProfile && (
                        <div className="bg-primary-soft/50 border border-primary/20 p-4 rounded-lg flex items-start gap-3 mb-2">
                            <i className="fas fa-info-circle text-primary mt-0.5"></i>
                            <p className="text-sm text-foreground font-medium">Add educational background. You can add multiple qualifications.</p>
                        </div>
                    )}

                    <div className="flex justify-end">
                        <Button variant="outline" size="sm" onClick={handleAddRow} leftIcon={<i className="fas fa-plus text-xs" />}>
                            Add Qualification
                        </Button>
                    </div>

                    {educationDetails.length === 0 ? (
                        <p className="text-sm text-muted text-center py-4 border border-dashed border-border rounded-lg">
                            No qualifications added yet. Click <strong>Add Qualification</strong> to start.
                        </p>
                    ) : (
                        <div className="space-y-3">
                            {educationDetails.map((edu, index) => (
                                <div key={index} className="flex flex-col sm:flex-row items-start sm:items-end gap-3 p-3 border border-border rounded-lg bg-surface-raised">
                                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 flex-1 w-full">
                                        <Input 
                                            label="Degree / Course" 
                                            value={edu.degree || ''} 
                                            onChange={(e) => handleFieldChange(index, 'degree', e.target.value)} 
                                            placeholder="e.g. B.Sc, M.A."
                                        />
                                        <Input 
                                            label="Institution" 
                                            value={edu.institution || ''} 
                                            onChange={(e) => handleFieldChange(index, 'institution', e.target.value)} 
                                            placeholder="University/College name"
                                        />
                                        <Input 
                                            label="Year of Passing" 
                                            value={edu.yearOfPassing || ''} 
                                            onChange={(e) => handleFieldChange(index, 'yearOfPassing', e.target.value.replace(/\D/g, ''))} 
                                            maxLength={4} 
                                            placeholder="e.g. 2020"
                                        />
                                        <Input 
                                            label="Grade / CGPA" 
                                            value={edu.grade || ''} 
                                            onChange={(e) => handleFieldChange(index, 'grade', e.target.value)} 
                                            placeholder="e.g. 8.5, 85%"
                                        />
                                    </div>
                                    <button 
                                        onClick={() => handleRemoveRow(index)} 
                                        className="shrink-0 w-9 h-9 flex items-center justify-center rounded-lg border border-border bg-surface text-muted hover:text-danger hover:border-danger/30 transition-colors mt-1 sm:mt-0"
                                        title="Remove"
                                    >
                                        <i className="fas fa-trash text-sm"></i>
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}

                    <div className="pt-4 border-t border-border flex justify-end gap-3">
                        {hasProfile && <Button variant="outline" onClick={handleCancel}>Cancel</Button>}
                        <Button variant="primary" isLoading={isUpserting} onClick={handleSubmit}>
                            {hasProfile ? "Update Education" : "Save Education"}
                        </Button>
                    </div>
                </div>
            ) : (
                <div className="animate-in fade-in duration-200">
                    {(!validProfile?.educationDetails || validProfile.educationDetails.length === 0) ? (
                        <p className="text-sm text-muted">No qualifications on record.</p>
                    ) : (
                        <div className="space-y-3">
                            {validProfile.educationDetails.map((edu: any, index: number) => (
                                <div key={edu._id || index} className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 p-4 border border-border bg-surface-raised rounded-lg">
                                    <div>
                                        <p className="text-xs font-bold text-muted uppercase tracking-wider mb-1">Degree</p>
                                        <p className="font-medium text-foreground">{edu.degree || '-'}</p>
                                    </div>
                                    <div>
                                        <p className="text-xs font-bold text-muted uppercase tracking-wider mb-1">Institution</p>
                                        <p className="font-medium text-foreground">{edu.institution || '-'}</p>
                                    </div>
                                    <div>
                                        <p className="text-xs font-bold text-muted uppercase tracking-wider mb-1">Year of Passing</p>
                                        <p className="font-medium text-foreground">{edu.yearOfPassing || '-'}</p>
                                    </div>
                                    <div>
                                        <p className="text-xs font-bold text-muted uppercase tracking-wider mb-1">Grade</p>
                                        <p className="font-medium text-foreground">{edu.grade || '-'}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}