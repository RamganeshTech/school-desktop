// src/renderer/src/components/layout/Sidebar.tsx
import { JSX, useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { ChevronDown, ChevronsLeft, ChevronsRight, LogOut, Building2 } from 'lucide-react'
import { cn } from '../../lib/cn'
import { toast } from '../../shared/ui/ToastContext'
import type { SchoolOutput } from '../../types/school.types'
import { NAV_ITEMS } from '@renderer/constants/constants'
import { authStore } from '@renderer/state/authStore'

export function Sidebar(): JSX.Element {
    const location = useLocation()
    const navigate = useNavigate()

    const [isHovered, setIsHovered] = useState(false)
    const [isPinned, setIsPinned] = useState(false)
    const [openSubMenus, setOpenSubMenus] = useState<Record<string, boolean>>({})
    const [school, setSchool] = useState<SchoolOutput | null>(null)

    const isExpanded = isPinned || isHovered

    useEffect(() => {
        window.api.school.getCurrent().then(setSchool).catch(() => setSchool(null))
    }, [])

    // Auto-open any submenu whose child route is currently active
    //   useEffect(() => {
    //     const activeSubMenus: Record<string, boolean> = {}
    //     NAV_ITEMS.forEach((item) => {
    //       if (
    //         item.subMenu?.some(
    //           (sub) => location.pathname === sub.path || location.pathname.startsWith(`${sub.path}/`)
    //         )
    //       ) {
    //         activeSubMenus[item.name] = true
    //       }
    //     })
    //     setOpenSubMenus((prev) => ({ ...prev, ...activeSubMenus }))
    //   }, [location.pathname])

    const isSubRouteActive = (item: (typeof NAV_ITEMS)[number]): boolean => {
        return Boolean(
            item.subMenu?.some(
                (sub) => location.pathname === sub.path || location.pathname.startsWith(`${sub.path}/`)
            )
        )
    }

    const toggleSubMenu = (item: (typeof NAV_ITEMS)[number]): void => {
        const isCurrentlyOpen = openSubMenus[item.name] ?? isSubRouteActive(item)
        setOpenSubMenus((prev) => ({ ...prev, [item.name]: !isCurrentlyOpen }))
    }

    const handleLogout = async (): Promise<void> => {
        const token = authStore.getToken()
        if (token) {
            await window.api.auth.logout(token)
        }
        authStore.clearSession()
        toast.success('Logged out')
        navigate('/login')
    }

    return (
        <aside
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            className={cn(
                'h-full bg-sidebar border-r border-border transition-all duration-300 ease-in-out flex flex-col shrink-0',
                isExpanded ? 'w-56' : 'w-16'
            )}
        >
            {/* Header — school identity */}
            <div className="h-14 flex items-center px-3 border-b border-border shrink-0">
                <div className="flex items-center gap-3 overflow-hidden w-full">
                    <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center shrink-0 overflow-hidden">
                        {school?.logo?.url ? (
                            <img src={school.logo.url} alt={school.name} className="w-full h-full object-cover" />
                        ) : (
                            <Building2 size={16} className="text-inverse" aria-hidden="true" />
                        )}
                    </div>
                    <span
                        className={cn(
                            '!font-semibold text-heading text-sm truncate transition-all duration-300 overflow-hidden',
                            isExpanded ? 'opacity-100 max-w-[160px]' : 'opacity-0 max-w-0'
                        )}
                    >
                        {school?.name ?? 'DailyGrades Offline'}
                    </span>
                </div>
            </div>

            {/* Main navigation */}
            {/* <nav className="flex-1 overflow-y-auto px-2 py-4 space-y-1 show-scrollbar"> */}
            <nav className="flex-1 overflow-y-auto px-2 py-4 flex flex-col gap-0.5 show-scrollbar">
                {NAV_ITEMS.map((item) => {
                    const isParentActive =
                        location.pathname === item.path || location.pathname.startsWith(`${item.path}/`)
                    const hasSubMenu = !!item.subMenu?.length
                    // const isSubMenuOpen = openSubMenus[item.name]
                    const isSubMenuOpen = openSubMenus[item.name] ?? isSubRouteActive(item)
                    const Icon = item.icon

                    return (
                        <div key={item.name} className="flex flex-col">
                            <button
                                type="button"
                                onClick={() => (hasSubMenu ? toggleSubMenu(item) : navigate(item.path!))}
                                className={cn(
                                    'w-full cursor-pointer flex items-center justify-between px-3 py-2.5 rounded-lg transition-colors group',
                                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring/30',
                                    isParentActive
                                        ? 'bg-primary text-inverse'
                                        : 'text-muted hover:bg-primary-soft hover:text-primary'
                                )}
                            >
                                <div className={cn('flex items-center overflow-hidden', isExpanded && 'gap-3')}>
                                    <Icon
                                        size={18}
                                        className={cn('shrink-0', isParentActive ? 'text-inverse' : 'group-hover:text-primary')}
                                        aria-hidden="true"
                                    />
                                    <span
                                        className={cn(
                                            '!font-medium text-sm whitespace-nowrap overflow-hidden transition-all duration-300',
                                            isExpanded ? 'opacity-100' : 'opacity-0 max-w-0'
                                        )}
                                    >
                                        {item.name}
                                    </span>
                                </div>
                                {hasSubMenu && isExpanded && (
                                    <ChevronDown
                                        size={14}
                                        className={cn('shrink-0 transition-transform duration-300', isSubMenuOpen && 'rotate-180')}
                                        aria-hidden="true"
                                    />
                                )}
                            </button>

                            {hasSubMenu && isExpanded && (
                                <div
                                    className={cn(
                                        'grid transition-all duration-300 ease-in-out',
                                        isSubMenuOpen ? 'grid-rows-[1fr] opacity-100 mt-1' : 'grid-rows-[0fr] opacity-0'
                                    )}
                                >
                                    <div className="overflow-hidden">
                                        <div className="!ml-4 !pl-4 border-l border-border flex flex-col gap-1 py-1">
                                            {item.subMenu?.map((sub) => {
                                                const isChildActive =
                                                    location.pathname === sub.path || location.pathname.startsWith(`${sub.path}/`)
                                                const SubIcon = sub.icon
                                                return (
                                                    <button
                                                        key={sub.path}
                                                        type="button"
                                                        onClick={() => navigate(sub.path)}
                                                        className={cn(
                                                            'flex items-center gap-2 text-left px-2 py-1.5 rounded-md text-sm cursor-pointer transition-colors',
                                                            isChildActive
                                                                ? 'text-primary bg-primary-chip'
                                                                : 'text-muted hover:text-heading hover:bg-surface-hover'
                                                        )}
                                                    >
                                                        <SubIcon size={15} className="shrink-0 !font-medium" aria-hidden="true" />
                                                        <span className="truncate !font-medium">{sub.name}</span>
                                                    </button>
                                                )
                                            })}
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    )
                })}
            </nav>

            {/* Footer — pin toggle + logout */}
            <div
                className={cn(
                    'p-2 border-t border-border shrink-0 flex items-center transition-all duration-300',
                    isExpanded ? 'flex-row justify-between gap-2' : 'flex-col gap-2'
                )}
            >
                <button
                    type="button"
                    onClick={() => setIsPinned((prev) => !prev)}
                    aria-label={isPinned ? 'Collapse sidebar' : 'Pin sidebar open'}
                    className="flex items-center justify-center p-2.5 rounded-lg text-muted hover:bg-primary-soft hover:text-primary transition-colors shrink-0"
                >
                    {isPinned ? <ChevronsLeft size={18} /> : <ChevronsRight size={18} />}
                </button>

                <button
                    type="button"
                    onClick={handleLogout}
                    aria-label="Logout"
                    className={cn(
                        'flex items-center gap-2 p-2.5 rounded-lg text-danger hover:bg-danger-soft transition-colors',
                        isExpanded ? 'flex-1' : 'w-full justify-center'
                    )}
                >
                    <LogOut size={18} className="shrink-0" aria-hidden="true" />
                    <span
                        className={cn(
                            'text-sm !font-medium whitespace-nowrap overflow-hidden transition-all duration-300',
                            isExpanded ? 'opacity-100 max-w-[100px]' : 'opacity-0 max-w-0'
                        )}
                    >
                        Logout
                    </span>
                </button>
            </div>
        </aside>
    )
}