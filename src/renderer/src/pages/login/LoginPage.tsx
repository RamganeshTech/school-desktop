// src/renderer/src/pages/auth/LoginPage.tsx
import { JSX, useState, type FormEvent } from 'react'
import { LogIn, Lock, Building2, Mail } from 'lucide-react'
import { Input } from '@renderer/shared/ui/Input'
import { Button } from '@renderer/shared/ui/Button'
import type { SchoolOutput } from '@renderer/types/school.types'
import { authStore, UserPermissions } from '@renderer/state/authStore'
import { useNavigate } from 'react-router-dom'
import welcomeSvg from '@renderer/assets/illustrations/welcome.svg'
// import logo from '@renderer/assets/logo.png'

interface LoginPageProps {
    school: SchoolOutput | null
    onLoginSuccess: () => void
}

export function LoginPage({ school, onLoginSuccess }: LoginPageProps): JSX.Element {
    const navigate = useNavigate() // <-- ADD THIS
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


            // Defensively parse permissions into UserPermissions structure
            let parsedPermissions: UserPermissions = {}
            try {
                parsedPermissions = typeof result.user.permissions === 'string'
                    ? JSON.parse(result.user.permissions || '{}')
                    : (result.user.permissions ?? {})
            } catch (e) {
                console.error("Failed to parse permissions", e)
            }


            authStore.setSession(result.token, {
                _id: result.user._id,
                userName: result.user.userName,
                role: result.user.role,
                schoolId: result.user.schoolId,
                schoolName: school?.name ?? null,
                schoolLogoUrl: school?.logo?.url ?? null,
                permissions: parsedPermissions // <-- ADD THIS
            })

            onLoginSuccess()
            navigate("/classes")
        } catch {
            setError('Something went wrong. Please try again.')
        } finally {
            setIsLoading(false)
        }
    }

    return (
        // <div className="min-h-screen w-full flex items-center justify-center bg-background px-4">
        //     <div className="w-full max-w-sm">
        //         <div className="flex flex-col items-center mb-8">
        //             <div className="w-16 h-16 rounded-2xl bg-primary flex items-center justify-center shadow-md mb-4 overflow-hidden">
        //                 {school?.logo?.url ? (
        //                     <img src={school.logo.url} alt={school.name} className="w-full h-full object-cover" />
        //                 ) : (
        //                     <Building2 size={28} className="text-inverse" aria-hidden="true" />
        //                 )}
        //             </div>
        //             <h1 className="text-lg font-semibold text-heading">{school?.name ?? 'DailyGrades Offline'}</h1>
        //             <p className="text-sm text-muted mt-1">Sign in to continue</p>
        //         </div>

        //         <form
        //             onSubmit={handleSubmit}
        //             className="bg-surface border border-border rounded-2xl shadow-sm p-6 flex flex-col gap-4"
        //         >
        //             {error && (
        //                 <div role="alert" className="rounded-lg border border-danger bg-danger-soft px-3 py-2.5 text-sm text-danger">
        //                     {error}
        //                 </div>
        //             )}

        //             <Input
        //                 label="Email"
        //                 type="email"
        //                 required
        //                 autoFocus
        //                 value={email}
        //                 onChange={(e) => {
        //                     setEmail(e.target.value)
        //                     setError(null)
        //                 }}
        //                 leftIcon={<Mail size={16} />}   // swap User icon for Mail, more accurate now
        //                 placeholder="Enter your email"
        //             />

        //             <Input
        //                 label="Password"
        //                 type="password"
        //                 required
        //                 value={password}
        //                 onChange={(e) => {
        //                     setPassword(e.target.value)
        //                     setError(null)
        //                 }}
        //                 leftIcon={<Lock size={16} />}
        //                 placeholder="Enter your password"
        //             />

        //             {/* --- ADD THIS FORGOT PASSWORD LINK --- */}
        //             <div className="flex justify-end !-mt-2 !mb-1">
        //                 <button
        //                     type="button"
        //                     onClick={() => navigate('/forgot-password')}
        //                     className="text-sm cursor-pointer font-semibold text-primary hover:underline"
        //                 >
        //                     Forgot password?
        //                 </button>
        //             </div>

        //             <Button
        //                 type="submit"
        //                 fullWidth
        //                 isLoading={isLoading}
        //                 loadingText="Signing in..."
        //                 leftIcon={<LogIn size={16} />}
        //                 className="mt-2"
        //             >
        //                 Sign in
        //             </Button>
        //         </form>

        //         <p className="text-xs text-subtle text-center mt-6">DailyGrades Offline · Secure local access</p>
        //     </div>
        // </div>

        <div className="min-h-screen w-full bg-slate-50 flex flex-col items-center justify-center p-6 relative">

            <div className="w-full max-w-[900px] h-[600px] bg-white border border-slate-200 shadow-2xl rounded-[2rem] overflow-hidden flex transition-all duration-500">

                {/* LEFT PANEL: Light Blue Gradient & Illustration */}
                <div className="w-2/5 bg-gradient-to-br from-blue-50 via-white to-slate-50 p-10 flex flex-col justify-between relative overflow-hidden border-r border-slate-200">
                    <div className="relative z-10">
                        <h2 className="text-2xl !font-bold !text-slate-800 !mb-3">
                            Welcome Back
                        </h2>
                        <p className="text-sm !text-slate-600 leading-relaxed">
                            Sign in to <strong>{school?.name ?? 'DailyGrades'}</strong> to continue managing your institution securely and completely offline.
                        </p>
                    </div>

                    {/* Illustration */}
                    <div className="relative z-10 flex-1 flex items-center justify-center !mt-8">
                        <img src={welcomeSvg} alt="Welcome Back" className="w-full max-w-[220px] drop-shadow-xl animate-in fade-in zoom-in duration-500" />
                    </div>

                    {/* Decorative Background Blobs */}
                    <div className="absolute -bottom-32 -left-32 w-80 h-80 bg-blue-200/40 rounded-full blur-3xl pointer-events-none" />
                    <div className="absolute top-10 -right-20 w-64 h-64 bg-sky-100/60 rounded-full blur-3xl pointer-events-none" />
                </div>

                {/* RIGHT PANEL: Login Form */}
                <div className="w-full md:w-3/5 p-10 flex flex-col justify-center relative bg-white">

                    <div className="flex flex-col items-center text-center animate-in fade-in slide-in-from-bottom-4 duration-500 !mb-8">
                        <div className="w-20 h-20 bg-white rounded-2xl flex items-center justify-center shadow-lg shadow-slate-200/50 border border-slate-100 !mb-5 p-3 overflow-hidden">
                            {school?.logo?.url ? (
                                <img src={school.logo.url} alt={school.name} className="w-full h-full object-cover rounded-xl" />
                            ) : (
                                <Building2 size={36} className="text-blue-600" aria-hidden="true" />
                            )}
                        </div>

                        <h1 className="text-2xl !font-extrabold text-slate-800 !mb-2">
                            {school?.name ?? 'DailyGrades Offline'}
                        </h1>
                        <p className="text-sm text-slate-500">Sign in to your account</p>
                    </div>

                    <form
                        onSubmit={handleSubmit}
                        className="flex flex-col gap-5 px-4"
                    >
                        {error && (
                            <div role="alert" className="rounded-lg border border-danger bg-danger-soft px-3 py-2.5 text-sm text-danger animate-in fade-in">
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
                            leftIcon={<Mail size={16} className="text-slate-400" />}
                            placeholder="admin@school.com"
                        />

                        <div className="flex flex-col gap-1.5">
                            <Input
                                label="Password"
                                type="password"
                                required
                                value={password}
                                onChange={(e) => {
                                    setPassword(e.target.value)
                                    setError(null)
                                }}
                                leftIcon={<Lock size={16} className="text-slate-400" />}
                                placeholder="••••••••"
                            />

                            {/* --- FORGOT PASSWORD LINK --- */}
                            <div className="flex justify-end !mt-1">
                                <button
                                    type="button"
                                    onClick={() => navigate('/forgot-password')}
                                    className="text-xs cursor-pointer !font-semibold text-blue-600 hover:text-blue-700 hover:underline transition-colors"
                                >
                                    Forgot password?
                                </button>
                            </div>
                        </div>

                        <div className="!pt-3">
                            <Button
                                type="submit"
                                fullWidth
                                isLoading={isLoading}
                                loadingText="Signing in..."
                                leftIcon={<LogIn size={16} />}
                                className="h-12 text-sm !font-semibold shadow-md shadow-blue-600/20 !bg-blue-600 hover:!bg-blue-700 !border-transparent !text-white transition-all hover:scale-[1.02]"
                            >
                                Sign in
                            </Button>
                        </div>
                    </form>

                    <p className="absolute bottom-6 left-0 w-full text-xs text-slate-400 text-center">
                        DailyGrades Offline · Secure local access
                    </p>
                </div>
            </div>
        </div>
    )
}