import type { ReactNode } from 'react'

interface CardProps {
  children: ReactNode
  className?: string
  hoverable?: boolean
}

export function Card({
  children,
  className = '',
  hoverable = false,
}: CardProps) {
  return (
    <div
      className={`rounded-xl border border-slate-200/90 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.04)] dark:border-slate-800 dark:bg-slate-900/95 dark:shadow-[0_1px_3px_rgba(0,0,0,0.3)] ${
        hoverable
          ? 'transition-all duration-150 hover:border-slate-300 hover:shadow-[0_4px_14px_rgba(15,23,42,0.06)] dark:hover:border-slate-700'
          : ''
      } ${className}`}
    >
      {children}
    </div>
  )
}
