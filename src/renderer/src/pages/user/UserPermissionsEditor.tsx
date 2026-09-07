import { useState, useEffect, useCallback, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
    ArrowLeft, Shield, Loader2, Users, LayoutGrid,
    UserCircle, FileText, Wallet, Settings, BookOpen,
    UserPlus, ShieldCheck, Box, Check,
    Building2,
    Route,
    Bus,
    ReceiptText
} from 'lucide-react'

import { Button } from '@renderer/shared/ui/Button'
import { toast } from '@renderer/shared/ui/ToastContext'

// --- 1. Strict Types & Constants ---
export const PERMISSION_MODULES = [
    "school",
    "classes",
    "sections",
    "studentMain",
    "studentRecord",
    "feeCollection",
    "feeStructureConfig",
    "financeLedger",
    "admission",
    "admissionBook",
    "billBook",
    "users",
    "bus",
    "busRoute",
    "expense"
] as const

export type PermissionModule = (typeof PERMISSION_MODULES)[number]

export interface ModulePermission {
    create: boolean
    update: boolean
    delete: boolean
    get: boolean
}

export type PermissionsMap = Record<PermissionModule, ModulePermission>

const formatModuleName = (str: string) => {
    const result = str.replace(/([A-Z])/g, ' $1')
    return result.charAt(0).toUpperCase() + result.slice(1)
}

const formatActionName = (action: string) => {
    if (action === 'get') return 'List / View'
    if (action === 'update') return 'Edit'
    return action.charAt(0).toUpperCase() + action.slice(1)
}

const getModuleIcon = (mod: string) => {
    switch (mod) {
        case 'school':return <Building2 size={16} />
        case 'classes': return <Users size={16} />
        case 'sections': return <LayoutGrid size={16} />
        case 'studentMain': return <UserCircle size={16} />
        case 'studentRecord': return <FileText size={16} />
        case 'feeCollection': return <Wallet size={16} />
        case 'feeStructureConfig': return <Settings size={16} />
        case 'financeLedger': return <BookOpen size={16} />
        case 'admission': return <UserPlus size={16} />
        case 'billBook': return <ReceiptText size={16} />
        case 'users': return <ShieldCheck size={16} />
        case 'bus': return <Bus size={16} />
        case 'busRoute': return <Route size={16} />
        default: return <Box size={16} />
    }
}

const generateEmptyPermissions = (): PermissionsMap => {
    const map: any = {}
    PERMISSION_MODULES.forEach(mod => {
        map[mod] = { create: false, update: false, delete: false, get: false }
    })
    return map
}

// --- 2. Main Component ---
export default function UserPermissionsEditor() {
    const { userId } = useParams<{ userId: string }>()
    const navigate = useNavigate()

    const [userName, setUserName] = useState<string>('')
    const [permissions, setPermissions] = useState<PermissionsMap>(generateEmptyPermissions())

    const [isLoading, setIsLoading] = useState(true)
    const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')
    const isFirstRender = useRef(true)

    // Fetch user and existing permissions
    const fetchUser = useCallback(async () => {
        if (!userId) return
        try {
            const res = await window.api.user.getById(userId)
            if (res) {
                setUserName(res.userName)
                setPermissions({ ...generateEmptyPermissions(), ...(res.permissions || {}) })

                // Allow state to settle before enabling auto-save observer
                setTimeout(() => { isFirstRender.current = false }, 200)
            } else {
                toast.error('User not found')
                navigate(-1)
            }
        } catch (_error) {
            toast.error('Failed to load user permissions')
        } finally {
            setIsLoading(false)
        }
    }, [userId, navigate])

    useEffect(() => {
        fetchUser()
    }, [fetchUser])

    // --- Auto-Save Effect (Debounced) ---
    useEffect(() => {
        if (isFirstRender.current) return;

        setSaveStatus('saving')
        const debounceTimer = setTimeout(async () => {
            if (!userId) return
            try {
                const res = await window.api.user.updatePermissions(userId, permissions)
                if (res.ok) {
                    setSaveStatus('saved')
                    // Clear the 'saved' text after 2 seconds
                    setTimeout(() => setSaveStatus('idle'), 2000)
                } else {
                    throw new Error(res.message)
                }
            } catch (error: any) {
                toast.error(error.message || 'Failed to auto-save permissions')
                setSaveStatus('error')
            }
        }, 800) // Waits 800ms after the last click to save

        return () => clearTimeout(debounceTimer)
    }, [permissions, userId])

    // --- Handlers ---
    const handleToggle = (mod: PermissionModule, action: keyof ModulePermission) => {
        setPermissions(prev => ({
            ...prev,
            [mod]: {
                ...prev[mod],
                [action]: !prev[mod][action]
            }
        }))
    }

    const handleToggleAllForModule = (mod: PermissionModule, currentState: boolean) => {
        setPermissions(prev => ({
            ...prev,
            [mod]: {
                create: !currentState,
                update: !currentState,
                delete: !currentState,
                get: !currentState
            }
        }))
    }

    const handleGlobalSelectAll = () => {
        const newPerms = {} as PermissionsMap
        PERMISSION_MODULES.forEach(mod => {
            newPerms[mod] = { create: true, update: true, delete: true, get: true }
        })
        setPermissions(newPerms)
    }

    const handleGlobalClearAll = () => {
        setPermissions(generateEmptyPermissions())
    }

    // --- Loading State ---
    if (isLoading) {
        return (
            <div className="w-full h-full flex flex-col items-center justify-center bg-surface text-muted gap-4">
                <Loader2 className="animate-spin text-primary" size={32} />
                <p className="text-sm !font-bold tracking-wider uppercase animate-pulse">Loading Permissions...</p>
            </div>
        )
    }

    return (
        <div className="w-full h-full flex flex-col bg-surface overflow-hidden">

            {/* --- HEADER --- */}
            <header className="shrink-0 px-6 py-4 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between bg-surface shadow-sm z-10 gap-4">
                <div className="flex items-center gap-4">
                    <button
                        onClick={() => navigate(-1)}
                        className="w-8 h-8 cursor-pointer flex items-center justify-center rounded-full bg-background border border-border text-muted hover:text-primary hover:border-primary/40 transition-colors"
                    >
                        <ArrowLeft size={16} />
                    </button>
                    <div>
                        <h1 className="text-xl !!font-bold text-heading flex items-center gap-2">
                            <Shield className="text-primary" size={20} />
                            Permission Management
                        </h1>
                        <p className="text-sm text-muted mt-0.5">Editing access rights for <span className="!font-bold text-primary">{userName}</span></p>
                    </div>
                </div>

                <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2 border-r border-border pr-4">
                        <span className="text-[10px] !font-bold text-muted uppercase tracking-wider">Global:</span>
                        <Button variant="outline" size="sm" onClick={handleGlobalSelectAll} className="h-8 text-xs bg-background">
                            Select All
                        </Button>
                        <Button variant="outline" size="sm" onClick={handleGlobalClearAll} className="h-8 text-xs bg-background">
                            Clear All
                        </Button>
                    </div>

                    {/* Auto-Save Status Indicator */}
                    <div className="flex items-center justify-end min-w-[80px]">
                        {saveStatus === 'saving' && (
                            <span className="text-xs !font-bold text-muted uppercase tracking-wider flex items-center gap-1.5">
                                <Loader2 size={14} className="animate-spin" /> Saving...
                            </span>
                        )}
                        {saveStatus === 'saved' && (
                            <span className="text-xs !font-bold text-success uppercase tracking-wider flex items-center gap-1.5 animate-in fade-in zoom-in duration-300">
                                <Check size={14} className="stroke-[3]" /> Saved
                            </span>
                        )}
                        {saveStatus === 'error' && (
                            <span className="text-xs !font-bold text-danger uppercase tracking-wider">
                                Error
                            </span>
                        )}
                    </div>
                </div>
            </header>

            {/* --- MAIN GRID --- */}
            <div className="flex-1 overflow-y-auto custom-scrollbar p-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6 max-w-full">

                    {PERMISSION_MODULES.map((mod) => {
                        const modPerms = permissions[mod]
                        const isAllChecked = modPerms.create && modPerms.update && modPerms.delete && modPerms.get

                        return (
                            <div key={mod} className="bg-surface border border-border rounded-xl shadow-sm flex flex-col transition-all hover:border-primary/30 hover:shadow-md">

                                {/* Card Header */}
                                <div className="flex items-center justify-between p-4 border-b border-border rounded-t-xl">
                                    <div className="flex items-center gap-2.5">
                                        <div className="text-primary p-1.5 rounded-md">
                                            {getModuleIcon(mod)}
                                        </div>
                                        <span className="!font-bold text-sm text-heading">{formatModuleName(mod)}</span>
                                    </div>
                                    <label className="relative flex items-center cursor-pointer" title="Toggle entire module">
                                        <input
                                            type="checkbox"
                                            className="peer sr-only"
                                            checked={isAllChecked}
                                            onChange={() => handleToggleAllForModule(mod, isAllChecked)}
                                        />
                                        <div className="w-4 h-4 rounded border border-border bg-surface peer-checked:bg-primary peer-checked:border-primary flex items-center justify-center transition-colors">
                                            {isAllChecked && <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>}
                                        </div>
                                    </label>
                                </div>

                                {/* Card Body (Action Toggles) */}
                                <div className="p-4 flex flex-col gap-4 bg-surface rounded-b-xl">
                                    {(['get', 'create', 'update', 'delete'] as const).map((action) => (
                                        <div key={action} className="flex items-center justify-between group">
                                            <span className="text-xs !font-semibold text-muted group-hover:text-heading transition-colors">
                                                {formatActionName(action)}
                                            </span>

                                            {/* Custom Toggle Switch */}
                                            <label className="relative inline-flex items-center cursor-pointer">
                                                <input
                                                    type="checkbox"
                                                    className="sr-only peer"
                                                    checked={modPerms[action]}
                                                    onChange={() => handleToggle(mod, action)}
                                                />
                                                <div className="w-8 h-4.5 bg-surface-raised border border-border peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-3.5 peer-checked:bg-primary peer-checked:border-primary after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border after:border-border after:rounded-full after:h-3.5 after:w-3.5 after:transition-all shadow-inner"></div>
                                            </label>
                                        </div>
                                    ))}
                                </div>

                            </div>
                        )
                    })}
                </div>
            </div>
        </div>
    )
}