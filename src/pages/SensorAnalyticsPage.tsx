import {
  Activity,
  Download,
  FileText,
  Minus,
  TrendingDown,
  TrendingUp,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import {
  Area,
  Bar,
  BarChart,
  Brush,
  CartesianGrid,
  ComposedChart,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Badge } from '../components/ui/Badge'
import { ChartCard } from '../components/ui/ChartCard'
import { DataTable, type DataTableColumn } from '../components/ui/DataTable'
import { EmptyState, LoadingSkeletonGrid } from '../components/ui/EmptyState'
import { PageHeader } from '../components/ui/PageHeader'
import { StatCard } from '../components/ui/StatCard'
import { SCADA_MACHINES_META, relativeDate } from '../demo/demoData'
import {
  getMachineSensorDatasets,
  getSensorAnalyticsDataset,
  useTelemetrySync,
} from '../services/telemetryService'
import type {
  AggregationInterval,
  AnalyticsRange,
  DataViewMode,
  ScadaMachineId,
  SensorAnalyticsDataset,
  SensorKey,
  SensorReadingSample,
} from '../types/telemetry'
import { openInduseraPdf } from '../utils/pdfReport'

interface SensorAnalyticsPageProps {
  isDark: boolean
}

export function SensorAnalyticsPage({ isDark }: SensorAnalyticsPageProps) {
  const syncRevision = useTelemetrySync()
  const [viewMode, setViewMode] = useState<DataViewMode>('ready')
  const [machineId, setMachineId] = useState<ScadaMachineId>('pump-01')
  const machineDatasets = useMemo(() => {
    void syncRevision
    return getMachineSensorDatasets(machineId).data
  }, [machineId, syncRevision])
  const [sensorKey, setSensorKey] = useState<SensorKey>('temperature_c')
  const [compareSensorKey, setCompareSensorKey] =
    useState<SensorKey>('flow_lpm')
  const [range, setRange] = useState<AnalyticsRange>('24h')
  const [customFrom, setCustomFrom] = useState(() => `${relativeDate(0)}T00:00`)
  const [customTo, setCustomTo] = useState(() => `${relativeDate(0)}T23:59`)
  const [aggregation, setAggregation] = useState<AggregationInterval>('5min')
  const [sortKey, setSortKey] = useState<'timestamp' | 'value' | 'valid'>(
    'timestamp',
  )
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')
  const [page, setPage] = useState(1)
  const pageSize = 6

  // Keep sensor selections valid for the selected machine
  const activeSensorKey = machineDatasets.some((d) => d.sensorKey === sensorKey)
    ? sensorKey
    : (machineDatasets[0]?.sensorKey ?? 'temperature_c')

  const activeCompareKey = machineDatasets.some(
    (d) => d.sensorKey === compareSensorKey && d.sensorKey !== activeSensorKey,
  )
    ? compareSensorKey
    : (machineDatasets.find((d) => d.sensorKey !== activeSensorKey)?.sensorKey ??
      activeSensorKey)

  const primaryResult = useMemo(
    () => getSensorAnalyticsDataset(machineId, activeSensorKey),
    [machineId, activeSensorKey],
  )
  const compareResult = useMemo(
    () => getSensorAnalyticsDataset(machineId, activeCompareKey),
    [machineId, activeCompareKey],
  )

  const dataset = primaryResult.data
  const compareDataset = compareResult.data

  // Slice samples according to selected range & aggregation
  const filteredSamples = useMemo(() => {
    if (!dataset) return []
    const base =
      range === '1h'
        ? dataset.samples.slice(-4)
        : range === '6h'
          ? dataset.samples.slice(-7)
          : dataset.samples
    if (aggregation === '1h') return base.filter((_, idx) => idx % 2 === 0)
    return base
  }, [dataset, range, aggregation])

  // Compute summary stats, linear trend slope, and >3 sigma statistical outliers
  const stats = useMemo(() => {
    const validNums = filteredSamples
      .filter((s) => s.value !== null)
      .map((s) => s.value as number)
    const count = filteredSamples.length
    const validCount = filteredSamples.filter((s) => s.valid).length
    const invalidCount = filteredSamples.filter(
      (s) => !s.valid && s.value !== null,
    ).length
    const missingCount = filteredSamples.filter((s) => s.value === null).length
    const availability =
      count > 0 ? Number(((validCount / count) * 100).toFixed(1)) : 0

    if (validNums.length === 0) {
      return {
        avg: null,
        min: null,
        max: null,
        stdDev: null,
        latest: null,
        count,
        availability,
        invalidCount,
        missingCount,
        trendLabel: 'Stable' as const,
        slope: 0,
        outlierCount: 0,
      }
    }

    const avg = validNums.reduce((a, b) => a + b, 0) / validNums.length
    const min = Math.min(...validNums)
    const max = Math.max(...validNums)
    const variance =
      validNums.reduce((sum, v) => sum + (v - avg) ** 2, 0) / validNums.length
    const stdDev = Math.sqrt(variance)
    const latest = validNums[validNums.length - 1]

    // Simple linear regression slope
    const n = validNums.length
    const xMean = (n - 1) / 2
    let num = 0
    let den = 0
    for (let i = 0; i < n; i += 1) {
      num += (i - xMean) * (validNums[i] - avg)
      den += (i - xMean) ** 2
    }
    const slope = den > 0 ? num / den : 0
    const trendLabel =
      slope > 0.08 ? 'Rising' : slope < -0.08 ? 'Falling' : 'Stable'

    // Statistical outlier count (> 3 sigma from sample mean)
    const outlierCount =
      stdDev > 0
        ? validNums.filter((v) => Math.abs(v - avg) > 3 * stdDev).length +
          invalidCount
        : invalidCount

    return {
      avg: Number(avg.toFixed(2)),
      min: Number(min.toFixed(2)),
      max: Number(max.toFixed(2)),
      stdDev: Number(stdDev.toFixed(2)),
      latest: Number(latest.toFixed(2)),
      count,
      availability,
      invalidCount,
      missingCount,
      trendLabel,
      slope: Number(slope.toFixed(3)),
      outlierCount,
    }
  }, [filteredSamples])

  // Secondary chart datasets: Histogram & Hourly averages & Dual-axis overlay
  const histogramData = useMemo(() => {
    const vals = filteredSamples
      .filter((s) => s.value !== null)
      .map((s) => s.value as number)
    if (vals.length === 0) return []
    const min = Math.min(...vals)
    const max = Math.max(...vals)
    const binSize = Math.max(0.1, (max - min) / 5)
    const bins = Array.from({ length: 5 }, (_, i) => ({
      range: `${(min + i * binSize).toFixed(1)}–${(min + (i + 1) * binSize).toFixed(1)}`,
      count: 0,
    }))
    vals.forEach((v) => {
      const idx = Math.min(4, Math.floor((v - min) / binSize))
      bins[idx].count += 1
    })
    return bins
  }, [filteredSamples])

  const dualAxisData = useMemo(() => {
    if (!dataset) return []
    return filteredSamples.map((sample, idx) => ({
      hourLabel: sample.hourLabel,
      primary: sample.value,
      secondary: compareDataset?.samples[idx]?.value ?? null,
    }))
  }, [dataset, compareDataset, filteredSamples])

  // Sorted & paginated raw readings
  const sortedSamples = useMemo(() => {
    const copy = [...filteredSamples]
    copy.sort((a, b) => {
      let cmp = 0
      if (sortKey === 'timestamp') {
        cmp = a.timestamp.localeCompare(b.timestamp)
      } else if (sortKey === 'value') {
        cmp = (a.value ?? -Infinity) - (b.value ?? -Infinity)
      } else {
        cmp = Number(a.valid) - Number(b.valid)
      }
      return sortDir === 'asc' ? cmp : -cmp
    })
    return copy
  }, [filteredSamples, sortKey, sortDir])

  const totalPages = Math.max(1, Math.ceil(sortedSamples.length / pageSize))
  const pagedSamples = sortedSamples.slice(
    (page - 1) * pageSize,
    page * pageSize,
  )

  const handleSort = (key: string) => {
    const typed = key as 'timestamp' | 'value' | 'valid'
    if (sortKey === typed) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortKey(typed)
      setSortDir('asc')
    }
  }

  const handleExportCsv = () => {
    if (!dataset) return
    const header = 'id,timestamp,machine_id,sensor_key,value,unit,valid,note'
    const rows = sortedSamples.map(
      (s) =>
        `${s.id},"${s.timestamp}",${machineId},${dataset.sensorKey},${s.value ?? ''},${dataset.unit},${s.valid},"${s.validityNote}"`,
    )
    const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `indusera-${machineId}-${dataset.sensorKey}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  const handleExportPdf = () => {
    if (!dataset) return
    openInduseraPdf({
      title: `Sensor Analytics — ${machineId} / ${dataset.label}`,
      sections: [
        {
          heading: `Summary Statistics (${range} / ${aggregation})`,
          lines: [
            `  * Average: ${stats.avg ?? '—'} ${dataset.unit} | Min: ${stats.min ?? '—'} | Max: ${stats.max ?? '—'}`,
            `  * Std Dev: ${stats.stdDev ?? '—'} | Latest: ${stats.latest ?? '—'} ${dataset.unit}`,
            `  * Availability: ${stats.availability}% | Invalid: ${stats.invalidCount} | Missing: ${stats.missingCount}`,
            `  * Trend: ${stats.trendLabel} (slope ${stats.slope}) | Statistical >3sigma Outliers: ${stats.outlierCount}`,
          ],
        },
        {
          heading: 'Recent Samples',
          lines: sortedSamples.slice(0, 10).map(
            (s) =>
              `  * ${s.timestamp} | ${s.value ?? '—'} ${dataset.unit} | ${s.valid ? 'VALID' : 'INVALID/GAP'}`,
          ),
        },
      ],
    })
  }

  const qualityColumns: DataTableColumn<SensorAnalyticsDataset>[] = [
    {
      key: 'sensor',
      header: 'Sensor',
      render: (r) => (
        <div>
          <p className="font-semibold text-slate-900 dark:text-white">{r.label}</p>
          <p className="font-mono-tech text-[10px] text-slate-400">{r.sensorKey}</p>
        </div>
      ),
    },
    {
      key: 'valid',
      header: 'Valid',
      render: (r) => (
        <span className="font-mono-tech font-semibold text-emerald-700 dark:text-emerald-400">
          {r.validCount}
        </span>
      ),
    },
    {
      key: 'invalid',
      header: 'Invalid',
      render: (r) => (
        <span className="font-mono-tech font-semibold text-amber-600 dark:text-amber-400">
          {r.invalidCount}
        </span>
      ),
    },
    {
      key: 'missing',
      header: 'Missing',
      render: (r) => (
        <span className="font-mono-tech font-semibold text-rose-600 dark:text-rose-400">
          {r.missingCount}
        </span>
      ),
    },
    {
      key: 'avail',
      header: 'Availability',
      render: (r) => {
        const total = r.validCount + r.invalidCount + r.missingCount
        const pct = total > 0 ? ((r.validCount / total) * 100).toFixed(1) : '0.0'
        return <span className="font-mono-tech font-semibold">{pct}%</span>
      },
    },
  ]

  const rawColumns: DataTableColumn<SensorReadingSample>[] = [
    {
      key: 'timestamp',
      header: 'Timestamp',
      sortable: true,
      render: (r) => (
        <span className="font-mono-tech text-slate-600 dark:text-slate-300">
          {r.timestamp}
        </span>
      ),
    },
    {
      key: 'value',
      header: `Value (${dataset?.unit ?? ''})`,
      sortable: true,
      render: (r) => (
        <span className="font-mono-tech font-bold text-slate-900 dark:text-white">
          {r.value === null ? '—' : r.value}
        </span>
      ),
    },
    {
      key: 'valid',
      header: 'Validity Flag',
      sortable: true,
      render: (r) =>
        r.value === null ? (
          <Badge tone="neutral">Missing (Gap)</Badge>
        ) : r.valid ? (
          <Badge tone="healthy" dot>
            Valid
          </Badge>
        ) : (
          <Badge tone="attention" dot>
            Invalid (&gt;3σ)
          </Badge>
        ),
    },
    {
      key: 'note',
      header: 'Packet Note',
      render: (r) => (
        <span className="text-slate-500 dark:text-slate-400">
          {r.validityNote}
        </span>
      ),
    },
  ]

  const gridStroke = isDark ? '#1e293b' : '#e2e8f0'
  const axisColor = isDark ? '#94a3b8' : '#64748b'

  return (
    <div className="space-y-6">
      <PageHeader
        overline="ANALYTICS • STATISTICAL TELEMETRY EXPLORER"
        title="Sensor Analytics"
        subtitle="Filterable time-series with zoom, distribution charts, dual-axis overlays, and data quality audits."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={viewMode}
              onChange={(e) => setViewMode(e.target.value as DataViewMode)}
              aria-label="Preview analytics state"
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="ready">State: Active</option>
              <option value="loading">State: Loading</option>
              <option value="empty">State: Empty</option>
              <option value="error">State: Error</option>
              <option value="disconnected">State: Disconnected</option>
            </select>
          </div>
        }
      />

      {/* Filters Bar */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4 dark:border-slate-800 dark:bg-slate-900">
        <label className="text-xs">
          <span className="font-semibold text-slate-500">Machine</span>
          <select
            value={machineId}
            onChange={(e) => {
              setMachineId(e.target.value as ScadaMachineId)
              setPage(1)
            }}
            className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
          >
            {SCADA_MACHINES_META.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} ({m.code})
              </option>
            ))}
          </select>
        </label>

        <label className="text-xs">
          <span className="font-semibold text-slate-500">Primary Sensor</span>
          <select
            value={activeSensorKey}
            onChange={(e) => {
              setSensorKey(e.target.value as SensorKey)
              setPage(1)
            }}
            className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
          >
            {machineDatasets.map((d) => (
              <option key={d.sensorKey} value={d.sensorKey}>
                {d.label} ({d.sensorKey})
              </option>
            ))}
          </select>
        </label>

        <label className="text-xs">
          <span className="font-semibold text-slate-500">Date Range</span>
          <select
            value={range}
            onChange={(e) => {
              setRange(e.target.value as AnalyticsRange)
              setPage(1)
            }}
            className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
          >
            <option value="1h">Last 1 Hour</option>
            <option value="6h">Last 6 Hours</option>
            <option value="24h">Last 24 Hours</option>
            <option value="7d">Last 7 Days</option>
            <option value="custom">Custom Window</option>
          </select>
        </label>

        <label className="text-xs">
          <span className="font-semibold text-slate-500">Aggregation</span>
          <select
            value={aggregation}
            onChange={(e) =>
              setAggregation(e.target.value as AggregationInterval)
            }
            className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
          >
            <option value="raw">Raw Samples</option>
            <option value="1min">1 min Mean</option>
            <option value="5min">5 min Mean</option>
            <option value="1h">1 hour Mean</option>
          </select>
        </label>

        {range === 'custom' && (
          <div className="col-span-full grid grid-cols-1 gap-3 border-t border-slate-100 pt-3 sm:grid-cols-2 dark:border-slate-800">
            <label className="text-xs">
              <span className="text-slate-500">From</span>
              <input
                type="datetime-local"
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
                className="font-mono-tech mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
              />
            </label>
            <label className="text-xs">
              <span className="text-slate-500">To</span>
              <input
                type="datetime-local"
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
                className="font-mono-tech mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
              />
            </label>
          </div>
        )}
      </div>

      {viewMode === 'loading' && <LoadingSkeletonGrid />}
      {viewMode === 'empty' && (
        <EmptyState
          variant="empty"
          title="No Sensor Samples in Selected Window"
          description="Try expanding the date range or selecting an installed sensor channel."
          action={
            <button
              type="button"
              onClick={() => setViewMode('ready')}
              className="rounded-lg bg-[#1E3A8A] px-3.5 py-1.5 text-xs font-semibold text-white"
            >
              Restore Snapshot
            </button>
          }
        />
      )}
      {viewMode === 'error' && (
        <EmptyState
          variant="error"
          title="Analytics Query Failed"
          description="Unable to aggregate time-series samples from telemetry service."
          action={
            <button
              type="button"
              onClick={() => setViewMode('ready')}
              className="rounded-lg bg-[#1E3A8A] px-3.5 py-1.5 text-xs font-semibold text-white"
            >
              Retry
            </button>
          }
        />
      )}
      {viewMode === 'disconnected' && (
        <EmptyState
          variant="disconnected"
          title="Disconnected / No Live Data"
          description="Gateway link inactive. Showing disconnected state until live connection is restored."
          action={
            <button
              type="button"
              onClick={() => setViewMode('ready')}
              className="rounded-lg bg-[#1E3A8A] px-3.5 py-1.5 text-xs font-semibold text-white"
            >
              Reconnect View
            </button>
          }
        />
      )}

      {viewMode === 'ready' && dataset && (
        <>
          {/* 8-Metric KPI Strip */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-8">
            <StatCard
              label="Average"
              value={stats.avg === null ? '—' : String(stats.avg)}
              unit={stats.avg === null ? undefined : dataset.unit}
            />
            <StatCard
              label="Min"
              value={stats.min === null ? '—' : String(stats.min)}
              unit={stats.min === null ? undefined : dataset.unit}
            />
            <StatCard
              label="Max"
              value={stats.max === null ? '—' : String(stats.max)}
              unit={stats.max === null ? undefined : dataset.unit}
            />
            <StatCard
              label="Std Dev"
              value={stats.stdDev === null ? '—' : String(stats.stdDev)}
              unit={stats.stdDev === null ? undefined : dataset.unit}
              accent="analytics"
            />
            <StatCard
              label="Latest"
              value={stats.latest === null ? '—' : String(stats.latest)}
              unit={stats.latest === null ? undefined : dataset.unit}
            />
            <StatCard label="Sample Count" value={String(stats.count)} />
            <StatCard
              label="Availability"
              value={`${stats.availability}%`}
              accent={stats.availability >= 95 ? 'healthy' : 'warning'}
            />
            <StatCard
              label="Invalid Readings"
              value={String(stats.invalidCount)}
              accent={stats.invalidCount > 0 ? 'warning' : 'healthy'}
            />
          </div>

          {/* Trend Slope & Statistical >3σ Outlier Summary Banner */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-purple-200 bg-purple-50/60 px-4 py-3 text-xs dark:border-purple-900/60 dark:bg-purple-950/20">
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1.5 font-semibold text-purple-900 dark:text-purple-200">
                {stats.trendLabel === 'Rising' ? (
                  <TrendingUp className="h-4 w-4 text-amber-600" />
                ) : stats.trendLabel === 'Falling' ? (
                  <TrendingDown className="h-4 w-4 text-blue-700" />
                ) : (
                  <Minus className="h-4 w-4 text-emerald-600" />
                )}
                Trend: <strong>{stats.trendLabel}</strong>{' '}
                <span className="font-mono-tech text-[11px] opacity-80">
                  (slope: {stats.slope} {dataset.unit}/sample)
                </span>
              </span>

              <span className="font-mono-tech font-semibold text-purple-900 dark:text-purple-200">
                Statistical &gt;3σ Outliers: {stats.outlierCount}
              </span>
            </div>

            <span className="flex items-center gap-1.5 text-[11px] text-purple-800 dark:text-purple-300">
              <Activity className="h-3.5 w-3.5" />
              Statistical &gt;3σ dispersion metric — not a diagnostic fault conclusion.
            </span>
          </div>

          {/* Main Time-Series Chart with Zoom (Brush) & Threshold Lines */}
          <ChartCard
            title={`Time-Series: ${dataset.label} (${dataset.sensorKey})`}
            subtitle="Interactive zoom slider below chart • Warning & Critical threshold lines • Missing data rendered as gaps"
            ariaLabel={`Main time-series chart for ${dataset.label}`}
          >
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={filteredSamples}
                  margin={{ top: 10, right: 16, left: -10, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke={gridStroke}
                  />
                  <XAxis
                    dataKey="hourLabel"
                    tick={{ fill: axisColor, fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: axisColor, fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip />
                  <ReferenceLine
                    y={dataset.warningThreshold}
                    stroke="#d97706"
                    strokeDasharray="4 4"
                    label={{
                      value: `Warn (${dataset.warningThreshold})`,
                      fill: '#d97706',
                      fontSize: 10,
                    }}
                  />
                  <ReferenceLine
                    y={dataset.criticalThreshold}
                    stroke="#e11d48"
                    strokeDasharray="4 4"
                    label={{
                      value: `Crit (${dataset.criticalThreshold})`,
                      fill: '#e11d48',
                      fontSize: 10,
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="value"
                    name={`${dataset.label} (${dataset.unit})`}
                    stroke="#1e3a8a"
                    strokeWidth={2.3}
                    dot={{ r: 3 }}
                    connectNulls={false}
                  />
                  <Brush
                    dataKey="hourLabel"
                    height={22}
                    stroke="#1e3a8a"
                    fill={isDark ? '#0f172a' : '#f8fafc'}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>

          {/* Secondary Charts: Histogram, Hourly Avg Bar, Min-Max Band */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <ChartCard
              title="Value Distribution (Histogram)"
              subtitle="Sample frequency across 5 buckets"
            >
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={histogramData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridStroke} />
                    <XAxis dataKey="range" tick={{ fill: axisColor, fontSize: 10 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: axisColor, fontSize: 10 }} axisLine={false} tickLine={false} />
                    <Tooltip />
                    <Bar dataKey="count" name="Samples" fill="#7c3aed" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            <ChartCard
              title="Hourly Average Bar Chart"
              subtitle="Per-interval sensor level"
            >
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={filteredSamples}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridStroke} />
                    <XAxis dataKey="hourLabel" tick={{ fill: axisColor, fontSize: 10 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: axisColor, fontSize: 10 }} axisLine={false} tickLine={false} />
                    <Tooltip />
                    <Bar dataKey="value" name={dataset.label} fill="#0d9488" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            <ChartCard
              title="Min–Max Envelope Band"
              subtitle="Interval upper/lower envelope with mean"
            >
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={filteredSamples}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridStroke} />
                    <XAxis dataKey="hourLabel" tick={{ fill: axisColor, fontSize: 10 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: axisColor, fontSize: 10 }} axisLine={false} tickLine={false} />
                    <Tooltip />
                    <Area
                      type="monotone"
                      dataKey="maxValue"
                      name="Max"
                      stroke="#93c5fd"
                      fill="#dbeafe"
                      fillOpacity={0.5}
                      connectNulls={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="value"
                      name="Mean"
                      stroke="#1e3a8a"
                      strokeWidth={2}
                      dot={false}
                      connectNulls={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="minValue"
                      name="Min"
                      stroke="#64748b"
                      strokeDasharray="3 3"
                      dot={false}
                      connectNulls={false}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>
          </div>

          {/* Multi-Sensor Comparison (Dual Y-Axis) */}
          <ChartCard
            title="Multi-Sensor Comparison (Dual Axis)"
            subtitle={`Overlay two channels of ${machineId} to inspect correlation`}
            actions={
              <select
                value={activeCompareKey}
                onChange={(e) => setCompareSensorKey(e.target.value as SensorKey)}
                aria-label="Secondary comparison sensor"
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
              >
                {machineDatasets
                  .filter((d) => d.sensorKey !== activeSensorKey)
                  .map((d) => (
                    <option key={d.sensorKey} value={d.sensorKey}>
                      Compare: {d.label} ({d.unit})
                    </option>
                  ))}
              </select>
            }
          >
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={dualAxisData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridStroke} />
                  <XAxis dataKey="hourLabel" tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis yAxisId="left" tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis yAxisId="right" orientation="right" tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip />
                  <Line
                    yAxisId="left"
                    type="monotone"
                    dataKey="primary"
                    name={`${dataset.label} (${dataset.unit})`}
                    stroke="#1e3a8a"
                    strokeWidth={2.2}
                    dot={false}
                    connectNulls={false}
                  />
                  {compareDataset && (
                    <Line
                      yAxisId="right"
                      type="monotone"
                      dataKey="secondary"
                      name={`${compareDataset.label} (${compareDataset.unit})`}
                      stroke="#7c3aed"
                      strokeWidth={2.2}
                      strokeDasharray="5 3"
                      dot={false}
                      connectNulls={false}
                    />
                  )}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>

          {/* Data-Quality Table + Raw Readings Table */}
          <DataTable
            title={`Sensor Data-Quality Summary (${machineId})`}
            subtitle="Valid, invalid, and missing packet counts per channel"
            columns={qualityColumns}
            rows={machineDatasets}
            rowKey={(r) => `${r.machineId}-${r.sensorKey}`}
          />

          <DataTable
            title="Raw Telemetry Readings"
            subtitle="Sortable sample table with validity flag and CSV / PDF export"
            actions={
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Export CSV</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportPdf}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A8A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#172554]"
                >
                  <FileText className="h-3.5 w-3.5" />
                  <span>Open PDF</span>
                </button>
              </div>
            }
            columns={rawColumns}
            rows={pagedSamples}
            rowKey={(r) => r.id}
            sortKey={sortKey}
            sortDirection={sortDir}
            onSort={handleSort}
            footer={
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500">
                  Page {page} of {totalPages} ({sortedSamples.length} samples)
                </span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="rounded border border-slate-200 px-2.5 py-1 font-semibold disabled:opacity-40 dark:border-slate-700"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="rounded border border-slate-200 px-2.5 py-1 font-semibold disabled:opacity-40 dark:border-slate-700"
                  >
                    Next
                  </button>
                </div>
              </div>
            }
          />
        </>
      )}
    </div>
  )
}
