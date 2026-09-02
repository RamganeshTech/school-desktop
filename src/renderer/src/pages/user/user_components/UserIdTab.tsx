
import { useState } from 'react';
import { Loader2, X } from 'lucide-react';

interface UserIdTabProps {
    userId?: string;
    schoolId?: string;
    validProfile?: any; // The populated profile object
    hasProfile?: boolean;
    isLoading?: boolean;
    refetch?: () => void;
    canEdit?: boolean;
}

export function UserIdTab({ validProfile, isLoading }: UserIdTabProps) {
    const [isImageModalOpen, setIsImageModalOpen] = useState(false);
    
    // Extract populated user data from the profile
    const user = validProfile?.userId;
    const profileImgUrl = user?.profileImage?.url;
    const currentAddress = validProfile?.currentAddress;

    // Helper to format the role nicely
    const formatRole = (role?: string) => {
        if (!role) return '-';
        return role.charAt(0).toUpperCase() + role.slice(1);
    };

    return (
        <div className="bg-surface border border-border rounded-xl p-6 shadow-sm max-w-7xl animate-in fade-in duration-200 flex flex-col gap-6">
            <div className="flex justify-between items-start pb-4 border-b border-border">
                <div className="flex flex-col gap-1">
                    <h2 className="text-lg !font-bold text-foreground">ID Card Preview</h2>
                    <p className="text-xs text-muted">Digital identity and basic contact overview.</p>
                </div>
            </div>

            {isLoading ? (
                <div className="py-12 text-center text-muted flex flex-col items-center justify-center gap-2">
                    <Loader2 className="animate-spin text-primary" size={32} /> 
                    <p className="text-sm !font-semibold">Loading ID details...</p>
                </div>
            ) : (
                <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 sm:gap-8 bg-surface-raised border border-border rounded-xl p-6 shadow-inner">
                    
                    {/* --- Portrait Photo / Initial Fallback --- */}
                    <div
                        onClick={() => profileImgUrl && setIsImageModalOpen(true)}
                        className={`w-32 h-44 sm:w-36 sm:h-48 md:w-40 md:h-52 rounded-xl bg-primary-soft/50 border border-primary/20 flex items-center justify-center overflow-hidden shrink-0 shadow-md transition-transform ${
                            profileImgUrl ? 'cursor-pointer hover:scale-[1.02] hover:shadow-lg' : ''
                        }`}
                        title={profileImgUrl ? 'Click to view full image' : ''}
                    >
                        {profileImgUrl ? (
                            <img
                                src={profileImgUrl}
                                alt={user?.userName || 'Profile'}
                                className="w-full h-full object-cover"
                            />
                        ) : (
                            <span className="text-5xl !font-bold text-primary">
                                {user?.userName?.charAt(0)?.toUpperCase() || '-'}
                            </span>
                        )}
                    </div>

                    {/* --- Details --- */}
                    <div className="flex-1 w-full min-w-0 flex flex-col gap-4 text-center sm:text-left pt-2">
                        <div className="flex flex-col gap-2">
                            <h1 className="text-2xl sm:text-3xl !font-bold text-foreground flex flex-col sm:flex-row flex-wrap items-center justify-center sm:justify-start gap-3">
                                <span className="select-text">{user?.userName || '-'}</span>
                                {user?.role && (
                                    <span className="px-3 py-1 bg-primary/10 text-primary border border-primary/20 rounded-md text-[10px] !font-bold uppercase tracking-wider shadow-sm">
                                        {formatRole(user.role)}
                                    </span>
                                )}
                            </h1>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-4 border-t border-border">
                            <div className="bg-surface p-3.5 rounded-xl border border-border shadow-sm flex flex-col gap-1">
                                <p className="text-[10px] !font-bold text-muted uppercase tracking-wider">Email Address</p>
                                <p className="!font-medium text-foreground break-all select-text">{user?.email || '-'}</p>
                            </div>
                            <div className="bg-surface p-3.5 rounded-xl border border-border shadow-sm flex flex-col gap-1">
                                <p className="text-[10px] !font-bold text-muted uppercase tracking-wider">Phone Number</p>
                                <p className="!font-medium text-foreground select-text">{user?.phoneNo || '-'}</p>
                            </div>
                            <div className="sm:col-span-2 bg-surface p-3.5 rounded-xl border border-border shadow-sm flex flex-col gap-1">
                                <p className="text-[10px] !font-bold text-muted uppercase tracking-wider">Current Address</p>
                                <p className="!font-medium text-foreground select-text">{currentAddress || '-'}</p>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* --- NATIVE FULLSCREEN IMAGE PREVIEW MODAL --- */}
            {isImageModalOpen && profileImgUrl && (
                <div 
                    className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200"
                    onClick={() => setIsImageModalOpen(false)}
                >
                    <div className="absolute inset-0 cursor-zoom-out"></div>
                    
                    <button
                        onClick={() => setIsImageModalOpen(false)}
                        className="absolute top-4 right-4 sm:top-6 sm:right-6 z-10 w-10 h-10 bg-white/10 hover:bg-white/20 border border-white/20 text-white rounded-full flex items-center justify-center transition-colors cursor-pointer"
                        title="Close"
                    >
                        <X size={20} />
                    </button>

                    <div className="relative z-10 max-w-full max-h-full flex flex-col items-center gap-4">
                        <img
                            src={profileImgUrl}
                            alt={user?.userName || 'Profile'}
                            className="max-w-full max-h-[85vh] rounded-xl shadow-2xl object-contain border-2 border-white/10"
                        />
                        <p className="text-white/80 !font-bold tracking-wider text-sm uppercase drop-shadow-md">
                            {user?.userName} - ID Photo
                        </p>
                    </div>
                </div>
            )}
        </div>
    );
}