import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
    Loader2, UserCheck, Pen, User, Camera, Mail, Phone,
    School, Building2, MapPin, GraduationCap, Presentation,
    BookOpen, X, Briefcase, FileText, FolderOpen, Calendar,
    Building
} from 'lucide-react';

import { Input } from '../../shared/ui/Input';
import { Button } from '../../shared/ui/Button';
import { toast } from '../../shared/ui/ToastContext';
import { authStore } from '@renderer/state/authStore';
import { EMPLOYEE_PROFILE_TABS, EmployeeProfileTabType, UserProfileComponents } from './user_components/UserProfileComponentsGroup';

// --- Types ---
interface UploadedFile {
    url?: string;
    path?: string;
}

interface PopulatedEntity {
    _id: string;
    name: string;
}

interface Student {
    _id: string;
    studentName: string;
    studentImage?: UploadedFile;
    currentClassId?: PopulatedEntity | string;
    currentSectionId?: PopulatedEntity | string;
}

// Helper to map string identifiers from constants to Lucide icons
export const renderTabIcon = (iconClass: string) => {
    switch (iconClass) {
        case 'fas fa-briefcase': return <Briefcase size={15} className="mr-2 shrink-0" />;
        case 'fas fa-address-card': return <UserCheck size={15} className="mr-2 shrink-0" />;
        case 'fas fa-building-columns': return <Building size={15} className="mr-2 shrink-0" />;
        case 'fas fa-graduation-cap': return <GraduationCap size={15} className="mr-2 shrink-0" />;
        case 'fas fa-file-invoice-dollar': return <FileText size={15} className="mr-2 shrink-0" />;
        case 'fas fa-folder-open': return <FolderOpen size={15} className="mr-2 shrink-0" />;
        case 'fas fa-user': return <User size={15} className="mr-2 shrink-0" />;
        default: return <User size={15} className="mr-2 shrink-0" />;
    }
};

export default function UserProfile() {
    // --- Auth & Core State ---
    const authUser = authStore.getUser();
    const _id = authUser?._id;
    const role = authUser?.role;

    const [currentSchool, setCurrentSchool] = useState<any>(null);
    const [user, setUser] = useState<any>(null);
    const [validProfile, setValidProfile] = useState<any>(null);

    // --- UI State ---
    const [isLoading, setIsLoading] = useState(true);
    const [isEditing, setIsEditing] = useState(false);
    const [activeTab, setActiveTab] = useState<EmployeeProfileTabType>('profile');
    const [showAssignments, setShowAssignments] = useState(true);
    const [isImageModalOpen, setIsImageModalOpen] = useState(false);

    // --- Action States ---
    const [isSaving, setIsSaving] = useState(false);
    const [isUploadingImage, setIsUploadingImage] = useState(false);

    const [formData, setFormData] = useState({
        userName: '',
        email: '',
        phoneNo: ''
    });

    const fileInputRef = useRef<HTMLInputElement>(null);

    // --- Data Fetching ---
    const fetchData = useCallback(async () => {
        if (!_id) return;
        setIsLoading(true);
        try {
            const school = await window.api.school.getCurrent();
            if (school) setCurrentSchool(school);

            const userData = await window.api.user.getById(_id);
            setUser(userData);

            const profileRes = await window.api.employeeProfile.getByUserId(_id);
            setValidProfile(profileRes?.data || null);

        } catch (_error: any) {
            toast.error("Failed to load profile data.");
        } finally {
            setIsLoading(false);
        }
    }, [_id]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    useEffect(() => {
        if (user) {
            setFormData({
                userName: user.userName || '',
                email: user.email || '',
                phoneNo: user.phoneNo || ''
            });
        }
    }, [user, isEditing]);

    // --- Handlers ---
    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, id, value } = e.target;
        const targetKey = name || id;
        if (!targetKey) return;

        if (targetKey === 'phoneNo') {
            // Allow only numbers and cap at 10 digits
            const numericOnly = value.replace(/\D/g, '').slice(0, 10);
            setFormData(prev => ({ ...prev, [targetKey]: numericOnly }));
            return;
        }

        setFormData(prev => ({ ...prev, [targetKey]: value }));
    };

    const handleSaveProfile = async () => {
        if (!_id) return;

        // Validate that phone number is exactly 10 digits
        if (formData.phoneNo && formData.phoneNo.length !== 10) {
            toast.error("Phone number must be exactly 10 digits.");
            return;
        }

        setIsSaving(true);
        try {
            await window.api.user.update(_id, formData);
            setIsEditing(false);
            toast.success("Updated Successfully!");
            await fetchData();
        } catch (error: any) {
            toast.error(error.message || "Failed to update profile");
        } finally {
            setIsSaving(false);
        }
    };

    const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file || !_id) return;

        if (!file.type.startsWith('image/')) {
            toast.error("Please select a valid image file (JPG, PNG, etc.)");
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            toast.error("Image size should be less than 5MB");
            return;
        }

        setIsUploadingImage(true);
        try {
            const arrayBuffer = await file.arrayBuffer();
            const fileData = {
                path: (file as any).path || '',
                fileBuffer: Array.from(new Uint8Array(arrayBuffer)),
                originalName: file.name,
                mimeType: file.type
            };

            const res = await window.api.user.updateProfileImage(_id, fileData);
            if (res.ok) {
                toast.success("Profile picture updated successfully!");
                await fetchData();
            } else {
                throw new Error(res.message);
            }
        } catch (error: any) {
            toast.error(error.message || "Failed to update profile picture");
        } finally {
            setIsUploadingImage(false);
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    };


    // console.log("valie profile", validProfile)

    // --- Render Guards & Constants ---
    if (isLoading) {
        return (
            <div className="flex flex-col items-center justify-center h-full gap-4 p-8">
                <Loader2 className="animate-spin text-primary opacity-50" size={40} />
                <p className="text-sm !font-semibold text-muted">Loading...</p>
            </div>
        );
    }

    if (!user) {
        return <div className="p-4 text-danger !font-bold text-center">Failed to load profile.</div>;
    }

    const hasProfile = !!validProfile && Object.keys(validProfile || {}).length > 0;
    const isParent = role === 'parent';
    const isTeacher = role === 'teacher';
    const hasAssignments = user?.assignments && user?.assignments?.length > 0;

    const students: Student[] = Array.isArray(user?.studentId)
        ? user?.studentId
        : user?.studentId ? [user?.studentId] : [];

    return (
        <div className="w-full h-full max-w-full mx-auto overflow-y-auto custom-scrollbar flex flex-col gap-6 p-4 sm:p-6 bg-background">

            {/* Header Section */}
            <div className="flex items-start sm:items-center gap-4 pb-4 border-b border-border shrink-0">
                <UserAvatar
                    userName={user?.userName || 'User'}
                    size="lg"
                    navigateTo="#"
                    imageUrl={user?.profileImage?.url}
                />
                <div className="min-w-0 flex-1">
                    <h1 className="text-xl sm:text-2xl !font-bold text-foreground truncate">
                        User Profile
                    </h1>
                    <p className="text-sm text-muted mt-1">
                        Manage your personal details, view your school, and check assignments.
                    </p>
                </div>
            </div>

            {/* Tabs Navigation */}
            {!isParent && (
                <div className="border-b border-border mb-2 overflow-x-auto custom-scrollbar shrink-0">
                    <div className="flex items-center gap-6 w-max min-w-full px-1">
                        <button
                            onClick={() => setActiveTab('profile')}
                            className={`cursor-pointer pb-3 text-sm !font-semibold flex items-center transition-colors border-b-2 ${activeTab === 'profile'
                                ? 'border-primary text-primary'
                                : 'border-transparent text-muted hover:text-foreground'
                                }`}
                        >
                            <User size={15} className="mr-2 shrink-0" /> Profile
                        </button>
                        {EMPLOYEE_PROFILE_TABS.map((tab) => (
                            <button
                                key={tab.key}
                                onClick={() => setActiveTab(tab.key)}
                                className={`cursor-pointer   pb-3 text-sm !font-semibold flex items-center gap-2  transition-colors border-b-2 ${activeTab === tab.key
                                    ? 'border-primary text-primary'
                                    : 'border-transparent text-muted hover:text-foreground'
                                    }`}
                            >
                                {renderTabIcon(tab.icon)} {tab.label}
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {/* Main Content Area */}
            <div className="flex-1 pb-10">
                {activeTab === 'profile' && (
                    <div className="flex flex-col gap-6">
                        {/* Profile & School Overview Grid */}
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

                            {/* 1. Basic User Info Card */}
                            <div className="lg:col-span-4 bg-surface border border-border rounded-2xl p-6 shadow-sm flex flex-col items-center text-center relative">
                                {!isEditing && (
                                    <button
                                        onClick={() => setIsEditing(true)}
                                        className="absolute cursor-pointer top-4 right-4 w-9 h-9 rounded-full bg-surface hover:bg-primary-soft text-muted hover:text-primary transition-colors flex items-center justify-center border border-border shadow-sm"
                                        title="Edit Profile"
                                    >
                                        <Pen size={14} />
                                    </button>
                                )}

                                <div className="flex flex-col items-center gap-4 w-full mb-6">
                                    <div className="relative">
                                        <div
                                            className="w-24 h-24 rounded-full bg-surface-raised text-primary flex items-center justify-center shadow-sm overflow-hidden border-2 border-border relative"
                                            onClick={() => {
                                                if (user?.profileImage?.url && !isUploadingImage) setIsImageModalOpen(true);
                                            }}
                                            title={user?.profileImage?.url ? "Click to view full image" : ""}
                                        >
                                            {user?.profileImage?.url ? (
                                                <img
                                                    src={user.profileImage.url}
                                                    alt="Profile"
                                                    className="w-full h-full object-cover cursor-pointer hover:opacity-80 transition-opacity"
                                                />
                                            ) : (
                                                <User size={44} className="text-muted" />
                                            )}

                                            {isUploadingImage && (
                                                <div className="absolute inset-0 bg-background/60 backdrop-blur-[2px] flex items-center justify-center">
                                                    <Loader2 className="animate-spin text-primary" size={24} />
                                                </div>
                                            )}
                                        </div>

                                        <button
                                            onClick={() => fileInputRef.current?.click()}
                                            disabled={isUploadingImage}
                                            className="absolute -bottom-2 right-0 bg-surface border border-border shadow-md rounded-full px-2.5 py-1 flex items-center gap-1.5 text-[11px] !font-bold text-muted hover:text-primary transition-colors cursor-pointer disabled:opacity-50"
                                            title="Change Picture"
                                        >
                                            <Camera size={12} /> Edit
                                        </button>
                                    </div>

                                    <input
                                        type="file"
                                        ref={fileInputRef}
                                        className="hidden"
                                        accept="image/jpeg, image/png, image/webp"
                                        onChange={handleImageUpload}
                                    />

                                    <div className="flex flex-col items-center gap-1.5 w-full">
                                        <h2 className="text-xl !font-bold text-foreground truncate w-full">
                                            {user?.userName || 'User'}
                                        </h2>
                                        <span className="px-3 py-0.5 bg-primary-soft text-primary text-[10px] !font-bold rounded-md uppercase tracking-wider border border-primary/20">
                                            {user?.role || 'Role'}
                                        </span>
                                    </div>
                                </div>

                                {!isEditing ? (
                                    <div className="w-full flex flex-col gap-3 pt-4 border-t border-border">
                                        <div className="flex items-center gap-3 text-muted text-sm bg-background p-3 rounded-xl border border-border">
                                            <Mail size={16} className="text-primary shrink-0" />
                                            <span className="text-foreground truncate !font-medium">{user.email || 'N/A'}</span>
                                        </div>
                                        <div className="flex items-center gap-3 text-muted text-sm bg-background p-3 rounded-xl border border-border">
                                            <Phone size={16} className="text-primary shrink-0" />
                                            <span className="text-foreground !font-medium">{user.phoneNo || 'N/A'}</span>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="w-full flex flex-col gap-4 pt-4 border-t border-border">
                                        <Input
                                            id="userName"
                                            label="Full Name"
                                            name="userName"
                                            leftIcon={<User size={16} />}
                                            value={formData.userName}
                                            onChange={handleInputChange}
                                            disabled={isSaving}
                                        />
                                        <Input
                                            id="email"
                                            type="email"
                                            name="email"
                                            label="Email Address"
                                            leftIcon={<Mail size={16} />}
                                            value={formData.email}
                                            onChange={handleInputChange}
                                            disabled={isSaving}
                                        />
                                        <Input
                                            id="phoneNo"
                                            type="tel"
                                            name="phoneNo"
                                            label="Phone Number"
                                            leftIcon={<Phone size={16} />}
                                            value={formData.phoneNo}
                                            onChange={handleInputChange}
                                            disabled={isSaving}
                                        />

                                        <div className="flex items-center gap-3 mt-2">
                                            <Button
                                                variant="outline"
                                                className="flex-1"
                                                onClick={() => setIsEditing(false)}
                                                disabled={isSaving}
                                            >
                                                Cancel
                                            </Button>
                                            <Button
                                                variant="primary"
                                                className="flex-1"
                                                onClick={handleSaveProfile}
                                                isLoading={isSaving}
                                            >
                                                Save
                                            </Button>
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* 2. School Information Card */}
                            <div className="lg:col-span-8 bg-surface border border-border rounded-2xl p-6 shadow-sm flex flex-col gap-6">
                                <div className="flex items-center gap-2.5 pb-4 border-b border-border">
                                    <div className="w-8 h-8 rounded-lg bg-primary-soft text-primary flex items-center justify-center border border-primary/20">
                                        <School size={18} />
                                    </div>
                                    <h3 className="text-base !font-bold text-foreground">
                                        School Details
                                    </h3>
                                </div>

                                <div className="flex flex-col md:flex-row gap-6 items-start">
                                    {/* Logo Display */}
                                    <div className="w-28 h-28 rounded-2xl bg-surface-raised border border-border flex items-center justify-center overflow-hidden shrink-0 shadow-inner">
                                        {currentSchool?.logo?.url ? (
                                            <img
                                                src={`${currentSchool.logo.url}`}
                                                alt="School Logo"
                                                className="w-full h-full object-cover"
                                            />
                                        ) : (
                                            <Building2 size={40} className="text-muted opacity-40" />
                                        )}
                                    </div>

                                    {/* School Information Details Grid */}
                                    <div className="flex-1 flex flex-col gap-4 w-full">
                                        <div>
                                            <p className="text-[10px] !font-bold text-muted uppercase tracking-wider mb-1">Institution Name</p>
                                            <p className="!font-bold text-foreground text-lg leading-tight">
                                                {currentSchool?.name || 'N/A'}
                                            </p>
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                            <div className="bg-background p-3.5 rounded-xl border border-border flex flex-col gap-1">
                                                <div className="flex items-center gap-1.5 text-muted">
                                                    <Calendar size={13} />
                                                    <p className="text-[10px] !font-bold uppercase tracking-wider">Academic Year</p>
                                                </div>
                                                <p className="!font-semibold text-foreground text-sm">
                                                    {currentSchool?.currentAcademicYear || 'N/A'}
                                                </p>
                                            </div>

                                            <div className="bg-background p-3.5 rounded-xl border border-border flex flex-col gap-1">
                                                <div className="flex items-center gap-1.5 text-muted">
                                                    <Phone size={13} />
                                                    <p className="text-[10px] !font-bold uppercase tracking-wider">Contact Number</p>
                                                </div>
                                                <p className="!font-semibold text-foreground text-sm">
                                                    {currentSchool?.phoneNo || 'N/A'}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="bg-surface-raised p-3.5 rounded-xl border border-border flex flex-col gap-1">
                                            <div className="flex items-center gap-1.5 text-muted">
                                                <MapPin size={13} />
                                                <p className="text-[10px] !font-bold uppercase tracking-wider">Address</p>
                                            </div>
                                            <p className="text-sm !font-medium text-foreground">
                                                {currentSchool?.address || 'N/A'}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Parent's Enrolled Students Section */}
                        {isParent && students.length > 0 && (
                            <div className="bg-surface border border-border rounded-2xl p-6 shadow-sm flex flex-col gap-4">
                                <div className="flex items-center gap-2 pb-3 border-b border-border">
                                    <GraduationCap size={18} className="text-primary" />
                                    <h3 className="text-base !font-bold text-foreground">
                                        Enrolled Students
                                    </h3>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {students.map((student) => {
                                        const className = typeof student.currentClassId === 'object' ? student.currentClassId?.name : 'N/A';
                                        const sectionName = typeof student.currentSectionId === 'object' ? student.currentSectionId?.name : 'N/A';

                                        return (
                                            <div key={student._id} className="flex items-center gap-4 p-4 border border-border rounded-xl bg-background shadow-sm hover:border-primary/40 transition-colors">
                                                {student.studentImage ? (
                                                    <img
                                                        src={student.studentImage.url || student.studentImage.path}
                                                        alt={student.studentName}
                                                        className="w-14 h-14 rounded-full object-cover border border-border shadow-sm shrink-0"
                                                    />
                                                ) : (
                                                    <div className="w-14 h-14 rounded-full bg-primary-soft text-primary flex items-center justify-center shrink-0 border border-primary/20">
                                                        <GraduationCap size={22} />
                                                    </div>
                                                )}

                                                <div className="flex-1 overflow-hidden flex flex-col gap-1">
                                                    <p className="!font-bold text-foreground truncate text-base">{student.studentName}</p>
                                                    <div className="flex gap-2">
                                                        <span className="px-2 py-0.5 bg-surface border border-border text-[10px] !font-bold text-muted uppercase rounded-md">
                                                            Class: <span className="text-foreground">{className}</span>
                                                        </span>
                                                        <span className="px-2 py-0.5 bg-surface border border-border text-[10px] !font-bold text-muted uppercase rounded-md">
                                                            Sec: <span className="text-foreground">{sectionName}</span>
                                                        </span>
                                                    </div>
                                                    <p className="text-[10px] text-muted !font-mono mt-0.5">ID: {student._id}</p>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        {/* Teacher's Class Assignments Section */}
                        {isTeacher && hasAssignments && (
                            <div className="bg-surface border border-border rounded-2xl p-6 shadow-sm flex flex-col gap-4">
                                <div className="flex items-center justify-between pb-3 border-b border-border">
                                    <div className="flex items-center gap-2">
                                        <Presentation size={18} className="text-primary" />
                                        <h3 className="text-base !font-bold text-foreground">
                                            Class Assignments
                                        </h3>
                                    </div>
                                    <button
                                        onClick={() => setShowAssignments(!showAssignments)}
                                        className="px-3 py-1 text-xs !font-bold uppercase tracking-wider text-primary hover:bg-primary-soft rounded-lg transition-colors border border-transparent hover:border-primary/20 cursor-pointer"
                                    >
                                        {showAssignments ? 'Hide' : 'View'}
                                    </button>
                                </div>

                                {showAssignments && (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                                        {user.assignments!.map((assignment: any, index: number) => (
                                            <div key={assignment._id || index} className="flex items-center gap-3 p-3.5 border border-border rounded-xl bg-background shadow-sm hover:border-primary/30 transition-colors">
                                                <div className="w-10 h-10 rounded-lg bg-primary-soft flex items-center justify-center text-primary shrink-0 border border-primary/10">
                                                    <BookOpen size={16} />
                                                </div>
                                                <div className="min-w-0 flex-1">
                                                    <p className="text-sm !font-bold text-foreground leading-tight truncate">{assignment.classId?.name || 'Unknown Class'}</p>
                                                    <p className="text-[10px] !font-bold text-muted uppercase tracking-wider mt-0.5">Section {assignment.sectionId?.name || 'N/A'}</p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                )}

                {/* Sub-Tabs Router */}
                {activeTab !== 'profile' && _id && currentSchool && (
                    <UserProfileComponents
                        activeTab={activeTab}
                        userId={_id}
                        schoolId={currentSchool._id}
                        validProfile={validProfile}
                        hasProfile={hasProfile}
                        isLoading={false}
                        refetch={fetchData}
                        canEdit={true}
                    />
                )}
            </div>

            {/* Full-Screen Image Lightbox */}
            {isImageModalOpen && user?.profileImage?.url && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
                    <div
                        className="absolute inset-0 cursor-zoom-out"
                        onClick={() => setIsImageModalOpen(false)}
                    ></div>
                    <button
                        onClick={() => setIsImageModalOpen(false)}
                        className="absolute top-4 right-4 sm:top-6 sm:right-6 z-10 w-10 h-10 bg-white/10 hover:bg-white/20 border border-white/20 text-white rounded-full flex items-center justify-center transition-colors cursor-pointer"
                        title="Close"
                    >
                        <X size={20} />
                    </button>
                    <div className="relative z-10 max-w-full max-h-full">
                        <img
                            src={user.profileImage.url}
                            alt="Profile Full Size"
                            className="max-w-full max-h-[90vh] rounded-xl shadow-2xl object-contain border-2 border-white/10"
                        />
                    </div>
                </div>
            )}
        </div>
    );
}

// --- UserAvatar Component ---
interface UserAvatarProps {
    userName: string;
    navigateTo?: string;
    imageUrl?: string;
    size?: 'sm' | 'md' | 'lg';
}

export const UserAvatar: React.FC<UserAvatarProps> = ({
    userName,
    navigateTo = '#',
    imageUrl,
    size = 'md'
}) => {
    const sizeClasses = {
        sm: 'w-8 h-8 text-sm',
        md: 'w-10 h-10 text-base',
        lg: 'w-12 h-12 text-lg'
    };

    const initial = userName ? userName.charAt(0).toUpperCase() : 'U';

    const content = imageUrl ? (
        <img
            src={imageUrl}
            alt={userName}
            className="w-full h-full object-cover rounded-full"
        />
    ) : (
        <span>{initial}</span>
    );

    return (
        <Link
            to={navigateTo}
            className={`
                ${sizeClasses[size]}
                flex items-center justify-center shrink-0 rounded-full 
                bg-primary-soft text-primary !font-bold
                border border-border shadow-sm
                hover:ring-2 hover:ring-primary/40 transition-all duration-200
            `}
            title={userName}
        >
            {content}
        </Link>
    );
};