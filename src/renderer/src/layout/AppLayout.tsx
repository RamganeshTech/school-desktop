// src/renderer/src/components/layout/AppLayout.tsx
import { Sidebar } from '@renderer/shared/components/SideBar'
import { Outlet } from 'react-router-dom'
import { JSX } from 'react/jsx-runtime'

export function AppLayout(): JSX.Element {
  return (
    <div className="flex min-h-screen w-full bg-background">
      <Sidebar />
      <main className="flex-1 px-4 sm:px-6 lg:px-8 py-8 sm:py-12 overflow-y-auto">
        <Outlet />
      </main>
    </div>
  )
}