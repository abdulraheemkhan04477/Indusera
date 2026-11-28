import { AlertTriangle, Inbox, WifiOff } from 'lucide-react'
import type { ReactNode } from 'react'
import { Card } from './Card'

interface EmptyStateProps {
  variant?: 'empty' | 'error' | 'disconnected'
  title: string
  description: string
  action?: ReactNode
}

export function EmptyState({
  variant = 'empty',
  title,
  description,
  action,
}: EmptyStateProps) {
  const icon =
    variant === 'error' ? (
      <AlertTriangle className="h-6 w-6 text-rose-600 dark:text-rose-400" />
    ) : variant === 'disconnected' ? (
      <WifiOff className="h-6 w-6 text-slate-500 dark:text-slate-400" />
    ) : (
      <Inbox className="h-6 w-6 text-blue-700 dark:text-blue-400" />
    )

  return (
    <Card className="p-8 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800">
        {icon}
      </div>
      <h3 className="mt-3 text-sm font-bold text-slate-900 dark:text-white">
        {title}
      </h3>
      <p className="mx-auto mt-1 max-w-md text-xs text-slate-500 dark:text-slate-400">
        {description}
      </p>
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </Card>
  )
}

export function LoadingSkeletonGrid() {
  return (
    <div className="space-y-4" aria-label="Loading telemetry data" aria-busy="true">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((item) => (
          <Card key={item} className="p-4">
            <div className="h-3 w-24 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
            <div className="mt-3 h-7 w-20 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
            <div className="mt-3 h-3 w-32 animate-pulse rounded bg-slate-100 dark:bg-slate-800/70" />
          </Card>
        ))}
      </div>
      <Card className="p-5">
        <div className="h-4 w-48 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
        <div className="mt-4 h-52 w-full animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800/60" />
      </Card>
    </div>
  )
}
