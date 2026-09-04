import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { 
    KeyRound, 
    Mail, 
    Lock, 
    ArrowLeft, 
    ShieldCheck 
} from 'lucide-react'
import { Input } from '@renderer/shared/ui/Input'
import { Button } from '@renderer/shared/ui/Button'
import { toast } from '@renderer/shared/ui/ToastContext'

export default function ForgotPassword() {
    const navigate = useNavigate()
    
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [formData, setFormData] = useState({
        schoolId: '', 
        email: '',
        recoveryCode: '',
        newPassword: '',
        confirmPassword: ''
    })

    // Silently fetch the active school ID on mount
    useEffect(() => {
        window.api.school.getCurrent()
            .then((school: any) => {
                if (school) {
                    setFormData(prev => ({ ...prev, schoolId: school._id }))
                }
            })
            .catch(() => toast.error("Failed to connect to local school data"))
    }, [])

    const handleResetPassword = async (e: React.FormEvent) => {
        e.preventDefault()

        if (!formData.schoolId) {
            return toast.error("System error: No active school found. Please restart the app.")
        }
        if (formData.newPassword.length < 6) {
            return toast.error("Password must be at least 6 characters.")
        }
        if (formData.newPassword !== formData.confirmPassword) {
            return toast.error("Passwords do not match.")
        }

        setIsSubmitting(true)
        try {
            const payload = {
                schoolId: formData.schoolId,
                email: formData.email.trim(),
                recoveryCode: formData.recoveryCode.trim(),
                newPassword: formData.newPassword
            }

            const result = await (window as any).api.school.resetPasswordWithRecoveryCode(payload)

            if (!result.ok) {
                toast.error(result.message || "Failed to reset password.")
                return
            }

            toast.success("Password reset successfully! You can now log in.")
            navigate('/login')
        } catch (error: any) {
            toast.error(error?.message || "An unexpected error occurred.")
        } finally {
            setIsSubmitting(false)
        }
    }

    return (
        <div className="min-h-screen w-full flex items-center justify-center bg-background px-4 relative">
            
            {/* Subtle Modern Grid Background */}
            <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px]"></div>
            <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-background"></div>

            <div className="w-full max-w-[400px] bg-surface border border-border rounded-2xl shadow-2xl relative z-10 overflow-hidden">
                
                {/* Header */}
                <div className="pt-6 pb-4 px-6 flex flex-col items-center text-center border-b border-border-soft bg-surface/50">
                    <div className="w-12 h-12 bg-primary-soft text-primary rounded-xl flex items-center justify-center mb-3 border border-primary/20 shadow-sm ring-4 ring-primary/5">
                        <ShieldCheck size={24} strokeWidth={2.5} />
                    </div>
                    
                    <h2 className="text-lg font-bold text-heading tracking-tight mb-1">
                        Reset Password
                    </h2>
                    <p className="text-xs text-muted">
                        Enter your email and the secret code.
                    </p>
                </div>

                {/* Form */}
                <form onSubmit={handleResetPassword} className="px-6 py-5 flex flex-col gap-3">
                    
                    <Input
                        id="email"
                        type="email"
                        label="Email"
                        required
                        placeholder="admin@school.com"
                        value={formData.email}
                        onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                        leftIcon={<Mail size={16} className="text-subtle" />}
                    />

                    <Input
                        id="recoveryCode"
                        type="text"
                        label="Secret Code"
                        required
                        placeholder="e.g. A1B2-C3D4-E5F6"
                        value={formData.recoveryCode}
                        onChange={(e) => setFormData(prev => ({ ...prev, recoveryCode: e.target.value }))}
                        leftIcon={<KeyRound size={16} className="text-subtle" />}
                    />

                    {/* Compact Divider */}
                    <div className="h-px w-full bg-border-soft my-1"></div>

                    <Input
                        id="newPassword"
                        type="password"
                        label="New Password"
                        required
                        placeholder="••••••••"
                        value={formData.newPassword}
                        onChange={(e) => setFormData(prev => ({ ...prev, newPassword: e.target.value }))}
                        leftIcon={<Lock size={16} className="text-subtle" />}
                    />

                    <Input
                        id="confirmPassword"
                        type="password"
                        label="Confirm New Password"
                        required
                        placeholder="••••••••"
                        value={formData.confirmPassword}
                        onChange={(e) => setFormData(prev => ({ ...prev, confirmPassword: e.target.value }))}
                        leftIcon={<Lock size={16} className="text-subtle" />}
                    />

                    {/* Actions */}
                    <div className="pt-2 flex flex-col gap-2">
                        <Button
                            type="submit"
                            variant="primary"
                            className="w-full h-10 text-sm font-semibold shadow-sm"
                            isLoading={isSubmitting}
                            disabled={isSubmitting || !formData.email || !formData.recoveryCode || !formData.newPassword}
                        >
                            Reset Password
                        </Button>
                        
                        <Button
                            type="button"
                            variant="ghost"
                            className="w-full h-10 text-sm text-muted font-medium hover:text-heading hover:bg-surface-hover transition-colors"
                            onClick={() => navigate('/login')}
                            leftIcon={<ArrowLeft size={16} />}
                        >
                            Back to Login
                        </Button>
                    </div>
                </form>
            </div>
        </div>
    )
}