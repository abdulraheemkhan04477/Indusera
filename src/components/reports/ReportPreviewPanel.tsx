import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { getDataSourceFooterLabel } from '../../services/telemetryService'
import { Card } from '../ui/Card'
import { StatCard } from '../ui/StatCard'
import type { ReportTypeMeta } from '../../types/telemetry'

export interface PreviewRow {
  timestampIso: string
  machineCode: string
  sensorKey: string
  unit: string
  value: number | null
  status: string
}

interface ReportPreviewPanelProps {
  reportMeta: ReportTypeMeta
  machineNames: string[]
  rangeLabel: string
  generatedAtIso: string
  includeSummary: boolean
  includeCharts: boolean
  includeTables: boolean
  includeDataQuality: boolean
  rows: PreviewRow[]
  chartSeries: Array<{ label: string; value: number | null; availability: number }>
  isDark: boolean
}

export function ReportPreviewPanel({
  reportMeta,
  machineNames,
  rangeLabel,
  generatedAtIso,
  includeSummary,
  includeCharts,
  includeTables,
  includeDataQuality,
  rows,
  chartSeries,
  isDark,
}: ReportPreviewPanelProps) {
  const validValues = rows
    .filter((r) => r.value !== null)
    .map((r) => r.value as number)
  const avgVal =
    validValues.length > 0
      ? (validValues.reduce((a, b) => a + b, 0) / validValues.length).toFixed(2)
      : '—'
  const missingCount = rows.filter((r) => r.value === null).length
  const gridStroke = isDark ? '#1e293b' : '#e2e8f0'

  return (
    <Card className="report-print-area space-y-5 p-5">
      {/* Formal Report Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono-tech text-[10px] font-bold tracking-wider text-blue-800 uppercase dark:text-blue-300">
              INDUSERA REPORT PREVIEW
            </span>
          </div>
          <h2 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
            {reportMeta.title}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Machines: <strong className="text-slate-800 dark:text-slate-200">{machineNames.join(', ')}</strong> • Range:{' '}
            <strong className="text-slate-800 dark:text-slate-200">{rangeLabel}</strong>
          </p>
        </div>

        <div className="font-mono-tech text-right text-[11px] text-slate-500">
          <p>Generated: {generatedAtIso}</p>
        </div>
      </div>

      {/* Summary KPIs */}
      {includeSummary && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <StatCard label="Preview Samples" value={String(rows.length)} />
          <StatCard label="Mean Numeric Value" value={avgVal} />
          <StatCard
            label="Missing / Uninstalled"
            value={String(missingCount)}
            accent={missingCount > 0 ? 'warning' : 'healthy'}
          />
        </div>
      )}

      {/* Charts Preview */}
      {includeCharts && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="rounded-xl border border-slate-200 p-3.5 dark:border-slate-800">
            <p className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
              Channel Reading Profile
            </p>
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartSeries}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridStroke} />
                  <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <Tooltip />
                  <Line type="monotone" dataKey="value" stroke="#1e3a8a" strokeWidth={2} connectNulls={false} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {includeDataQuality && (
            <div className="rounded-xl border border-slate-200 p-3.5 dark:border-slate-800">
              <p className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                Channel Availability (%)
              </p>
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartSeries}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridStroke} />
                    <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} />
                    <Tooltip />
                    <Bar dataKey="availability" fill="#0d9488" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Table Preview */}
      {includeTables && (
        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[11px] font-semibold text-slate-500 uppercase dark:bg-slate-800/60">
              <tr>
                <th className="px-3.5 py-2">Timestamp (ISO-8601)</th>
                <th className="px-3.5 py-2">Machine</th>
                <th className="px-3.5 py-2">Sensor</th>
                <th className="px-3.5 py-2">Value</th>
                <th className="px-3.5 py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {rows.slice(0, 8).map((r, idx) => (
                <tr key={`${r.machineCode}-${r.sensorKey}-${idx}`}>
                  <td className="font-mono-tech px-3.5 py-2 text-[11px] text-slate-500">
                    {r.timestampIso}
                  </td>
                  <td className="font-mono-tech px-3.5 py-2 font-semibold">
                    {r.machineCode}
                  </td>
                  <td className="font-mono-tech px-3.5 py-2">{r.sensorKey}</td>
                  <td className="font-mono-tech px-3.5 py-2 font-bold">
                    {r.value === null ? '—' : `${r.value} ${r.unit}`}
                  </td>
                  <td className="px-3.5 py-2">{r.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Report Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3 text-[11px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
        <span>INDUSERA Condition Monitoring Report</span>
        <span>{getDataSourceFooterLabel()}</span>
      </div>
    </Card>
  )
}
