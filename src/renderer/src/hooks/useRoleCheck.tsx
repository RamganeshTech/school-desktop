// hooks/useRoleCheck.ts
import { authStore } from '@renderer/state/authStore';

export const useRoleCheck = () => {
    const currentUser = authStore.getUser();

    const role = currentUser?.role
    return {
        role: role,
        // Rapid boolean evaluation flags
        isAdmin: role === 'administrator',
        isTeacher: role === 'teacher',
        isAccountant: role === 'accountant',
        isCorrespondent: role === 'correspondent',
        isPrincipal: role === 'principal',
        isParent: role === 'parent',
        isVicePrincipal: role === 'viceprincipal',
        
        // Grouped helper flags
        // isManagement: ['administrator', 'principal', 'correspondent'].includes(role || ''),
        // isBilling: ['administrator', 'accountant'].includes(role || '')
    };
};