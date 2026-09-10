// import  { useState } from 'react'
// import { 
//     ArrowRight, 
//     CheckCircle, 
//     Building2, 
//     User, 
//     Mail, 
//     Lock, 
//     Phone, 
//     MapPin, 
//     Calendar 
// } from 'lucide-react'
// import { Input } from '@renderer/shared/ui/Input'
// import { Button } from '@renderer/shared/ui/Button'
// import { toast } from '@renderer/shared/ui/ToastContext'

// // --- Asset Imports ---
// import logo from '@renderer/assets/logo.png'
// import welcomeSvg from '@renderer/assets/illustrations/welcome.svg'
// import adminSetupSvg from '@renderer/assets/illustrations/admin-setup.svg'
// import schoolSetupSvg from '@renderer/assets/illustrations/school-setup.svg'

// export function OnboardingFlow() {
//     const [step, setStep] = useState<1 | 2 | 3>(1)
//     const [isSubmitting, setIsSubmitting] = useState(false)

//     const [adminForm, setAdminForm] = useState({
//         userName: '',
//         email: '',
//         password: '',
//         confirmPassword: ''
//     })

//     const [schoolForm, setSchoolForm] = useState({
//         name: '',
//         phoneNo: '',
//         address: '',
//         currentAcademicYear: '2026-2027' // Default value
//     })

//     const handleNext = () => {
//         if (step === 2) {
//             if (!adminForm.userName || !adminForm.email || !adminForm.password) {
//                 return toast.error("Please fill in all required admin fields.")
//             }
//             if (adminForm.password.length < 6) {
//                 return toast.error("Password must be at least 6 characters.")
//             }
//             if (adminForm.password !== adminForm.confirmPassword) {
//                 return toast.error("Passwords do not match.")
//             }
//         }
//         setStep((prev) => (prev + 1) as 1 | 2 | 3)
//     }

//     const handleBack = () => {
//         setStep((prev) => (prev - 1) as 1 | 2 | 3)
//     }

//    const handleSubmit = async () => {
//         if (!schoolForm.name || !schoolForm.currentAcademicYear) {
//             return toast.error("School name and Academic Year are required.")
//         }

//         setIsSubmitting(true)
//         try {
//             // --- UPDATED API CALL TO completeOnboarding ---
//             const result = await (window as any).api.school.completeOnboarding({
//                 school: schoolForm,
//                 admin: adminForm
//             })

//             if (!result.ok) {
//                 toast.error(result.message || "Failed to complete setup.")
//                 setIsSubmitting(false)
//                 return
//             }

//             // Force the user to see and save their recovery code before the app reloads
//             if (result.recoveryCode) {
//                 navigator.clipboard.writeText(result.recoveryCode).catch(() => {})

//                 // Using a native alert halts the thread so the page doesn't reload before they read it
//                 window.alert(
//                     "SETUP COMPLETE!\n\n" +
//                     `Your Password Recovery Code is: ${result.recoveryCode}\n\n` +
//                     "It has been copied to your clipboard. PLEASE SAVE IT NOW. It will never be shown again.\n\n" +
//                     "Click OK to continue to the login screen."
//                 )
//             } else {
//                 toast.success("Welcome to Daily Grades! Setup complete.")
//             }

//             window.location.reload()

//         } catch (_error: any) {
//             toast.error("An error occurred during setup.")
//             setIsSubmitting(false)
//         }
//     }

//     return (
//         <div className="min-h-screen w-full bg-background flex flex-col items-center justify-center p-6 relative">

//             {/* Top Branding */}
//             {step !== 1 && (
//                 <div className="absolute top-8 left-8 flex items-center gap-3 animate-in fade-in slide-in-from-top-4">
//                     <img src={logo} alt="Daily Grades" className="w-8 h-8 object-contain" />
//                     <span className="!font-bold text-heading tracking-tight text-lg">Daily Grades</span>
//                 </div>
//             )}

//             <div className="w-full max-w-[900px] h-[600px] bg-surface border border-border shadow-2xl rounded-3xl overflow-hidden flex transition-all duration-500">

//                 {/* LEFT PANEL: Illustrations & Progress */}
//                 <div className="w-2/5 bg-primary-soft/30 border-r border-border p-8 flex flex-col justify-between relative overflow-hidden">
//                     <div className="relative z-10">
//                         {/* Step Indicators */}
//                         <div className="flex gap-2 !mb-12">
//                             {[1, 2, 3].map((i) => (
//                                 <div 
//                                     key={i} 
//                                     className={`h-1.5 rounded-full flex-1 transition-colors duration-500 ${
//                                         step >= i ? 'bg-primary' : 'bg-primary/10'
//                                     }`}
//                                 />
//                             ))}
//                         </div>

//                         <h2 className="text-2xl !font-bold text-heading !mb-2">
//                             {step === 1 && "Welcome Aboard"}
//                             {step === 2 && "Secure Your System"}
//                             {step === 3 && "Configure School"}
//                         </h2>
//                         <p className="text-sm text-muted">
//                             {step === 1 && "Let's get your local environment set up and ready for the new academic year."}
//                             {step === 2 && "Create the master administrator account. Keep these credentials safe."}
//                             {step === 3 && "Enter your institution's core details to finalize the offline database."}
//                         </p>
//                     </div>

//                     {/* Dynamic Illustrations */}
//                     <div className="relative z-10 flex-1 flex items-center justify-center !mt-8">
//                         {step === 1 && <img src={welcomeSvg} alt="Welcome" className="w-full max-w-[220px] animate-in fade-in zoom-in duration-500" />}
//                         {step === 2 && <img src={adminSetupSvg} alt="Admin Setup" className="w-full max-w-[220px] animate-in fade-in slide-in-from-right-8 duration-500" />}
//                         {step === 3 && <img src={schoolSetupSvg} alt="School Setup" className="w-full max-w-[220px] animate-in fade-in slide-in-from-right-8 duration-500" />}
//                     </div>

//                     {/* Decorative Background Blob */}
//                     <div className="absolute -bottom-20 -left-20 w-64 h-64 bg-primary/10 rounded-full blur-3xl pointer-events-none" />
//                 </div>

//                 {/* RIGHT PANEL: Forms */}
//                 <div className="w-3/5 p-12 flex flex-col justify-center relative bg-surface">

//                     {/* STEP 1: WELCOME */}
//                     {step === 1 && (
//                         <div className="flex flex-col items-center text-center animate-in fade-in slide-in-from-bottom-4 duration-500">
//                             <div className="w-24 h-24 bg-white rounded-3xl flex items-center justify-center shadow-lg border border-border !mb-8 p-3">
//                                 <img src={logo} alt="Daily Grades Logo" className="w-full h-full object-contain" />
//                             </div>
//                             <h1 className="text-3xl !font-extrabold text-heading !mb-3">Daily Grades Offline</h1>
//                             <p className="text-base text-muted max-w-sm !mb-10">
//                                 Your secure, fully offline school management system. Fast, reliable, and entirely local.
//                             </p>
//                             <Button 
//                                 size="lg" 
//                                 className="w-full max-w-[280px] h-12 shadow-md"
//                                 onClick={handleNext}
//                                 rightIcon={<ArrowRight size={18} />}
//                             >
//                                 Let{"'"}s Get Started
//                             </Button>
//                         </div>
//                     )}

//                     {/* STEP 2: ADMIN SETUP */}
//                     {step === 2 && (
//                         <div className="flex flex-col h-full justify-center animate-in fade-in slide-in-from-right-8 duration-500">
//                             <h3 className="text-lg !font-bold text-heading !mb-6 flex items-center gap-2">
//                                 <User size={20} className="text-primary" /> Administrator Profile
//                             </h3>
//                             <div className="flex flex-col gap-4">
//                                 <Input
//                                     label="Admin Full Name"
//                                     required
//                                     value={adminForm.userName}
//                                     onChange={(e) => setAdminForm(prev => ({ ...prev, userName: e.target.value }))}
//                                     leftIcon={<User size={16} className="text-subtle" />}
//                                 />
//                                 <Input
//                                     label="Admin Email"
//                                     type="email"
//                                     required
//                                     value={adminForm.email}
//                                     onChange={(e) => setAdminForm(prev => ({ ...prev, email: e.target.value }))}
//                                     leftIcon={<Mail size={16} className="text-subtle" />}
//                                 />
//                                 <div className="grid grid-cols-2 gap-4">
//                                     <Input
//                                         label="Password"
//                                         type="password"
//                                         required
//                                         value={adminForm.password}
//                                         onChange={(e) => setAdminForm(prev => ({ ...prev, password: e.target.value }))}
//                                         leftIcon={<Lock size={16} className="text-subtle" />}
//                                     />
//                                     <Input
//                                         label="Confirm Password"
//                                         type="password"
//                                         required
//                                         value={adminForm.confirmPassword}
//                                         onChange={(e) => setAdminForm(prev => ({ ...prev, confirmPassword: e.target.value }))}
//                                         leftIcon={<Lock size={16} className="text-subtle" />}
//                                     />
//                                 </div>
//                             </div>

//                             <div className="!mt-10 flex gap-3">
//                                 <Button variant="outline" onClick={handleBack} className="w-24">Back</Button>
//                                 <Button variant="primary" onClick={handleNext} className="flex-1" rightIcon={<ArrowRight size={16} />}>
//                                     Continue to School Setup
//                                 </Button>
//                             </div>
//                         </div>
//                     )}

//                     {/* STEP 3: SCHOOL SETUP */}
//                     {step === 3 && (
//                         <div className="flex flex-col h-full justify-center animate-in fade-in slide-in-from-right-8 duration-500">
//                             <h3 className="text-lg !font-bold text-heading !mb-6 flex items-center gap-2">
//                                 <Building2 size={20} className="text-primary" /> Institution Details
//                             </h3>
//                             <div className="flex flex-col gap-4">
//                                 <Input
//                                     label="School Name"
//                                     required
//                                     value={schoolForm.name}
//                                     onChange={(e) => setSchoolForm(prev => ({ ...prev, name: e.target.value }))}
//                                     leftIcon={<Building2 size={16} className="text-subtle" />}
//                                 />
//                                 <div className="grid grid-cols-2 gap-4">
//                                     <Input
//                                         label="Phone Number"
//                                         value={schoolForm.phoneNo}
//                                         onChange={(e) => setSchoolForm(prev => ({ ...prev, phoneNo: e.target.value }))}
//                                         leftIcon={<Phone size={16} className="text-subtle" />}
//                                     />
//                                     <Input
//                                         label="Current Academic Year"
//                                         required
//                                         placeholder="e.g. 2026-2027"
//                                         value={schoolForm.currentAcademicYear}
//                                         onChange={(e) => setSchoolForm(prev => ({ ...prev, currentAcademicYear: e.target.value }))}
//                                         leftIcon={<Calendar size={16} className="text-subtle" />}
//                                     />
//                                 </div>
//                                 <Input
//                                     label="Address"
//                                     value={schoolForm.address}
//                                     onChange={(e) => setSchoolForm(prev => ({ ...prev, address: e.target.value }))}
//                                     leftIcon={<MapPin size={16} className="text-subtle" />}
//                                 />
//                             </div>

//                             <div className="!mt-10 flex gap-3">
//                                 <Button variant="outline" onClick={handleBack} className="w-24" disabled={isSubmitting}>Back</Button>
//                                 <Button 
//                                     variant="primary" 
//                                     onClick={handleSubmit} 
//                                     className="flex-1 shadow-md shadow-primary/20" 
//                                     isLoading={isSubmitting}
//                                     leftIcon={!isSubmitting ? <CheckCircle size={16} /> : undefined}
//                                 >
//                                     Complete Setup
//                                 </Button>
//                             </div>
//                         </div>
//                     )}

//                 </div>
//             </div>
//         </div>
//     )
// }


import { useState } from 'react'
import {
    ArrowRight,
    CheckCircle,
    Building2,
    User,
    Mail,
    Lock,
    Phone,
    MapPin,
    KeyRound,
    Copy,
    AlertTriangle
} from 'lucide-react'
import { Input } from '@renderer/shared/ui/Input'
import { Button } from '@renderer/shared/ui/Button'
import { toast } from '@renderer/shared/ui/ToastContext'
import { SearchSelect } from '@renderer/shared/ui/SearchSelect'
import { getAcademicYears } from '@renderer/lib/getAcademicYears'

// --- Asset Imports ---
import logo from '@renderer/assets/logo.png'
import welcomeSvg from '@renderer/assets/illustrations/welcome.svg'
import adminSetupSvg from '@renderer/assets/illustrations/admin-setup.svg'
import schoolSetupSvg from '@renderer/assets/illustrations/school-setup.svg'

export function OnboardingFlow() {
    const [step, setStep] = useState<1 | 2 | 3>(1)
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [generatedRecoveryCode, setGeneratedRecoveryCode] = useState<string | null>(null)

    const academicYearOptions = getAcademicYears()

    const [adminForm, setAdminForm] = useState({
        userName: '',
        email: '',
        password: '',
        confirmPassword: ''
    })

    const [schoolForm, setSchoolForm] = useState({
        name: '',
        phoneNo: '',
        address: '',
        currentAcademicYear: '2026-2027'
    })

    const handleNext = () => {
        if (step === 2) {
            if (!adminForm.userName || !adminForm.email || !adminForm.password) {
                return toast.error("Please fill in all required admin fields.")
            }
            if (adminForm.password.length < 6) {
                return toast.error("Password must be at least 6 characters.")
            }
            if (adminForm.password !== adminForm.confirmPassword) {
                return toast.error("Passwords do not match.")
            }
        }
        setStep((prev) => (prev + 1) as 1 | 2 | 3)
    }

    const handleBack = () => {
        setStep((prev) => (prev - 1) as 1 | 2 | 3)
    }

    const handleSubmit = async () => {
        if (!schoolForm.name || !schoolForm.currentAcademicYear) {
            return toast.error("School name and Academic Year are required.")
        }

        setIsSubmitting(true)
        try {
            const result = await (window as any).api.school.completeOnboarding({
                school: schoolForm,
                admin: adminForm
            })

            if (!result.ok) {
                toast.error(result.message || "Failed to complete setup.")
                setIsSubmitting(false)
                return
            }

            if (result.recoveryCode) {
                navigator.clipboard.writeText(result.recoveryCode).catch(() => { })
                toast.success("Code copied to clipboard automatically!")
                setGeneratedRecoveryCode(result.recoveryCode)
            } else {
                toast.success("Welcome to Daily Grades! Setup complete.")
                window.location.reload()
            }

        } catch (_error: any) {
            toast.error("An error occurred during setup.")
            setIsSubmitting(false)
        }
    }

    const handleCopyCode = () => {
        if (generatedRecoveryCode) {
            navigator.clipboard.writeText(generatedRecoveryCode)
            toast.success("Code copied to clipboard!")
        }
    }

    return (
        <div className="min-h-screen w-full bg-slate-50 flex flex-col items-center justify-center p-6 relative">

            {/* Custom Recovery Code Modal */}
            {generatedRecoveryCode && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 backdrop-blur-sm p-4 animate-in fade-in duration-300">
                    <div className="w-full max-w-md bg-white border border-slate-200 shadow-2xl rounded-2xl p-8 flex flex-col items-center text-center animate-in zoom-in-95 duration-300">
                        <div className="w-16 h-16 bg-amber-100 text-amber-600 rounded-2xl flex items-center justify-center !mb-5 border border-amber-200 ring-4 ring-amber-50">
                            <KeyRound size={32} strokeWidth={2.5} />
                        </div>
                        <h2 className="text-2xl !font-extrabold text-slate-800 !mb-2">Setup Complete!</h2>
                        <p className="text-sm text-slate-500 !mb-6 max-w-[300px]">
                            Your master admin account is ready. Please save your recovery code now. This code will be asked when changing the password for any user
                        </p>

                        <div className="w-full flex flex-col gap-3 p-4 bg-indigo-50 border border-indigo-100 rounded-xl !mb-8">
                            <div className="flex items-center justify-center gap-2 text-indigo-700 !font-bold text-xs uppercase tracking-wider">
                                <AlertTriangle size={14} />
                                <span>It will never be shown again</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <div className="flex-1 bg-white border border-indigo-200 px-4 py-2.5 rounded-lg !font-mono !font-bold text-lg text-slate-800 tracking-widest select-all">
                                    {generatedRecoveryCode}
                                </div>
                                <Button
                                    variant="outline"
                                    onClick={handleCopyCode}
                                    title="Copy Code"
                                    className="shrink-0 h-12 w-12 p-0 flex items-center justify-center !border-indigo-200 hover:!bg-indigo-100 !text-indigo-700"
                                >
                                    <Copy size={18} />
                                </Button>
                            </div>
                        </div>

                        <Button
                            variant="primary"
                            onClick={() => window.location.reload()}
                            className="w-full h-12 !bg-indigo-600 hover:!bg-indigo-700 !text-white shadow-lg shadow-indigo-600/25 !border-transparent !font-bold"
                        >
                            I have saved it, continue to login
                        </Button>
                    </div>
                </div>
            )}

            {/* Top Branding (Hidden on step 1) */}
            {step !== 1 && (
                <div className="absolute top-8 left-8 flex items-center gap-3 animate-in fade-in slide-in-from-top-4">
                    <div className="w-10 h-10 bg-white rounded-xl shadow-sm border border-slate-200 p-1.5 flex items-center justify-center">
                        <img src={logo} alt="Daily Grades" className="w-full h-full object-contain" />
                    </div>
                    <span className="!font-bold text-slate-800 tracking-tight text-lg">Daily Grades</span>
                </div>
            )}

            <div className="w-full max-w-[900px] h-[600px] bg-white border border-slate-200 shadow-2xl rounded-[2rem] overflow-hidden flex transition-all duration-500">

                {/* LEFT PANEL: Rich Gradient Illustrations & Progress */}
                {/* LEFT PANEL: Light Blue Gradient Illustrations & Progress */}
                <div className="w-2/5 bg-gradient-to-br from-blue-50 via-white to-slate-50 p-10 flex flex-col justify-between relative overflow-hidden border-r border-slate-200">
                    <div className="relative z-10">
                        {/* Step Indicators */}
                        <div className="flex gap-2 !mb-12">
                            {[1, 2, 3].map((i) => (
                                <div
                                    key={i}
                                    className={`h-1.5 rounded-full flex-1 transition-all duration-500 ${step >= i ? '!bg-blue-600 shadow-sm shadow-blue-600/20' : '!bg-blue-100'
                                        }`}
                                />
                            ))}
                        </div>

                        <h2 className="text-2xl !font-bold !text-slate-800 !mb-3">
                            {step === 1 && "Welcome Aboard"}
                            {step === 2 && "Secure Your System"}
                            {step === 3 && "Configure School"}
                        </h2>
                        <p className="text-sm !text-slate-600 leading-relaxed">
                            {step === 1 && "Let's get your local environment set up and ready for the new academic year."}
                            {step === 2 && "Create the master administrator account. Keep these credentials highly safe."}
                            {step === 3 && "Enter your institution's core details to finalize the offline database."}
                        </p>
                    </div>

                    {/* Dynamic Illustrations */}
                    <div className="relative z-10 flex-1 flex items-center justify-center !mt-8">
                        {step === 1 && <img src={welcomeSvg} alt="Welcome" className="w-full max-w-[220px] drop-shadow-xl animate-in fade-in zoom-in duration-500" />}
                        {step === 2 && <img src={adminSetupSvg} alt="Admin Setup" className="w-full max-w-[220px] drop-shadow-xl animate-in fade-in slide-in-from-right-8 duration-500" />}
                        {step === 3 && <img src={schoolSetupSvg} alt="School Setup" className="w-full max-w-[220px] drop-shadow-xl animate-in fade-in slide-in-from-right-8 duration-500" />}
                    </div>

                    {/* Decorative Background Blob */}
                    <div className="absolute -bottom-32 -left-32 w-80 h-80 bg-blue-200/40 rounded-full blur-3xl pointer-events-none" />
                    <div className="absolute top-10 -right-20 w-64 h-64 bg-sky-100/60 rounded-full blur-3xl pointer-events-none" />
                </div>

                {/* RIGHT PANEL: Forms */}
                <div className="w-3/5 p-12 flex flex-col justify-center relative bg-white">

                    {/* STEP 1: WELCOME */}
                    {step === 1 && (
                        <div className="flex flex-col items-center text-center animate-in fade-in slide-in-from-bottom-4 duration-500">
                            <div className="w-28 h-28 bg-white rounded-3xl flex items-center justify-center shadow-xl shadow-slate-200/50 border border-slate-100 !mb-8 p-4">
                                <img src={logo} alt="Daily Grades Logo" className="w-full h-full object-contain" />
                            </div>
                            <h1 className="text-3xl !font-extrabold text-slate-800 !mb-3">Daily Grades Offline</h1>
                            <p className="text-base text-slate-500 max-w-sm !mb-10 leading-relaxed">
                                Your secure, fully offline school management system. Fast, reliable, and entirely local.
                            </p>
                            <Button
                                size="lg"
                                className="w-full max-w-[280px] h-12 !bg-indigo-600 hover:!bg-indigo-700 !text-white shadow-lg shadow-indigo-600/25 !border-transparent !font-semibold text-base transition-all hover:scale-[1.02]"
                                onClick={handleNext}
                                rightIcon={<ArrowRight size={18} />}
                            >
                                Let{"'"}s Get Started
                            </Button>
                        </div>
                    )}

                    {/* STEP 2: ADMIN SETUP */}
                    {step === 2 && (
                        <div className="flex flex-col h-full justify-center animate-in fade-in slide-in-from-right-8 duration-500">
                            <h3 className="text-xl !font-bold text-slate-800 !mb-6 flex items-center gap-2.5">
                                <div className="p-2 bg-indigo-50 rounded-lg text-indigo-600">
                                    <User size={20} />
                                </div>
                                Administrator Profile
                            </h3>
                            <div className="flex flex-col gap-5">
                                <Input
                                    label="Admin Full Name"
                                    required
                                    value={adminForm.userName}
                                    onChange={(e) => setAdminForm(prev => ({ ...prev, userName: e.target.value }))}
                                    leftIcon={<User size={16} className="text-slate-400" />}
                                />
                                <Input
                                    label="Admin Email"
                                    type="email"
                                    required
                                    value={adminForm.email}
                                    onChange={(e) => setAdminForm(prev => ({ ...prev, email: e.target.value }))}
                                    leftIcon={<Mail size={16} className="text-slate-400" />}
                                />
                                <div className="grid grid-cols-2 gap-4">
                                    <Input
                                        label="Password"
                                        type="password"
                                        required
                                        value={adminForm.password}
                                        onChange={(e) => setAdminForm(prev => ({ ...prev, password: e.target.value }))}
                                        leftIcon={<Lock size={16} className="text-slate-400" />}
                                    />
                                    <Input
                                        label="Confirm Password"
                                        type="password"
                                        required
                                        value={adminForm.confirmPassword}
                                        onChange={(e) => setAdminForm(prev => ({ ...prev, confirmPassword: e.target.value }))}
                                        leftIcon={<Lock size={16} className="text-slate-400" />}
                                    />
                                </div>
                            </div>

                            <div className="!mt-10 flex gap-3">
                                <Button variant="outline" onClick={handleBack} className="w-24 h-11 !border-slate-200 hover:!bg-slate-50 !font-semibold">Back</Button>
                                <Button
                                    variant="primary"
                                    onClick={handleNext}
                                    className="flex-1 h-11 !bg-indigo-600 hover:!bg-indigo-700 !text-white shadow-md shadow-indigo-600/20 !border-transparent !font-semibold"
                                    rightIcon={<ArrowRight size={16} />}
                                >
                                    Continue to School Setup
                                </Button>
                            </div>
                        </div>
                    )}

                    {/* STEP 3: SCHOOL SETUP */}
                    {step === 3 && (
                        <div className="flex flex-col h-full justify-center animate-in fade-in slide-in-from-right-8 duration-500">
                            <h3 className="text-xl !font-bold text-slate-800 !mb-6 flex items-center gap-2.5">
                                <div className="p-2 bg-indigo-50 rounded-lg text-indigo-600">
                                    <Building2 size={20} />
                                </div>
                                Institution Details
                            </h3>
                            <div className="flex flex-col gap-5">
                                <Input
                                    label="School Name"
                                    required
                                    value={schoolForm.name}
                                    onChange={(e) => setSchoolForm(prev => ({ ...prev, name: e.target.value }))}
                                    leftIcon={<Building2 size={16} className="text-slate-400" />}
                                />
                                <div className="grid grid-cols-2 gap-4">
                                    <Input
                                        label="Phone Number"
                                        value={schoolForm.phoneNo}
                                        // onChange={(e) => setSchoolForm(prev => ({ ...prev, phoneNo: e.target.value }))}
                                        onChange={(e) => {
                                            const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 10)
                                            setSchoolForm(prev => ({ ...prev, phoneNo: digitsOnly }))
                                        }}
                                        leftIcon={<Phone size={16}
                                        className="text-slate-400"
                                        />}

                                    />
                                    <div className="flex flex-col gap-1.5">
                                        <SearchSelect
                                            label="Current Academic Year"
                                            options={academicYearOptions}
                                            value={schoolForm.currentAcademicYear || null}
                                            onChange={(opt) => setSchoolForm(prev => ({ ...prev, currentAcademicYear: String(opt.value) }))}
                                            onClear={() => setSchoolForm(prev => ({ ...prev, currentAcademicYear: '' }))}
                                        />
                                    </div>
                                </div>
                                <Input
                                    label="Address"
                                    value={schoolForm.address}
                                    onChange={(e) => setSchoolForm(prev => ({ ...prev, address: e.target.value }))}
                                    leftIcon={<MapPin size={16} className="text-slate-400" />}
                                />
                            </div>

                            <div className="!mt-10 flex gap-3">
                                <Button variant="outline" onClick={handleBack} className="w-24 h-11 !border-slate-200 hover:!bg-slate-50 !font-semibold" disabled={isSubmitting}>Back</Button>
                                <Button
                                    variant="primary"
                                    onClick={handleSubmit}
                                    className="flex-1 h-11 !bg-indigo-600 hover:!bg-indigo-700 !text-white shadow-md shadow-indigo-600/20 !border-transparent !font-semibold"
                                    isLoading={isSubmitting}
                                    leftIcon={!isSubmitting ? <CheckCircle size={16} /> : undefined}
                                >
                                    Complete Setup
                                </Button>
                            </div>
                        </div>
                    )}

                </div>
            </div>
        </div>
    )
}