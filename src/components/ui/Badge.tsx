import type { ReactNode } from 'react'

export type BadgeTone =
  | 'healthy'
  | 'attention'
  | 'critical'
  | 'info'
  | 'neutral'
  | 'demo'

interface BadgeProps {
  children: ReactNode
  tone?: BadgeTone
  dot?: boolean
  className?: string
}

const TONE_CLASSES: Record<BadgeTone, string> = {
  healthy:
    'bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/60',
  attention:
    'bg-amber-50 text-amber-800 border-amber-200/80 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/60',
  critical:
    'bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/60',
  info:
    'bg-indigo-50 text-indigo-700 border-indigo-200/80 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800/60',
  neutral:
    'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
  demo:
    'bg-blue-950/10 text-blue-900 border-blue-900/20 dark:bg-blue-900/30 dark:text-blue-200 dark:border-blue-700/50',
}

const DOT_CLASSES: Record<BadgeTone, string> = {
  healthy: 'bg-emerald-500',
  attention: 'bg-amber-500',
  critical: 'bg-rose-500',
  info: 'bg-indigo-500',
  neutral: 'bg-slate-400',
  demo: 'bg-blue-600 dark:bg-blue-400',
}

export function Badge({
  children,
  tone = 'neutral',
  dot = false,
  className = '',
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-tight whitespace-nowrap ${TONE_CLASSES[tone]} ${className}`}
    >
      {dot && (
        <span
          className={`h-1.5 w-1.5 shrink-0 rounded-full ${DOT_CLASSES[tone]}`}
          aria-hidden="true"
        />
      )}
      {children}
    </span>
  )
}
