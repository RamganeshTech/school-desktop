// src/renderer/src/components/layout/AppLayout.tsx
import { Sidebar } from '@renderer/shared/components/SideBar'
import { Outlet } from 'react-router-dom'
import { JSX } from 'react/jsx-runtime'
import { GlobalHeader } from './GlobalHeader'

export function AppLayout(): JSX.Element {
  return (
    <div className="flex min-h-screen w-full bg-background">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <GlobalHeader />
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-8 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  )
}