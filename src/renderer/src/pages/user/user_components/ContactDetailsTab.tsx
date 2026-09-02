
import  { useState, useEffect } from 'react';
import { Pen, Info } from 'lucide-react';
import { Button } from '../../../shared/ui/Button';
import { Input } from '../../../shared/ui/Input';
import { toast } from '../../../shared/ui/ToastContext';

const INITIAL_STATE = {
    currentAddress: '', 
    permanentAddress: '',
    emergencyContact: { name: '', relation: '', phone: '' }
};

interface ContactDetailsTabProps {
    userId: string;
    schoolId: string; 
    validProfile: any;
    hasProfile: boolean;
    canEdit?: boolean;
    refetch: () => void;
}

export function ContactDetailsTab({ 
    userId, 
    schoolId, 
    validProfile, 
    hasProfile, 
    canEdit = true, 
    refetch 
}: ContactDetailsTabProps) {

    const [isEditing, setIsEditing] = useState(false);
    const [formData, setFormData] = useState<any>(INITIAL_STATE);
    const [isUpserting, setIsUpserting] = useState(false);

    useEffect(() => {
        if (hasProfile && validProfile) {
            setFormData({
                currentAddress: validProfile.currentAddress || '',
                permanentAddress: validProfile.permanentAddress || '',
                emergencyContact: validProfile.emergencyContact && Object.keys(validProfile.emergencyContact).length > 0 
                    ? validProfile.emergencyContact 
                    : INITIAL_STATE.emergencyContact
            });
            setIsEditing(false);
        } else {
            setFormData(INITIAL_STATE);
            setIsEditing(true);
        }
    }, [validProfile, hasProfile]);

    const handleSubmit = async () => {
        // Strict 10-digit validation
        if (formData.emergencyContact.phone && !/^\d{10}$/.test(formData.emergencyContact.phone)) {
            toast.error("Emergency contact phone must be exactly 10 digits.");
            return;
        }

        setIsUpserting(true);
        try {
            // Ensure schoolId is explicitly a string to prevent IPC clone errors
            const resolvedSchoolId = typeof schoolId === 'object' && schoolId !== null 
                ? (schoolId as any)._id 
                : schoolId;

            const payload = {
                schoolId: resolvedSchoolId,
                currentAddress: formData.currentAddress || null,
                permanentAddress: formData.permanentAddress || null,
                emergencyContact: formData.emergencyContact
            };

            // Strip any non-serializable objects before hitting IPC
            const cleanPayload = JSON.parse(JSON.stringify(payload));

            const res = await window.api.employeeProfile.upsert(userId, cleanPayload);

            if (res.ok) {
                toast.success("Contact information saved!");
                setIsEditing(false);
                refetch();
            } else {
                throw new Error(res.message);
            }
        } catch (error: any) {
            toast.error(error.message || "Failed to update contact information");
        } finally {
            setIsUpserting(false);
        }
    };

    const handleCancel = () => {
        if (hasProfile && validProfile) {
            setFormData({
                currentAddress: validProfile.currentAddress || '',
                permanentAddress: validProfile.permanentAddress || '',
                emergencyContact: validProfile.emergencyContact || INITIAL_STATE.emergencyContact
            });
        } else {
            setFormData(INITIAL_STATE);
        }
        setIsEditing(false);
    };

    return (
        <div className="bg-surface border border-border rounded-xl p-6 shadow-sm max-w-full flex flex-col gap-6">
            <div className="flex justify-between items-start pb-4 border-b border-border">
                <h2 className="text-lg !font-bold text-foreground">Contact Information</h2>
                {canEdit && hasProfile && !isEditing && (
                    <Button variant="outline" size="sm" onClick={() => setIsEditing(true)} leftIcon={<Pen size={14} />}>
                        Edit
                    </Button>
                )}
            </div>

            {isEditing ? (
                <div className="flex flex-col gap-6">
                    {!hasProfile && (
                        <div className="bg-primary-soft/50 border border-primary/20 p-4 rounded-lg flex items-start gap-3">
                            <Info size={18} className="text-primary shrink-0 !mt-0.5" />
                            <p className="text-sm text-foreground !font-medium">Please fill in the contact details for this employee.</p>
                        </div>
                    )}

                    <div className="flex flex-col gap-4">
                        <h3 className="text-sm !font-bold text-primary pb-2 border-b border-border">Address</h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <Input 
                                label="Current Address" 
                                value={formData.currentAddress} 
                                onChange={(e) => setFormData({ ...formData, currentAddress: e.target.value })} 
                                placeholder="Enter current residential address"
                            />
                            <Input 
                                label="Permanent Address" 
                                value={formData.permanentAddress} 
                                onChange={(e) => setFormData({ ...formData, permanentAddress: e.target.value })} 
                                placeholder="Enter permanent address"
                            />
                        </div>
                    </div>

                    <div className="flex flex-col gap-4">
                        <h3 className="text-sm !font-bold text-primary pb-2 border-b border-border">Emergency Contact</h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                            <Input 
                                label="Contact Name" 
                                value={formData.emergencyContact.name} 
                                onChange={(e) => setFormData({ ...formData, emergencyContact: { ...formData.emergencyContact, name: e.target.value } })} 
                                placeholder="Name of contact person"
                            />
                            <Input 
                                label="Relation" 
                                value={formData.emergencyContact.relation} 
                                onChange={(e) => setFormData({ ...formData, emergencyContact: { ...formData.emergencyContact, relation: e.target.value } })} 
                                placeholder="e.g. Father, Spouse"
                            />
                            <Input 
                                label="Phone Number" 
                                maxLength={10} 
                                inputMode="numeric"
                                value={formData.emergencyContact.phone} 
                                onChange={(e) => setFormData({ 
                                    ...formData, 
                                    emergencyContact: { 
                                        ...formData.emergencyContact, 
                                        // Force digits only and cap at 10
                                        phone: e.target.value.replace(/\D/g, '').slice(0, 10) 
                                    } 
                                })} 
                                placeholder="10-digit mobile number"
                            />
                        </div>
                    </div>

                    <div className="pt-4 border-t border-border flex justify-end gap-3">
                        {hasProfile && <Button variant="outline" onClick={handleCancel}>Cancel</Button>}
                        <Button variant="primary" isLoading={isUpserting} onClick={handleSubmit}>
                            {hasProfile ? "Update Contact Info" : "Save Contact Info"}
                        </Button>
                    </div>
                </div>
            ) : (
                <div className="flex flex-col gap-6">
                    <div className="flex flex-col gap-4">
                        <h3 className="text-sm !font-bold text-primary pb-2 border-b border-border">Address</h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                            <div className="bg-surface-raised p-3.5 rounded-xl border border-border flex flex-col gap-1">
                                <p className="text-[10px] !font-bold text-muted uppercase tracking-wider">Current Address</p>
                                <p className="!font-semibold text-foreground text-sm">{validProfile?.currentAddress || '-'}</p>
                            </div>
                            <div className="bg-surface-raised p-3.5 rounded-xl border border-border flex flex-col gap-1">
                                <p className="text-[10px] !font-bold text-muted uppercase tracking-wider">Permanent Address</p>
                                <p className="!font-semibold text-foreground text-sm">{validProfile?.permanentAddress || '-'}</p>
                            </div>
                        </div>
                    </div>
                    
                    <div className="flex flex-col gap-4">
                        <h3 className="text-sm !font-bold text-primary pb-2 border-b border-border">Emergency Contact</h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
                            <div className="bg-surface-raised p-3.5 rounded-xl border border-border flex flex-col gap-1">
                                <p className="text-[10px] !font-bold text-muted uppercase tracking-wider">Contact Name</p>
                                <p className="!font-semibold text-foreground text-sm">{validProfile?.emergencyContact?.name || '-'}</p>
                            </div>
                            <div className="bg-surface-raised p-3.5 rounded-xl border border-border flex flex-col gap-1">
                                <p className="text-[10px] !font-bold text-muted uppercase tracking-wider">Relation</p>
                                <p className="!font-semibold text-foreground text-sm">{validProfile?.emergencyContact?.relation || '-'}</p>
                            </div>
                            <div className="bg-surface-raised p-3.5 rounded-xl border border-border flex flex-col gap-1">
                                <p className="text-[10px] !font-bold text-muted uppercase tracking-wider">Phone Number</p>
                                <p className="!font-semibold text-foreground text-sm">{validProfile?.emergencyContact?.phone || '-'}</p>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}