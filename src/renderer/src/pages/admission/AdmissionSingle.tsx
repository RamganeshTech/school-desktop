import  { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { toast } from '@renderer/shared/ui/ToastContext'
import { Button } from '@renderer/shared/ui/Button'
import { ArrowLeft } from 'lucide-react'

// --- Components ---
import AdmissionFormCompo, { type AdmissionFormData } from './AdmissionFormCompo' // Adjust path if needed

export default function AdmissionFormSingle({ isAdmin }: { isAdmin: boolean }) {
    const { id } = useParams<{ id: string }>()
    const navigate = useNavigate()

    // --- State ---
    const [schoolId, setSchoolId] = useState<string>('')
    const [isUpdatingStatus, setIsUpdatingStatus] = useState(false)
    const [isSubmitting, setIsSubmitting] = useState(false)

    // We only try to grab schoolId for Admins. Parents won't have it locally in the same way.
    useEffect(() => {
        if (isAdmin) {
            window.api.school.getCurrent().then(school => {
                if (school) setSchoolId(school._id)
            }).catch(err => console.error("Failed to load school context:", err))
        }
    }, [isAdmin])

    // --- Handlers ---
    const handleUpdateStatus = async (status: 'Pending' | 'Approved' | 'Rejected') => {
        if (!id) return

        if (status === 'Rejected' && !window.confirm("Are you sure you want to reject this application?")) {
            return
        }

        setIsUpdatingStatus(true)
        try {
            const res = await window.api.admissionForm.updateStatus({
                identifier: { id },
                status
            })
            if (res.ok) {
                toast.success(`Application marked as ${status}!`)
            } else {
                toast.error(res.message || "Failed to update status")
            }
        } catch (error: any) {
            toast.error(error?.message || "Failed to update status")
        } finally {
            setIsUpdatingStatus(false)
        }
    }

    const handleSubmitForm = async (data: AdmissionFormData) => {
        if (!id) return

        setIsSubmitting(true)
        try {
            // Format data strictly for Partial<AdmissionFormOutput>
            const formattedUpdates = {
                ...data,
                age: data.age ? Number(data.age) : null,
                status: data.status as 'Pending' | 'Approved' | 'Rejected' | undefined
            }

            if (isAdmin) {
                if (!schoolId) throw new Error("School configuration missing.")
                
                // Admin updating existing details
                const res = await window.api.admissionForm.updateDetails({
                    identifier: { id },
                    updates: formattedUpdates
                })
                
                if (!res.ok) throw new Error(res.message)
                toast.success("Application details updated successfully!")

            } else {
                // Parent submitting the public form for the first time
                const res = await window.api.admissionForm.submitPublic(
                    id, 
                     formattedUpdates 
                )
                
                if (!res.ok) throw new Error(res.message)
                toast.success("Application submitted successfully!")
            }
        } catch (error: any) {
            toast.error(error?.message || "Failed to save application")
            throw error // Throwing error prevents AdmissionFormCompo from switching to 'view' mode prematurely
        } finally {
            setIsSubmitting(false)
        }
    }

    return (
        <div className="max-w-full mx-auto">
            {/* Top Navigation: Only show for Admins */}
            {isAdmin && (
                <Button
                    variant="ghost"
                    leftIcon={<ArrowLeft size={16} />}
                    onClick={() => navigate('..')}
                    className="!mb-2 w-fit"
                >
                    Back to List
                </Button>
            )}

            {/* Render the Reusable Form Component */}
            <AdmissionFormCompo
                formId={id}
                
                // Admins default to view mode. Parents default to create mode.
                mode={isAdmin ? 'view' : 'create'} 
                
                // Only Admins get to see the "Edit" button to change data later
                canEdit={isAdmin} 

                showHeading={!isAdmin}
                
                // Pass down the combined submission logic
                onSubmit={handleSubmitForm}
                isSubmitting={isSubmitting}
                
                // Pass down the Approval/Rejection logic (ONLY for Admins)
                onUpdateStatus={isAdmin ? handleUpdateStatus : undefined}
                isUpdatingStatus={isUpdatingStatus}
                
                // Linking is disabled here because this is the single form view, not the Student Profile
                enableLinking={false} 
            />  
        </div>
    )
}