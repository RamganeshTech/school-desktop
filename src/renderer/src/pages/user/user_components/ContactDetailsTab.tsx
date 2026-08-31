import  { useState, useEffect } from 'react';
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
    schoolId: string; // 🌟 Passed via props instead of useAuthData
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
        // Phone validation
        if (formData.emergencyContact.phone && !/^\d{10}$/.test(formData.emergencyContact.phone)) {
            toast.error("Emergency contact phone must be exactly 10 digits.");
            return;
        }

        setIsUpserting(true);
        try {
            const payload = {
                schoolId,
                currentAddress: formData.currentAddress || null,
                permanentAddress: formData.permanentAddress || null,
                emergencyContact: formData.emergencyContact
            };

            // 🌟 Electron IPC Call
            const res = await window.api.employeeProfile.upsert(userId, payload);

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
        <div className="bg-surface border border-border rounded-xl p-6 shadow-sm max-w-7xl animate-in fade-in duration-200">
            <div className="flex justify-between items-start mb-6">
                <h2 className="text-lg font-bold text-foreground">Contact Information</h2>
                {canEdit && hasProfile && !isEditing && (
                    <Button variant="outline" size="sm" onClick={() => setIsEditing(true)} leftIcon={<i className="fas fa-pen text-xs" />}>
                        Edit
                    </Button>
                )}
            </div>

            {isEditing ? (
                <div className="space-y-6">
                    {!hasProfile && (
                        <div className="bg-primary-soft/50 border border-primary/20 p-4 rounded-lg flex items-start gap-3 mb-2">
                            <i className="fas fa-info-circle text-primary mt-0.5"></i>
                            <p className="text-sm text-foreground font-medium">Please fill in the contact details for this employee.</p>
                        </div>
                    )}

                    <div>
                        <h3 className="text-sm font-bold text-primary mb-4 pb-2 border-b border-border">Address</h3>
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

                    <div>
                        <h3 className="text-sm font-bold text-primary mb-4 pb-2 border-b border-border">Emergency Contact</h3>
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
                                value={formData.emergencyContact.phone} 
                                onChange={(e) => setFormData({ ...formData, emergencyContact: { ...formData.emergencyContact, phone: e.target.value.replace(/\D/g, '') } })} 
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
                <div className="space-y-8 animate-in fade-in duration-200">
                    <div>
                        <h3 className="text-sm font-bold text-primary mb-4 pb-2 border-b border-border">Address</h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                            <div>
                                <p className="text-xs font-bold text-muted uppercase tracking-wider mb-1">Current Address</p>
                                <p className="font-medium text-foreground">{validProfile?.currentAddress || '-'}</p>
                            </div>
                            <div>
                                <p className="text-xs font-bold text-muted uppercase tracking-wider mb-1">Permanent Address</p>
                                <p className="font-medium text-foreground">{validProfile?.permanentAddress || '-'}</p>
                            </div>
                        </div>
                    </div>
                    
                    <div>
                        <h3 className="text-sm font-bold text-primary mb-4 pb-2 border-b border-border">Emergency Contact</h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
                            <div>
                                <p className="text-xs font-bold text-muted uppercase tracking-wider mb-1">Contact Name</p>
                                <p className="font-medium text-foreground">{validProfile?.emergencyContact?.name || '-'}</p>
                            </div>
                            <div>
                                <p className="text-xs font-bold text-muted uppercase tracking-wider mb-1">Relation</p>
                                <p className="font-medium text-foreground">{validProfile?.emergencyContact?.relation || '-'}</p>
                            </div>
                            <div>
                                <p className="text-xs font-bold text-muted uppercase tracking-wider mb-1">Phone Number</p>
                                <p className="font-medium text-foreground">{validProfile?.emergencyContact?.phone || '-'}</p>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}