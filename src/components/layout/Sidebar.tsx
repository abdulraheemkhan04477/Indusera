import {
  Activity,
  BarChart3,
  Bell,
  Cpu,
  FileSpreadsheet,
  Gauge,
  LayoutGrid,
  Network,
  Radio,
  Server,
  Settings,
  ShieldCheck,
  Wrench,
  X,
} from 'lucide-react'
import type { ComponentType } from 'react'
import { NAV_ITEMS } from '../../data/demoData'
import type { NavItem, NavItemId } from '../../types/telemetry'

interface SidebarProps {
  activeNav: NavItemId
  onSelectNav: (id: NavItemId) => void
  mobileOpen: boolean
  onCloseMobile: () => void
}

const NAV_ICONS: Record<NavItemId, ComponentType<{ className?: string }>> = {
  overview: LayoutGrid,
  machines: Server,
  'live-monitoring': Activity,
  'machine-health': ShieldCheck,
  'sensor-analytics': BarChart3,
  diagnostics: Gauge,
  maintenance: Wrench,
  'alerts-events': Bell,
  'reports-export': FileSpreadsheet,
  'communication-network': Network,
  'edge-nodes': Cpu,
  'ubuntu-gateway': Radio,
  settings: Settings,
}

const SECTION_LABELS: Record<NavItem['section'], string> = {
  monitoring: 'Monitoring',
  operations: 'Operations',
  infrastructure: 'Gateway & Edge',
  system: 'Administration',
}

const SECTION_ORDER: NavItem['section'][] = [
  'monitoring',
  'operations',
  'infrastructure',
  'system',
]

export function Sidebar({
  activeNav,
  onSelectNav,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const handleItemClick = (id: NavItemId) => {
    onSelectNav(id)
    onCloseMobile()
  }

  const sidebarContent = (
    <aside className="flex h-full w-[256px] flex-col border-r border-slate-800/90 bg-[#0B1120] text-slate-300 select-none">
      {/* Brand Header */}
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-800/80 px-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1E3A8A] shadow-inner shadow-blue-400/20 ring-1 ring-blue-500/40">
            <svg
              viewBox="0 0 24 24"
              className="h-4.5 w-4.5 text-white"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M4 18V8l4-3v13" />
              <path d="M12 18V5l8 4v9" />
              <circle cx="16" cy="13" r="1.5" fill="currentColor" />
            </svg>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[15px] font-bold tracking-wider text-white">
              INDUSERA
            </span>
            <span className="font-mono-tech rounded border border-slate-700 bg-slate-800/90 px-1.5 py-0.5 text-[10px] font-semibold text-slate-300">
              v2.4
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onCloseMobile}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
          aria-label="Close navigation menu"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* 14 Navigation Items */}
      <nav
        aria-label="Primary SCADA Navigation"
        className="scada-scroll flex-1 overflow-y-auto px-3 py-3 space-y-4"
      >
        {SECTION_ORDER.map((section) => {
          const items = NAV_ITEMS.filter((item) => item.section === section)
          return (
            <div key={section}>
              <p className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500">
                {SECTION_LABELS[section]}
              </p>
              <ul className="space-y-0.5">
                {items.map((item) => {
                  const Icon = NAV_ICONS[item.id]
                  const isActive = activeNav === item.id

                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => handleItemClick(item.id)}
                        className={`group flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-[13px] font-medium transition-colors ${
                          isActive
                            ? 'bg-[#1E3A8A]/90 text-white shadow-sm ring-1 ring-blue-500/40'
                            : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-100'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 truncate">
                          <Icon
                            className={`h-4 w-4 shrink-0 transition-colors ${
                              isActive
                                ? 'text-blue-200'
                                : 'text-slate-500 group-hover:text-slate-300'
                            }`}
                          />
                          <span className="truncate">{item.label}</span>
                        </span>

                        {item.badge !== undefined && (
                          <span
                            className={`font-mono-tech ml-2 rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                              item.badgeVariant === 'warning'
                                ? 'bg-amber-500/20 text-amber-300 ring-1 ring-amber-500/30'
                                : 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30'
                            }`}
                          >
                            {item.badge}
                          </span>
                        )}
                      </button>
                    </li>
                  )
                })}
              </ul>
            </div>
          )
        })}
      </nav>

      {/* Bottom Hub / Ubuntu Linux Gateway Status Card */}
      <div className="shrink-0 border-t border-slate-800/80 p-3">
        <div className="rounded-lg border border-slate-800 bg-slate-900/90 px-3 py-2.5">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-xs font-semibold text-slate-200">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
              </span>
              Hub 01 Active
            </span>
            <span className="font-mono-tech rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
              ONLINE
            </span>
          </div>
          <p className="mt-1 truncate text-[11px] text-slate-400">
            Ubuntu Linux Laptop Gateway
          </p>
          <p className="font-mono-tech text-[10px] text-slate-500">
            192.168.1.10 • Hub 01 (:1883)
          </p>
        </div>
      </div>
    </aside>
  )

  return (
    <>
      {/* Fixed Desktop Sidebar */}
      <div className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block">
        {sidebarContent}
      </div>

      {/* Tablet / Mobile Drawer Sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 flex h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  )
}
