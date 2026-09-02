// src/renderer/src/pages/auth/LoginPage.tsx
import { JSX, useState, type FormEvent } from 'react'
import { LogIn, Lock, Building2, Mail } from 'lucide-react'
import { Input } from '@renderer/shared/ui/Input'
import { Button } from '@renderer/shared/ui/Button'
import type { SchoolOutput } from '@renderer/types/school.types'
import { authStore } from '@renderer/state/authStore'

interface LoginPageProps {
    school: SchoolOutput | null
    onLoginSuccess: () => void
}

export function LoginPage({ school, onLoginSuccess }: LoginPageProps): JSX.Element {
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [error, setError] = useState<string | null>(null)
    const [isLoading, setIsLoading] = useState(false)

    const handleSubmit = async (e: FormEvent): Promise<void> => {
        e.preventDefault()
        setError(null)

        if (!email.trim() || !password.trim()) {
            setError('Please enter both email and password')
            return
        }

        setIsLoading(true)
        try {
            // const result = await window.api.auth.login(userName.trim(), password)
            const result = await window.api.auth.login(email.trim(), password)


            if (!result.success || !result.user || !result.token) {
                setError(result.message ?? 'Invalid email or password')
                return
            }

            authStore.setSession(result.token, {
                _id: result.user._id,
                userName: result.user.userName,
                role: result.user.role,
                schoolId: result.user.schoolId,
                schoolName: school?.name ?? null,
                schoolLogoUrl: school?.logo?.url ?? null
            })

            onLoginSuccess()
        } catch {
            setError('Something went wrong. Please try again.')
        } finally {
            setIsLoading(false)
        }
    }

    return (
        <div className="min-h-screen w-full flex items-center justify-center bg-background px-4">
            <div className="w-full max-w-sm">
                <div className="flex flex-col items-center mb-8">
                    <div className="w-16 h-16 rounded-2xl bg-primary flex items-center justify-center shadow-md mb-4 overflow-hidden">
                        {school?.logo?.url ? (
                            <img src={school.logo.url} alt={school.name} className="w-full h-full object-cover" />
                        ) : (
                            <Building2 size={28} className="text-inverse" aria-hidden="true" />
                        )}
                    </div>
                    <h1 className="text-lg font-semibold text-heading">{school?.name ?? 'DailyGrades Offline'}</h1>
                    <p className="text-sm text-muted mt-1">Sign in to continue</p>
                </div>

                <form
                    onSubmit={handleSubmit}
                    className="bg-surface border border-border rounded-2xl shadow-sm p-6 flex flex-col gap-4"
                >
                    {error && (
                        <div role="alert" className="rounded-lg border border-danger bg-danger-soft px-3 py-2.5 text-sm text-danger">
                            {error}
                        </div>
                    )}

                    <Input
                        label="Email"
                        type="email"
                        required
                        autoFocus
                        value={email}
                        onChange={(e) => {
                            setEmail(e.target.value)
                            setError(null)
                        }}
                        leftIcon={<Mail size={16} />}   // swap User icon for Mail, more accurate now
                        placeholder="Enter your email"
                    />

                    <Input
                        label="Password"
                        type="password"
                        required
                        value={password}
                        onChange={(e) => {
                            setPassword(e.target.value)
                            setError(null)
                        }}
                        leftIcon={<Lock size={16} />}
                        placeholder="Enter your password"
                    />

                    <Button
                        type="submit"
                        fullWidth
                        isLoading={isLoading}
                        loadingText="Signing in..."
                        leftIcon={<LogIn size={16} />}
                        className="mt-2"
                    >
                        Sign in
                    </Button>
                </form>

                <p className="text-xs text-subtle text-center mt-6">DailyGrades Offline · Secure local access</p>
            </div>
        </div>
    )
}