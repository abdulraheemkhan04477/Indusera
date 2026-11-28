interface RadialProgressProps {
  value: number
  size?: number
  strokeWidth?: number
  tone?: 'healthy' | 'attention' | 'critical'
  showLabel?: boolean
}

export function RadialProgress({
  value,
  size = 44,
  strokeWidth = 4.5,
  tone = 'healthy',
  showLabel = false,
}: RadialProgressProps) {
  const clamped = Math.max(0, Math.min(100, value))
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (clamped / 100) * circumference

  const strokeColor =
    tone === 'critical'
      ? '#e11d48'
      : tone === 'attention'
        ? '#d97706'
        : '#0f766e'

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
      aria-label={`${clamped}% health`}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-slate-200 dark:text-slate-800"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
        />
      </svg>
      {showLabel ? (
        <span className="font-mono-tech absolute text-[11px] font-bold text-slate-900 dark:text-slate-100">
          {clamped}%
        </span>
      ) : (
        <span
          className="absolute h-2 w-2 rounded-full"
          style={{ backgroundColor: strokeColor }}
          aria-hidden="true"
        />
      )}
    </div>
  )
}
