import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Info,
  Radio,
} from 'lucide-react'
import type { NavItemId, SystemEventItem } from '../../types/telemetry'
import { Card } from '../ui/Card'

interface RecentEventsPanelProps {
  events: SystemEventItem[]
  onNavigate: (id: NavItemId) => void
}

function EventIcon({ severity }: { severity: SystemEventItem['severity'] }) {
  switch (severity) {
    case 'warning':
      return (
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800/60 dark:bg-amber-950/50 dark:text-amber-300">
          <AlertTriangle className="h-4 w-4" />
        </div>
      )
    case 'healthy':
      return (
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4" />
        </div>
      )
    case 'system':
      return (
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-800/60 dark:bg-blue-950/50 dark:text-blue-300">
          <Radio className="h-4 w-4" />
        </div>
      )
    default:
      return (
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
          <Info className="h-4 w-4" />
        </div>
      )
  }
}

export function RecentEventsPanel({
  events,
  onNavigate,
}: RecentEventsPanelProps) {
  return (
    <Card className="flex flex-col justify-between p-5">
      <div>
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold tracking-tight text-slate-900 dark:text-white">
            Recent Events
          </h2>
          <span className="font-mono-tech text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Gateway Feed
          </span>
        </div>

        {/* Event List */}
        <ul className="mt-4 space-y-3.5">
          {events.map((event) => (
            <li key={event.id} className="flex items-start gap-3">
              <EventIcon severity={event.severity} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                    {event.title}
                  </p>
                  {event.machineCode && (
                    <span className="font-mono-tech shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {event.machineCode}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-[11px] leading-snug text-slate-500 dark:text-slate-400">
                  {event.detail}
                </p>
                <p className="font-mono-tech mt-1 text-[10px] text-slate-400 dark:text-slate-500">
                  {event.timestamp}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {/* Footer Action */}
      <button
        type="button"
        onClick={() => onNavigate('alerts-events')}
        className="mt-5 flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
      >
        <span>View All Event Logs</span>
        <ArrowRight className="h-3.5 w-3.5" />
      </button>
    </Card>
  )
}
