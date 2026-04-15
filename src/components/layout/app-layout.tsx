import { Outlet } from '@tanstack/react-router'
import { Sidebar } from './sidebar'
import { Topbar } from './topbar'
import { StatusBar } from './status-bar'
import { MobileNav } from './mobile-nav'

export function AppLayout() {
  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar />
      <div className="flex flex-1 flex-col overflow-hidden">
        <Topbar />
        <main className="flex-1 overflow-y-auto bg-[var(--color-base)] pb-14 md:pb-0">
          <Outlet />
        </main>
        <StatusBar />
      </div>
      <MobileNav />
    </div>
  )
}
