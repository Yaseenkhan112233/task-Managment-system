'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import {
  IconAssign,
  IconBell,
  IconDashboard,
  IconHelp,
  IconLog,
  IconSearch,
  IconSettings,
  IconTasks,
  IconUsers,
} from '@/components/icons'
import { useAppData } from '@/context/AppDataContext'
import { StatusToast } from '@/components/ui'

const navItems = [
  { href: '/admin', label: 'Dashboard', icon: IconDashboard, exact: true },
  { href: '/admin/employees', label: 'Employees', icon: IconUsers },
  { href: '/admin/tasks', label: 'Tasks', icon: IconTasks },
  { href: '/admin/assignments', label: 'Assignments', icon: IconAssign },
  { href: '/admin/logs', label: 'Activity Logs', icon: IconLog },
  { href: '/admin/admins', label: 'Admins', icon: IconSettings },
]

function isActive(pathname, href, exact) {
  if (exact) return pathname === href
  return pathname === href || pathname.startsWith(`${href}/`)
}

export default function AdminLayout({ children }) {
  const pathname = usePathname()
  const { profile, logout } = useAuth()
  const { statusMessage, setStatusMessage } = useAppData()
  const initials = (profile?.displayName || profile?.email || 'A')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  const isDashboard = pathname === '/admin'

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50">
      <aside className="flex h-screen w-64 shrink-0 flex-col border-r border-slate-200 bg-white">
        <div className="border-b border-slate-100 px-6 py-5">
          <h1 className="text-lg font-bold text-blue-900">TaskMaster Pro</h1>
          <p className="text-xs text-slate-500">Enterprise Admin</p>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4">
          {navItems.map(({ href, label, icon: Icon, exact }) => {
            const active = isActive(pathname, href, exact)
            return (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                  active
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon className="h-5 w-5 shrink-0" />
                {label}
              </Link>
            )
          })}
        </nav>

        <div className="border-t border-slate-100 px-3 py-4">
          <button
            type="button"
            onClick={logout}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
          >
            <IconSettings className="h-5 w-5" />
            Sign Out
          </button>
        </div>
      </aside>

      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <header className="flex h-16 shrink-0 items-center justify-between gap-4 border-b border-slate-200 bg-white px-6 lg:px-8">
          <div className="relative max-w-md flex-1">
            <IconSearch className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              placeholder="Search tasks, employees..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-10 pr-4 text-sm text-slate-700 outline-none focus:border-blue-300 focus:bg-white focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div className="flex items-center gap-3">
            <button type="button" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100">
              <IconBell className="h-5 w-5" />
            </button>
            <button type="button" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100">
              <IconHelp className="h-5 w-5" />
            </button>
            <div className="ml-2 flex items-center gap-3 border-l border-slate-200 pl-4">
              <div className="text-right">
                <p className="text-sm font-semibold text-slate-900">{profile?.displayName || 'Admin'}</p>
                <p className="text-xs text-slate-500">Admin</p>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-violet-600 text-sm font-semibold text-white">
                {initials}
              </div>
            </div>
          </div>
        </header>

        <main
          className={
            isDashboard
              ? 'min-h-0 flex-1 overflow-hidden p-4 lg:p-5'
              : 'min-h-0 flex-1 overflow-y-auto p-6 lg:p-8'
          }
        >
          {children}
        </main>
      </div>

      <StatusToast message={statusMessage} onClose={() => setStatusMessage('')} />
    </div>
  )
}
