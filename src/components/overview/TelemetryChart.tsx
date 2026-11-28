import { CheckCircle2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  getTelemetrySeries24h,
  useTelemetrySync,
} from '../../services/telemetryService'
import { Card } from '../ui/Card'

interface TelemetryChartProps {
  isDark: boolean
}

type TimeRange = '15m' | '1h' | '24h'

export function TelemetryChart({ isDark }: TelemetryChartProps) {
  const [range, setRange] = useState<TimeRange>('24h')
  const syncRevision = useTelemetrySync()

  const series = useMemo(() => {
    void syncRevision
    return getTelemetrySeries24h().data
  }, [syncRevision])

  const displayedData =
    range === '15m'
      ? series.slice(-5)
      : range === '1h'
        ? series.slice(-8)
        : series

  const gridStroke = isDark ? '#1e293b' : '#e2e8f0'
  const axisTickColor = isDark ? '#94a3b8' : '#64748b'
  const tempLineColor = isDark ? '#60a5fa' : '#1e3a8a'

  return (
    <Card className="flex flex-col justify-between p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold tracking-tight text-slate-900 dark:text-white">
            24-Hour Telemetry Stability
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Continuous health index and average thermal curve
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-3 text-xs">
            <span className="flex items-center gap-1.5 font-medium text-slate-600 dark:text-slate-300">
              <span className="h-2.5 w-2.5 rounded-full bg-teal-600" />
              Fleet Health (%)
            </span>
            <span className="flex items-center gap-1.5 font-medium text-slate-600 dark:text-slate-300">
              <span
                className="h-0.5 w-4 border-t-2 border-dashed"
                style={{ borderColor: tempLineColor }}
              />
              Avg Temp (°C)
            </span>
          </div>

          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800">
            {(['15m', '1h', '24h'] as TimeRange[]).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setRange(item)}
                className={`font-mono-tech rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
                  range === item
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-4 h-64 w-full min-w-0">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={displayedData}
            margin={{ top: 10, right: 12, left: -12, bottom: 0 }}
          >
            <defs>
              <linearGradient id="healthFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#0d9488" stopOpacity={0.2} />
                <stop offset="95%" stopColor="#0d9488" stopOpacity={0.01} />
              </linearGradient>
            </defs>

            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
              stroke={gridStroke}
            />

            <XAxis
              dataKey="time"
              tick={{ fill: axisTickColor, fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />

            <YAxis
              yAxisId="health"
              domain={[80, 100]}
              tick={{ fill: axisTickColor, fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              unit="%"
            />

            <YAxis
              yAxisId="temp"
              orientation="right"
              domain={[30, 60]}
              tick={{ fill: axisTickColor, fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              unit="°C"
            />

            <Tooltip
              contentStyle={{
                backgroundColor: isDark ? '#0f172a' : '#ffffff',
                borderColor: isDark ? '#334155' : '#e2e8f0',
                borderRadius: '10px',
                fontSize: '12px',
                color: isDark ? '#f8fafc' : '#0f172a',
              }}
            />

            <Area
              yAxisId="health"
              type="monotone"
              dataKey="fleetHealth"
              name="Fleet Health (%)"
              stroke="#0d9488"
              strokeWidth={2.4}
              fill="url(#healthFill)"
              activeDot={{ r: 5 }}
            />

            <Line
              yAxisId="temp"
              type="monotone"
              dataKey="avgTemp"
              name="Avg Temp (°C)"
              stroke={tempLineColor}
              strokeWidth={2}
              strokeDasharray="5 4"
              dot={{ r: 2.5 }}
              activeDot={{ r: 5 }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-3.5 py-2.5 text-xs dark:bg-slate-800/50">
        <span className="flex items-center gap-2 font-medium text-slate-700 dark:text-slate-300">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          No anomalous vibrations recorded in past 24 hours.
        </span>
        <span className="font-mono-tech text-[11px] text-slate-500 dark:text-slate-400">
          Last calibration: Today 06:00 AM
        </span>
      </div>
    </Card>
  )
}
