import { ProfessionalDetailsTab } from './ProfessionalDetailsTab';
import { ContactDetailsTab } from './ContactDetailsTab';
import { BankDetailsTab } from './BankDetailsTab';
import { EducationDetailsTab } from './EducationDetailsTab';
import { SalarySlipsTab } from './SalarySlipsTab';
import { DocumentsTab } from './DocumentsTab';
import { UserIdTab } from './UserIdTab';

export type EmployeeProfileTabType = 'profile' | 'professional' | 'contact' | 'bank' | 'education' | 'salary' | 'documents' | 'id';

export const EMPLOYEE_PROFILE_TABS: { key: EmployeeProfileTabType; label: string; icon: string }[] = [
    { key: 'professional', label: 'Professional Details', icon: 'fas fa-briefcase' },
    { key: 'contact', label: 'Contact Information', icon: 'fas fa-address-card' },
    { key: 'bank', label: 'Bank Details', icon: 'fas fa-building-columns' },
    { key: 'education', label: 'Education', icon: 'fas fa-graduation-cap' },
    { key: 'salary', label: 'Salary Slips', icon: 'fas fa-file-invoice-dollar' },
    { key: 'documents', label: 'Documents', icon: 'fas fa-folder-open' },
    { key: 'id', label: 'ID Card', icon: 'fas fa-user' },
];

interface UserProfileComponentsProps {
    activeTab: EmployeeProfileTabType;
    userId: string;
    schoolId: string;
    validProfile: any;
    hasProfile: boolean;
    isLoading: boolean;
    refetch: () => void;
    canEdit?: boolean;
}

export function UserProfileComponents({
    activeTab, 
    userId, 
    schoolId, 
    validProfile, 
    hasProfile, 
    isLoading, 
    refetch, 
    canEdit = true
}: UserProfileComponentsProps) {
    
    // if (isLoading) {
    //     return (
    //         <div className="p-6 text-center text-muted flex flex-col items-center justify-center">
    //             <i className="fas fa-spinner fa-spin text-primary text-2xl mb-2"></i>
    //             <p>Loading profile data...</p>
    //         </div>
    //     );
    // }

    switch (activeTab) {
        case 'professional':
            return (
                <ProfessionalDetailsTab
                    userId={userId} 
                    schoolId={schoolId} 
                    validProfile={validProfile}
                    hasProfile={hasProfile} 
                    isLoading={isLoading} 
                    refetch={refetch} 
                    canEdit={canEdit}
                />
            );
        case 'contact':
            return (
                <ContactDetailsTab 
                    userId={userId} 
                    schoolId={schoolId} 
                    validProfile={validProfile} 
                    hasProfile={hasProfile} 
                    canEdit={canEdit} 
                    refetch={refetch} 
                />
            );
        case 'bank':
            return (
                <BankDetailsTab 
                    userId={userId} 
                    schoolId={schoolId} 
                    validProfile={validProfile} 
                    hasProfile={hasProfile} 
                    canEdit={canEdit} 
                    refetch={refetch} 
                />
            );
        case 'education':
            return (
                <EducationDetailsTab 
                    userId={userId} 
                    schoolId={schoolId} 
                    validProfile={validProfile} 
                    hasProfile={hasProfile} 
                    canEdit={canEdit} 
                    refetch={refetch} 
                />
            );
        case 'salary':
            return (
                <SalarySlipsTab
                    userId={userId} 
                    schoolId={schoolId} 
                    hasProfile={hasProfile}
                    salarySlips={validProfile?.salarySlips || []} 
                    refetch={refetch} 
                    canEdit={canEdit}
                />
            );
        case 'documents':
            return (
                <DocumentsTab
                    userId={userId} 
                    schoolId={schoolId} 
                    hasProfile={hasProfile}
                    documents={validProfile?.documents || []} 
                    refetch={refetch}
                    panDocument={validProfile?.panDocument}
                    aadhaarDocument={validProfile?.aadhaarDocument}
                    appointmentLetter={validProfile?.appointmentLetter}
                />
            );
        case 'id':
            return (
                <UserIdTab
                    userId={userId} 
                    schoolId={schoolId} 
                    validProfile={validProfile}
                    hasProfile={hasProfile} 
                    isLoading={isLoading} 
                    refetch={refetch} 
                    canEdit={canEdit}
                />
            );
        default:
            return null;
    }
}