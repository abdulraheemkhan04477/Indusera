import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  Menu,
  Moon,
  Radio,
  Search,
  Sun,
  User,
} from 'lucide-react'
import { useState } from 'react'
import type { NotificationItem } from '../../types/telemetry'

interface TopBarProps {
  searchQuery: string
  onSearchChange: (value: string) => void
  isDark: boolean
  onToggleTheme: () => void
  onOpenMobileMenu: () => void
  notifications: NotificationItem[]
  onMarkAllRead: () => void
}

export function TopBar({
  searchQuery,
  onSearchChange,
  isDark,
  onToggleTheme,
  onOpenMobileMenu,
  notifications,
  onMarkAllRead,
}: TopBarProps) {
  const [notifOpen, setNotifOpen] = useState(false)
  const unreadCount = notifications.filter((n) => n.unread).length

  return (
    <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-slate-200/90 bg-white/95 px-4 backdrop-blur-sm sm:px-6 dark:border-slate-800 dark:bg-slate-900/95">
      {/* Left: Mobile Trigger + Search */}
      <div className="flex flex-1 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 lg:hidden dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          aria-label="Open navigation menu"
        >
          <Menu className="h-4.5 w-4.5" />
        </button>

        <div className="relative w-full max-w-md">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search telemetry, assets, node IDs..."
            aria-label="Search telemetry, assets, or node IDs"
            className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50/80 pr-3 pl-9 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-800 focus:bg-white focus:ring-2 focus:ring-blue-900/15 focus:outline-none dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-500 dark:focus:bg-slate-800"
          />
        </div>
      </div>

      {/* Right: System Status, MQTT Status, Notifications, Theme Toggle, Profile */}
      <div className="flex items-center gap-2 sm:gap-2.5">
        {/* System Status Pill */}
        <div className="hidden items-center gap-1.5 rounded-full border border-emerald-200/90 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 md:flex dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-300">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          <span>4 Machines Online</span>
        </div>

        {/* MQTT Status Pill */}
        <div
          title="Mosquitto MQTT Broker running on Ubuntu Linux Laptop Gateway (192.168.1.10:1883)"
          className="hidden items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 xl:flex dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          <Radio className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
          <span>MQTT:</span>
          <span className="font-mono-tech text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
            Active (:1883)
          </span>
        </div>

        {/* Notifications Bell + Dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setNotifOpen((prev) => !prev)}
            className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            aria-label="Notifications"
            aria-expanded={notifOpen}
          >
            <Bell className="h-4 w-4" />
            {unreadCount > 0 && (
              <span className="font-mono-tech absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-500 px-1 text-[10px] font-bold text-white ring-2 ring-white dark:ring-slate-900">
                {unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 rounded-xl border border-slate-200 bg-white p-3 shadow-xl dark:border-slate-700 dark:bg-slate-900">
              <div className="mb-2 flex items-center justify-between border-b border-slate-100 pb-2 dark:border-slate-800">
                <div>
                  <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    Notifications
                  </p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400">
                    SCADA Alert &amp; Gateway Feed
                  </p>
                </div>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={onMarkAllRead}
                    className="text-[11px] font-semibold text-blue-800 hover:underline dark:text-blue-400"
                  >
                    Mark all read
                  </button>
                )}
              </div>

              <ul className="space-y-2">
                {notifications.map((item) => (
                  <li
                    key={item.id}
                    className={`rounded-lg border p-2.5 text-xs ${
                      item.unread
                        ? 'border-amber-200 bg-amber-50/70 dark:border-amber-800/60 dark:bg-amber-950/30'
                        : 'border-slate-100 bg-slate-50/60 dark:border-slate-800 dark:bg-slate-800/40'
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      {item.severity === 'warning' ? (
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                      ) : (
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate font-semibold text-slate-900 dark:text-slate-100">
                            {item.title}
                          </span>
                          <span className="font-mono-tech shrink-0 text-[10px] text-slate-400">
                            {item.time}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] leading-snug text-slate-600 dark:text-slate-300">
                          {item.message}
                        </p>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Theme Toggle */}
        <button
          type="button"
          onClick={onToggleTheme}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
          title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {isDark ? (
            <Sun className="h-4 w-4 text-amber-400" />
          ) : (
            <Moon className="h-4 w-4" />
          )}
        </button>

        {/* Operator Profile */}
        <div className="hidden items-center gap-2 border-l border-slate-200 pl-2.5 sm:flex dark:border-slate-700">
          <div className="text-right leading-tight">
            <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              David
            </p>
            <p className="text-[10px] text-slate-500 dark:text-slate-400">
              System Admin
            </p>
          </div>
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#1E3A8A] text-white shadow-xs">
            <User className="h-4 w-4" />
          </div>
        </div>
      </div>
    </header>
  )
}
