// src/renderer/src/components/layout/UserAvatar.tsx
import { authStore, AuthUser } from '@renderer/state/authStore'
import { JSX, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

export function UserAvatar(): JSX.Element | null {
  const navigate = useNavigate()
  const [user, setUser] = useState<AuthUser | null>(authStore.getUser())

  useEffect(() => {
    return authStore.subscribe(() => setUser(authStore.getUser()))
  }, [])

  if (!user) return null

  const initials = user.userName?.charAt(0).toUpperCase() ?? 'U'

  return (
    <button
      type="button"
      onClick={() => navigate('/user-profile')}
      className="flex items-center gap-3 cursor-pointer hover:bg-surface-hover p-1.5 sm:p-2 rounded-xl transition-colors"
    >
      <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-primary flex items-center justify-center text-inverse font-bold text-sm shadow-sm overflow-hidden shrink-0">
        {initials}
      </div>
      <div className="hidden md:block text-left">
        <p className="text-sm font-semibold text-heading leading-tight">{user.userName}</p>
        <p className="text-[10px] text-muted uppercase tracking-wide">{user.role ?? 'View profile'}</p>
      </div>
    </button>
  )
}