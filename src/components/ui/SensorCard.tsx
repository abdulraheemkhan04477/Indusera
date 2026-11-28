import { Line, LineChart, ResponsiveContainer } from 'recharts'
import type { HealthSensorDetail } from '../../types/telemetry'
import { Card } from './Card'
import { StatusBadge } from './StatusBadge'

interface SensorCardProps {
  sensor: HealthSensorDetail
}

export function SensorCard({ sensor }: SensorCardProps) {
  const sparkData = sensor.sparkline.map((v, idx) => ({ idx, val: v }))
  const strokeColor =
    sensor.status === 'Critical'
      ? '#e11d48'
      : sensor.status === 'Warning'
        ? '#d97706'
        : sensor.status === 'Offline'
          ? '#94a3b8'
          : '#059669'

  return (
    <Card
      hoverable
      className={`flex flex-col justify-between p-4 ${
        sensor.status === 'Warning'
          ? 'border-amber-300 dark:border-amber-700/70'
          : sensor.status === 'Critical'
            ? 'border-rose-300 dark:border-rose-700/70'
            : ''
      }`}
    >
      <div>
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="truncate text-xs font-bold text-slate-900 dark:text-white">
              {sensor.label}
            </h3>
            <p className="font-mono-tech truncate text-[10px] text-slate-400">
              {sensor.key} • {sensor.sensorModel}
            </p>
          </div>
          <StatusBadge status={sensor.status} />
        </div>

        {/* Reading Value (null renders as "—", never 0) */}
        <div className="mt-3 flex items-baseline justify-between gap-2">
          <p className="font-mono-tech text-2xl font-bold text-slate-900 dark:text-white">
            {sensor.currentValue === null ? '—' : sensor.currentValue}
            {sensor.currentValue !== null && (
              <span className="ml-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                {sensor.unit}
              </span>
            )}
          </p>

          <div className="h-9 w-24 shrink-0" aria-label={`${sensor.label} sparkline`}>
            {sensor.installed ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={sparkData}>
                  <Line
                    type="monotone"
                    dataKey="val"
                    stroke={strokeColor}
                    strokeWidth={2}
                    dot={false}
                    connectNulls={false}
                    isAnimationActive={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-end text-[10px] text-slate-400">
                Not installed
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="mt-3 space-y-1 border-t border-slate-100 pt-2.5 text-[11px] dark:border-slate-800">
        <div className="flex justify-between">
          <span className="text-slate-500">Limits (Min / Max)</span>
          <span className="font-mono-tech font-semibold text-slate-700 dark:text-slate-300">
            {sensor.minLimit}–{sensor.maxLimit} {sensor.unit}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-500">Availability</span>
          <span className="font-mono-tech font-semibold text-slate-700 dark:text-slate-300">
            {sensor.installed ? `${sensor.availabilityPercent}%` : '—'}
          </span>
        </div>
        {sensor.note && (
          <p className="pt-1 text-[10px] text-slate-500 italic dark:text-slate-400">
            {sensor.note}
          </p>
        )}
      </div>
    </Card>
  )
}
