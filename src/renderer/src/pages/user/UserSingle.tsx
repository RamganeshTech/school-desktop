import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Button } from '../../shared/ui/Button';
import { Input } from '../../shared/ui/Input';
import { SearchSelect } from '../../shared/ui/SearchSelect';
import { toast } from '../../shared/ui/ToastContext';

// Import Tab Components and Configurations
import { 
    EMPLOYEE_PROFILE_TABS, 
    EmployeeProfileTabType, 
    UserProfileComponents 
} from './user_components/UserProfileComponentsGroup';
import { AUTH_CHECK_ROLES, ValidUserRole } from '@renderer/constants/constants';
// import { ArrowLeft, IdCard, Loader2, Pen, X } from 'lucide-react';
import { 
    Loader2, ArrowLeft, Pen, X, IdCard, 
    Briefcase, Contact, Landmark, GraduationCap, 
    Receipt, FolderOpen, User, FileText 
} from 'lucide-react';


export default function UserSingle() {
    const { userId } = useParams<{ userId: string }>();
    const navigate = useNavigate();

    // --- Core State ---
    const [schoolId, setSchoolId] = useState<string | null>(null);
    const [activeTab, setActiveTab] = useState<EmployeeProfileTabType>('professional');
    const [isEditingUser, setIsEditingUser] = useState(false);
    const [isImageModalOpen, setIsImageModalOpen] = useState(false);
    
    // --- Data State ---
    const [userDetails, setUserDetails] = useState<any>(null);
    const [validProfile, setValidProfile] = useState<any>(null);
    const [userFormData, setUserFormData] = useState<any>({});

    // --- Loading States ---
    const [isUsersLoading, setIsUsersLoading] = useState(true);
    const [isProfileLoading, setIsProfileLoading] = useState(true);
    const [isUserUpdating, setIsUserUpdating] = useState(false);
    const [isImageUploading, setIsImageUploading] = useState(false);

    const fileInputRef = useRef<HTMLInputElement>(null);

    // --- 1. Fetch School ID ---
    useEffect(() => {
        window.api.school.getCurrent().then((school: any) => {
            if (school) setSchoolId(school._id);
        });
    }, []);

    // --- 2. Data Fetching ---
    const fetchUserData = useCallback(async () => {
        if (!userId) return;
        setIsUsersLoading(true);
        try {
            const user = await window.api.user.getById(userId);
            setUserDetails(user);
            
            if (user) {
                setUserFormData({
                    userName: user.userName || '', 
                    email: user.email || '',
                    phoneNo: user.phoneNo || '', 
                    role: user.role || ''
                });
            }
        } catch (_error) {
            toast.error("Failed to load user details.");
        } finally {
            setIsUsersLoading(false);
        }
    }, [userId]);

    const fetchProfileData = useCallback(async () => {
        if (!userId) return;
        setIsProfileLoading(true);
        try {
            const res = await window.api.employeeProfile.getByUserId(userId);
            setValidProfile(res?.data || null);
        } catch (error) {
            console.error("Failed to load employee profile.", error);
        } finally {
            setIsProfileLoading(false);
        }
    }, [userId]);

    useEffect(() => {
        fetchUserData();
        fetchProfileData();
    }, [fetchUserData, fetchProfileData]);

    const hasProfile = !!validProfile && Object.keys(validProfile).length > 0;

    // --- Handlers ---
    const formatRole = (role: string) => role ? role.charAt(0).toUpperCase() + role.slice(1) : "N/A";
    const roleOptions = useMemo(() => AUTH_CHECK_ROLES.map(role => ({ label: formatRole(role), value: role })), []);

    const handleUserEditSubmit = async () => {
        if (userFormData.phoneNo && !/^\d{10}$/.test(userFormData.phoneNo)) {
            toast.error("Phone number must be exactly 10 digits.");
            return;
        }

        setIsUserUpdating(true);
        try {
            const payload = {
                userName: userFormData.userName,
                email: userFormData.email,
                phoneNo: userFormData.phoneNo,
                role: userFormData.role 
            };

            // 🌟 FIXED API CALL: Passing 2 arguments (id, data)
            await window.api.user.update(userId!, payload);

            await fetchUserData(); 
            setIsEditingUser(false);
            toast.success("Account profile updated successfully.");

        } catch (error: any) {
            toast.error(error.message || "Failed to update account.");
        } finally {
            setIsUserUpdating(false);
        }
    };

    const handleCancelUserEdit = () => {
        setUserFormData({
            userName: userDetails?.userName || '', 
            email: userDetails?.email || '',
            phoneNo: userDetails?.phoneNo || '', 
            role: userDetails?.role || ''
        });
        setIsEditingUser(false);
    };

    // 📸 Electron-Safe Image Upload Handler
    const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (!file.type.startsWith('image/')) {
            toast.error("Please select a valid image file (JPG, PNG, etc.)");
            return;
        }

        if (file.size > 5 * 1024 * 1024) { 
            toast.error("Image size should be less than 5MB");
            return;
        }

        setIsImageUploading(true);
        try {
            const arrayBuffer = await file.arrayBuffer();
            const fileData = {
                path: (file as any).path || '',
                fileBuffer: new Uint8Array(arrayBuffer),
                originalName: file.name,
                mimeType: file.type
            };

            // 🌟 FIXED API CALL
            const res = await window.api.user.updateProfileImage(userId!, fileData);
            
            if (res.ok) {
                toast.success("Profile picture updated successfully!");
                await fetchUserData(); 
                await fetchProfileData(); 
            } else {
                throw new Error(res.message);
            }
        } catch (error: any) {
            toast.error(error.message || "Failed to update profile picture");
        } finally {
            setIsImageUploading(false);
            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }
        }
    };

    const profileImgUrl = validProfile?.profileImage?.url || userDetails?.profileImage?.url;

    const getTabIcon = (key: string) => {
        switch(key) {
            case 'professional': return <Briefcase size={16} className="!mr-1.5 shrink-0" />;
            case 'contact': return <Contact size={16} className="!mr-1.5 shrink-0" />;
            case 'bank': return <Landmark size={16} className="!mr-1.5 shrink-0" />;
            case 'education': return <GraduationCap size={16} className="!mr-1.5 shrink-0" />;
            case 'salary': return <Receipt size={16} className="!mr-1.5 shrink-0" />;
            case 'documents': return <FolderOpen size={16} className="!mr-1.5 shrink-0" />;
            case 'id': return <User size={16} className="!mr-1.5 shrink-0" />;
            default: return <FileText size={16} className="!mr-1.5 shrink-0" />;
        }
    };

    // --- Render Guards ---
    if (isUsersLoading) return <div className="p-6 text-center text-muted"><i className="fas fa-spinner fa-spin mr-2"></i> Loading user...</div>;
    if (!userDetails) return <div className="p-6 text-center text-muted">User not found.</div>;


    return (
        <div className="w-full h-full flex flex-col bg-surface p-1 overflow-y-auto custom-scrollbar">
            
            {/* --- HEADER --- */}
            <header className="flex items-center gap-4 !mb-6 border-b border-border pb-4 shrink-0">
                <button
                    onClick={() => navigate(-1)}
                    className="w-8 h-8 flex items-center justify-center rounded-full bg-surface border border-border text-muted hover:text-primary transition-colors shrink-0 cursor-pointer"
                >
                    <ArrowLeft size={16} />
                </button>

                {/* 🌟 IMAGE WRAPPER */}
                <div className="relative shrink-0">
                    <div
                        className={`w-16 h-16 sm:w-20 sm:h-20 md:w-24 md:h-24 lg:w-28 lg:h-28 xl:w-36 xl:h-36 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center overflow-hidden shadow-sm ${profileImgUrl ? 'cursor-pointer hover:opacity-80 transition-opacity' : ''}`}
                        title={profileImgUrl ? "Click to view image" : ""}
                        onClick={() => {
                            if (profileImgUrl && !isImageUploading) setIsImageModalOpen(true);
                        }}
                    >
                        {profileImgUrl ? (
                            <img
                                src={profileImgUrl}
                                alt={userDetails.userName}
                                className="w-full h-full object-cover"
                            />
                        ) : (
                            <span className="text-2xl sm:text-3xl md:text-4xl !font-bold text-primary select-none">
                                {userDetails.userName?.charAt(0)?.toUpperCase()}
                            </span>
                        )}

                        {isImageUploading && (
                            <div className="absolute inset-0 bg-background/50 backdrop-blur-[2px] flex items-center justify-center">
                                <Loader2 className="animate-spin text-primary" size={24} />
                            </div>
                        )}
                    </div>

                    <button
                        onClick={() => fileInputRef.current?.click()}
                        disabled={isImageUploading}
                        className="absolute bottom-0 right-0 sm:bottom-1 sm:right-1 bg-surface border border-border shadow-md rounded-full w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center text-muted hover:text-primary transition-colors disabled:opacity-50 z-10 cursor-pointer"
                        title="Change Picture"
                    >
                        <Pen size={12} className="sm:w-3.5 sm:h-3.5" />
                    </button>

                    <input
                        type="file"
                        ref={fileInputRef}
                        className="hidden"
                        accept="image/jpeg, image/png"
                        onChange={handleImageUpload}
                    />
                </div>

                <div className="min-w-0 flex flex-col gap-1 flex-1">
                    <h1 className="text-xl sm:text-2xl lg:text-3xl xl:text-4xl !font-bold text-foreground flex items-center gap-3 flex-wrap">
                        {userDetails.userName}
                        <span className="px-2.5 py-1 bg-primary-soft text-primary border border-primary/20 rounded-md text-[10px] sm:text-xs !font-bold uppercase tracking-wider">
                            {formatRole(userDetails.role)}
                        </span>
                    </h1>
                    <p className="text-sm sm:text-md lg:text-lg xl:text-xl text-muted !font-medium">
                        {userDetails.email || "No email"} | {userDetails.phoneNo || "No phone"}
                    </p>
                </div>
            </header>

            {/* --- TABS NAVIGATION --- */}
            <div className="border-b border-border !mb-6 overflow-x-auto custom-scrollbar shrink-0">
                <div className="flex items-center gap-6 w-max min-w-full px-1">
                    <button 
                        onClick={() => setActiveTab('profile')} 
                        className={`flex items-center cursor-pointer pb-3 text-sm !font-semibold transition-colors border-b-2 whitespace-nowrap flex-shrink-0 ${activeTab === 'profile' ? 'border-primary text-primary' : 'border-transparent text-muted hover:text-foreground'}`}
                    >
                        <IdCard size={16} className="!mr-1.5 shrink-0" /> Account Profile
                    </button>

                    {EMPLOYEE_PROFILE_TABS.map((tab) => (
                        <button
                            key={tab.key}
                            onClick={() => setActiveTab(tab.key as EmployeeProfileTabType)}
                            className={`flex items-center cursor-pointer pb-3 text-sm !font-semibold transition-colors border-b-2 whitespace-nowrap flex-shrink-0 ${activeTab === tab.key ? 'border-primary text-primary' : 'border-transparent text-muted hover:text-foreground'}`}
                        >
                            {getTabIcon(tab.key)}
                            {tab.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* --- MAIN TAB CONTENT --- */}
            <div className="flex-1 pb-10">
                {activeTab === 'profile' && (
                    <div className="bg-surface border border-border rounded-xl p-6 shadow-sm max-w-7xl animate-in fade-in duration-200 flex flex-col gap-6">
                        <div className="flex justify-between items-start pb-4 border-b border-border">
                            <h2 className="text-lg !font-bold text-foreground">Basic Information</h2>
                            {!isEditingUser && (
                                <Button variant="outline" size="sm" onClick={() => setIsEditingUser(true)} leftIcon={<Pen size={14} />}>
                                    Edit Account
                                </Button>
                            )}
                        </div>

                        {isEditingUser ? (
                            <div className="flex flex-col gap-6">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <Input label="Full Name" value={userFormData.userName} onChange={(e) => setUserFormData({ ...userFormData, userName: e.target.value })} />
                                    <SearchSelect label="System Role" options={roleOptions} value={userFormData.role} onChange={(opt: any) => setUserFormData({ ...userFormData, role: opt.value as ValidUserRole })} isClearable={false} />
                                    <Input label="Email Address" type="email" value={userFormData.email} onChange={(e) => setUserFormData({ ...userFormData, email: e.target.value })} />
                                    <Input label="Phone Number" type="tel" maxLength={10} value={userFormData.phoneNo} onChange={(e) => setUserFormData({ ...userFormData, phoneNo: e.target.value.replace(/\D/g, '') })} />
                                </div>
                                <div className="pt-4 border-t border-border flex justify-end gap-3">
                                    <Button variant="outline" onClick={handleCancelUserEdit}>Cancel</Button>
                                    <Button variant="primary" isLoading={isUserUpdating} onClick={handleUserEditSubmit}>Save Changes</Button>
                                </div>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-in fade-in duration-200">
                                <div className="bg-background p-3.5 rounded-xl border border-border flex flex-col gap-1">
                                    <p className="text-[10px] !font-bold text-muted uppercase tracking-wider">Full Name</p>
                                    <p className="!font-semibold text-foreground text-sm">{userDetails.userName}</p>
                                </div>
                                <div className="bg-background p-3.5 rounded-xl border border-border flex flex-col gap-1">
                                    <p className="text-[10px] !font-bold text-muted uppercase tracking-wider">Role Configuration</p>
                                    <p className="!font-semibold text-foreground text-sm">{formatRole(userDetails.role)}</p>
                                </div>
                                <div className="bg-background p-3.5 rounded-xl border border-border flex flex-col gap-1">
                                    <p className="text-[10px] !font-bold text-muted uppercase tracking-wider">Email Address</p>
                                    <p className="!font-semibold text-foreground text-sm">{userDetails.email || '-'}</p>
                                </div>
                                <div className="bg-background p-3.5 rounded-xl border border-border flex flex-col gap-1">
                                    <p className="text-[10px] !font-bold text-muted uppercase tracking-wider">Phone Number</p>
                                    <p className="!font-semibold text-foreground text-sm">{userDetails.phoneNo || '-'}</p>
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* Only render child tabs if schoolId is loaded */}
                {activeTab !== 'profile' && schoolId && (
                    <UserProfileComponents
                        activeTab={activeTab}
                        userId={userId!}
                        schoolId={schoolId}
                        validProfile={validProfile}
                        hasProfile={hasProfile}
                        isLoading={isProfileLoading}
                        refetch={fetchProfileData}
                    />
                )}
            </div>

            {/* --- IMAGE MODAL --- */}
            {isImageModalOpen && profileImgUrl && (
                <div
                    className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200"
                    onClick={() => setIsImageModalOpen(false)}
                >
                    <div
                        className="relative max-w-full max-h-full flex items-center justify-center"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <button
                            onClick={() => setIsImageModalOpen(false)}
                            className="absolute -top-10 right-0 md:-right-12 text-white/70 hover:text-white transition-colors w-10 h-10 flex items-center justify-center bg-white/10 hover:bg-white/20 border border-white/20 rounded-full cursor-pointer z-10"
                        >
                            <X size={20} />
                        </button>
                        <img
                            src={profileImgUrl}
                            alt={userDetails.userName}
                            className="max-w-full max-h-[85vh] object-contain rounded-xl shadow-2xl border-2 border-white/10 select-none"
                            draggable={false}
                        />
                    </div>
                </div>
            )}
        </div>
    );
}