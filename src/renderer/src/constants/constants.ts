// src/renderer/src/config/navConfig.ts
import { School, GraduationCap, Layers, ClipboardPlus, Users, Coins, SlidersHorizontal, ContactRound, ReceiptText, BookOpen, UserCircle, Map, Bus, PieChart } from 'lucide-react'
import type { MenuItem } from '../types/nav.types'
import { UserRole } from '@renderer/state/authStore';


export type ValidUserRole = Exclude<UserRole, null>;

export const AUTH_CHECK_ROLES: ValidUserRole[] = [
    "correspondent",
    "teacher",
    "principal",
    "accountant",
    "administrator",
    "viceprincipal"
];


export const NAV_ITEMS: MenuItem[] = [
    { name: 'School', path: '/school', icon: School },
    { name: 'Admissions', path: '/admission', icon: ClipboardPlus },
    { name: 'Classes', path: '/classes', icon: GraduationCap },
    { name: 'Sections', path: '/sections', icon: Layers },
    { name: 'Students', path: '/students', icon: GraduationCap },
    { name: 'Student Records', path: '/student-record', icon: ContactRound },
    // { name: 'Fee Structure Config', path: '/feestructure-config', icon: SlidersHorizontal },
    // { name: 'Fee Structure', path: '/feestructure', icon: Coins },

    {
        name: 'Fee Management',
        icon: Coins,
        subMenu: [
            { name: 'Fee Structure Config', path: '/feestructure-config', icon: SlidersHorizontal },
            { name: 'Fee Structure', path: '/feestructure', icon: Coins },
        ]
    },

     {
        name: 'Report',
        icon: PieChart,
        subMenu: [
            { name: 'Dashboard', path: '/dashboard', icon: PieChart },
            { name: 'Report', path: '/fee-collection-report', icon: ReceiptText },
        ]
    },
    { name: 'Finance Ledger', path: '/finance-ledger', icon: BookOpen },
    { name: 'Profile', path: '/user-profile', icon: UserCircle },
    { name: 'User', path: '/users', icon: Users },
    {
        name: 'Transport',
        icon: Bus,
        subMenu: [
            { name: 'Bus', path: '/bus', icon: Bus },
            { name: 'Bus Route', path: '/bus-routes', icon: Map }
        ]
    },
    { name: 'Expense', path: '/expense', icon: ReceiptText },


   







    // Add Sections, Students, etc. here as they're built —
    // e.g. { name: 'Students', path: '/students', icon: Users, subMenu: [...] }
]



export const AVAILABLE_MODULES = [
    { label: 'Marks', value: 'marks' },
    { label: 'Homework', value: 'homework' },
    { label: 'Club', value: 'club' },
    { label: 'Announcement', value: 'announcement' },
    { label: 'Timetable', value: 'timetable' },
    { label: 'Attendance', value: 'attendance' }
];