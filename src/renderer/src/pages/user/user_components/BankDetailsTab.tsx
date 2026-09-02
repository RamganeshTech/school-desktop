import  { useState, useEffect } from 'react';
import { Pen, Info } from 'lucide-react';
import { Button } from '../../../shared/ui/Button';
import { Input } from '../../../shared/ui/Input';
import { toast } from '../../../shared/ui/ToastContext';

const INITIAL_STATE = { 
    accountName: '', 
    accountNumber: '', 
    bankName: '', 
    ifscCode: '' 
};

interface BankDetailsTabProps {
    userId: string;
    schoolId: string | any; // Accept string or populated object
    validProfile: any;
    hasProfile: boolean;
    canEdit?: boolean;
    refetch: () => void;
}

export function BankDetailsTab({ 
    userId, 
    schoolId, 
    validProfile, 
    hasProfile, 
    canEdit = true, 
    refetch 
}: BankDetailsTabProps) {

    const [isEditing, setIsEditing] = useState(false);
    const [bankDetails, setBankDetails] = useState<any>(INITIAL_STATE);
    const [isUpserting, setIsUpserting] = useState(false);

    useEffect(() => {
        if (hasProfile && validProfile) {
            setBankDetails(
                validProfile.bankDetails && Object.keys(validProfile.bankDetails).length > 0 
                    ? validProfile.bankDetails 
                    : INITIAL_STATE
            );
            setIsEditing(false);
        } else {
            setBankDetails(INITIAL_STATE);
            setIsEditing(true);
        }
    }, [validProfile, hasProfile]);

    const handleSubmit = async () => {
        setIsUpserting(true);
        try {
            // Ensure schoolId is explicitly a string to prevent IPC clone errors
            const resolvedSchoolId = typeof schoolId === 'object' && schoolId !== null 
                ? schoolId._id 
                : schoolId;

            const payload = {
                schoolId: resolvedSchoolId,
                bankDetails
            };

            // Strip any non-serializable objects before hitting IPC
            const cleanPayload = JSON.parse(JSON.stringify(payload));

            // 🌟 Electron IPC Call
            const res = await window.api.employeeProfile.upsert(userId, cleanPayload);

            if (res.ok) {
                toast.success("Bank details saved!");
                setIsEditing(false);
                refetch();
            } else {
                throw new Error(res.message);
            }
        } catch (error: any) {
            toast.error(error.message || "Failed to save bank details");
        } finally {
            setIsUpserting(false);
        }
    };

    const handleCancel = () => {
        if (hasProfile && validProfile) {
            setBankDetails(validProfile.bankDetails || INITIAL_STATE);
        } else {
            setBankDetails(INITIAL_STATE);
        }
        setIsEditing(false);
    };

    return (
        <div className="bg-surface border border-border rounded-xl p-6 shadow-sm max-w-full  flex flex-col gap-6">
            <div className="flex justify-between items-start pb-4 border-b border-border">
                <h2 className="text-lg !font-bold text-foreground">Bank Details</h2>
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
                            <p className="text-sm text-foreground !font-medium">Please provide the bank details for salary processing.</p>
                        </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                        <Input 
                            label="Account Holder Name" 
                            value={bankDetails.accountName || ''} 
                            onChange={(e) => setBankDetails({ ...bankDetails, accountName: e.target.value })} 
                            placeholder="As per bank records"
                        />
                        <Input 
                            label="Account Number" 
                            value={bankDetails.accountNumber || ''} 
                            onChange={(e) => setBankDetails({ ...bankDetails, accountNumber: e.target.value.replace(/\D/g, '') })} 
                            placeholder="Bank account number"
                        />
                        <Input 
                            label="Bank Name" 
                            value={bankDetails.bankName || ''} 
                            onChange={(e) => setBankDetails({ ...bankDetails, bankName: e.target.value })} 
                            placeholder="e.g. State Bank of India"
                        />
                        <Input 
                            label="IFSC Code" 
                            value={bankDetails.ifscCode || ''} 
                            onChange={(e) => setBankDetails({ ...bankDetails, ifscCode: e.target.value.toUpperCase() })} 
                            placeholder="e.g. SBIN0001234"
                        />
                    </div>
                    
                    <div className="pt-4 border-t border-border flex justify-end gap-3">
                        {hasProfile && <Button variant="outline" onClick={handleCancel}>Cancel</Button>}
                        <Button variant="primary" isLoading={isUpserting} onClick={handleSubmit}>
                            {hasProfile ? "Update Details" : "Save Details"}
                        </Button>
                    </div>
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6 ">
                    <div className="bg-surface-raised p-3.5 rounded-xl border border-border flex flex-col gap-1">
                        <p className="text-[10px] !font-bold text-muted uppercase tracking-wider">Account Holder Name</p>
                        <p className="!font-semibold text-foreground text-sm">{validProfile?.bankDetails?.accountName || '-'}</p>
                    </div>
                    <div className="bg-surface-raised p-3.5 rounded-xl border border-border flex flex-col gap-1">
                        <p className="text-[10px] !font-bold text-muted uppercase tracking-wider">Account Number</p>
                        <p className="!font-semibold text-foreground text-sm">{validProfile?.bankDetails?.accountNumber || '-'}</p>
                    </div>
                    <div className="bg-surface-raised p-3.5 rounded-xl border border-border flex flex-col gap-1">
                        <p className="text-[10px] !font-bold text-muted uppercase tracking-wider">Bank Name</p>
                        <p className="!font-semibold text-foreground text-sm">{validProfile?.bankDetails?.bankName || '-'}</p>
                    </div>
                    <div className="bg-surface-raised p-3.5 rounded-xl border border-border flex flex-col gap-1">
                        <p className="text-[10px] !font-bold text-muted uppercase tracking-wider">IFSC Code</p>
                        <p className="!font-semibold text-foreground text-sm">{validProfile?.bankDetails?.ifscCode || '-'}</p>
                    </div>
                </div>
            )}
        </div>
    );
}