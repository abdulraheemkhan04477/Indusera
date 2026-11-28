import {
  Activity,
  AlertTriangle,
  Download,
  FileText,
  Loader2,
  Printer,
  Radio,
  ShieldCheck,
  Wrench,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import {
  ReportPreviewPanel,
  type PreviewRow,
} from '../components/reports/ReportPreviewPanel'
import { Badge } from '../components/ui/Badge'
import { Card } from '../components/ui/Card'
import { DataTable, type DataTableColumn } from '../components/ui/DataTable'
import { EmptyState } from '../components/ui/EmptyState'
import { PageHeader } from '../components/ui/PageHeader'
import {
  REPORT_TYPES_META,
  SCADA_MACHINES_META,
  getSensorsForMachine,
  relativeDate,
  relativeIso,
} from '../demo/demoData'
import {
  IS_DEMO_MODE,
  getDataSourceFooterLabel,
  getMachineHealthProfiles,
  getReportExportHistory,
  recordReportExport,
  useTelemetrySync,
} from '../services/telemetryService'
import type {
  DataViewMode,
  ReportDatePreset,
  ReportExportRecord,
  ReportFormat,
  ReportTypeId,
  ScadaMachineId,
  SensorKey,
} from '../types/telemetry'
import { openInduseraPdf } from '../utils/pdfReport'

const REPORT_ICONS: Record<ReportTypeId, typeof ShieldCheck> = {
  'machine-health': ShieldCheck,
  'sensor-performance': Activity,
  'alert-summary': AlertTriangle,
  maintenance: Wrench,
  operating: FileText,
  'communication-reliability': Radio,
}

export function ReportsExportPage() {
  const syncRevision = useTelemetrySync()
  const healthProfiles = useMemo(() => {
    void syncRevision
    return getMachineHealthProfiles().data
  }, [syncRevision])
  const [history, setHistory] = useState<ReportExportRecord[]>(
    () => getReportExportHistory().data,
  )

  const [viewMode, setViewMode] = useState<DataViewMode>('ready')
  const [generating, setGenerating] = useState(false)
  const [selectedType, setSelectedType] =
    useState<ReportTypeId>('machine-health')
  const [selectedMachines, setSelectedMachines] = useState<ScadaMachineId[]>([
    'motor-01',
    'pump-01',
  ])
  const [datePreset, setDatePreset] = useState<ReportDatePreset>('7d')
  const [customFrom, setCustomFrom] = useState(() => relativeDate(-7))
  const [customTo, setCustomTo] = useState(() => relativeDate(0))
  const [selectedSensors, setSelectedSensors] = useState<SensorKey[]>([
    'temperature_c',
    'vibration_g',
    'pressure_bar',
    'flow_lpm',
    'current_a',
  ])
  const [format, setFormat] = useState<ReportFormat>('PDF')
  const [includeCharts, setIncludeCharts] = useState(true)
  const [includeTables, setIncludeTables] = useState(true)
  const [includeSummary, setIncludeSummary] = useState(true)
  const [includeDataQuality, setIncludeDataQuality] = useState(true)

  const availableSensors = useMemo(() => {
    const set = new Set<SensorKey>()
    selectedMachines.forEach((m) => {
      getSensorsForMachine(m).forEach((s) => set.add(s))
    })
    return Array.from(set)
  }, [selectedMachines])

  const rangeLabel =
    datePreset === 'today'
      ? `Today (${relativeDate(0)})`
      : datePreset === '7d'
        ? 'Last 7 Days'
        : datePreset === '30d'
          ? 'Last 30 Days'
          : `${customFrom} to ${customTo}`

  const isInvalidCustomEmpty =
    datePreset === 'custom' && customFrom > customTo

  const snapshotIso = useMemo(() => relativeIso(4), [])

  const previewRows: PreviewRow[] = useMemo(() => {
    if (isInvalidCustomEmpty) return []
    const rows: PreviewRow[] = []
    for (const mId of selectedMachines) {
      const profile = healthProfiles.find((p) => p.machineId === mId)
      if (!profile) continue
      for (const sensor of profile.sensors) {
        if (!selectedSensors.includes(sensor.key)) continue
        rows.push({
          timestampIso: snapshotIso,
          machineCode: profile.code,
          sensorKey: sensor.key,
          unit: sensor.unit,
          value: sensor.currentValue,
          status: sensor.installed ? sensor.status : 'Not installed',
        })
      }
    }
    return rows
  }, [healthProfiles, selectedMachines, selectedSensors, isInvalidCustomEmpty, snapshotIso])

  const chartSeries = useMemo(() => {
    return previewRows.map((r) => {
      const profile = healthProfiles.find((p) => p.code === r.machineCode)
      const sensor = profile?.sensors.find((s) => s.key === r.sensorKey)
      return {
        label: `${r.machineCode}:${r.sensorKey}`,
        value: r.value,
        availability: sensor?.installed ? sensor.availabilityPercent : 0,
      }
    })
  }, [previewRows, healthProfiles])

  const activeMeta =
    REPORT_TYPES_META.find((r) => r.id === selectedType) ??
    REPORT_TYPES_META[0]

  const toggleMachine = (id: ScadaMachineId) => {
    setSelectedMachines((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    )
  }

  const toggleSensor = (key: SensorKey) => {
    setSelectedSensors((prev) =>
      prev.includes(key)
        ? prev.filter((item) => item !== key)
        : [...prev, key],
    )
  }

  const canExport =
    viewMode === 'ready' && previewRows.length > 0 && !generating

  const handleDownloadCsv = () => {
    if (!canExport) return
    setGenerating(true)
    const headers = [
      'timestamp_iso',
      'machine_code',
      'sensor_key',
      'value (with unit in column: unit)',
      'unit',
      'status',
      'data_source',
    ]
    const sourceLabel = IS_DEMO_MODE ? 'Simulated' : 'Live database'
    const csvLines = previewRows.map(
      (r) =>
        `${r.timestampIso},${r.machineCode},${r.sensorKey},${r.value === null ? '' : r.value},${r.unit},${r.status},"${sourceLabel}"`,
    )
    const footerNote = `# "${activeMeta.title}" | Range: ${rangeLabel} | ${getDataSourceFooterLabel()}`
    const content = [headers.join(','), ...csvLines, footerNote].join('\n')
    const blob = new Blob([content], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const filename = `indusera-${selectedType}-${datePreset}.csv`
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
    URL.revokeObjectURL(url)

    recordReportExport({
      name: filename,
      reportType: selectedType,
      reportTypeLabel: activeMeta.title,
      rangeLabel,
      format: 'CSV',
      generatedAtIso: new Date().toISOString(),
      sizeLabel: `${Math.max(1, Math.round(content.length / 1024))} KB`,
      source: sourceLabel,
    })
    setHistory([...getReportExportHistory().data])
    setGenerating(false)
  }

  const handleDownloadPdf = () => {
    if (!canExport) return
    setGenerating(true)
    const filename = `indusera-${selectedType}-${datePreset}.pdf`
    openInduseraPdf({
      title: activeMeta.title,
      subtitle: `Machines: ${selectedMachines.join(', ')} | Range: ${rangeLabel}`,
      sections: [
        {
          heading: 'Filtered Telemetry Preview',
          lines: [
            ...previewRows.map(
              (r) =>
                `  * ${r.timestampIso} | ${r.machineCode} | ${r.sensorKey}: ${
                  r.value === null ? '' : `${r.value} ${r.unit}`
                } [${r.status}]`,
            ),
            `  * ${getDataSourceFooterLabel()}`,
          ],
        },
      ],
    })

    recordReportExport({
      name: filename,
      reportType: selectedType,
      reportTypeLabel: activeMeta.title,
      rangeLabel,
      format: 'PDF',
      generatedAtIso: new Date().toISOString(),
      sizeLabel: '98 KB',
      source: IS_DEMO_MODE ? 'Simulated' : 'Live database',
    })
    setHistory([...getReportExportHistory().data])
    setGenerating(false)
  }

  const historyColumns: DataTableColumn<ReportExportRecord>[] = [
    {
      key: 'name',
      header: 'Report Name',
      render: (r) => (
        <span className="font-semibold text-slate-900 dark:text-white">
          {r.name}
        </span>
      ),
    },
    {
      key: 'type',
      header: 'Type',
      render: (r) => <span>{r.reportTypeLabel}</span>,
    },
    {
      key: 'range',
      header: 'Range',
      render: (r) => <span className="font-mono-tech">{r.rangeLabel}</span>,
    },
    {
      key: 'format',
      header: 'Format',
      render: (r) => <Badge tone="info">{r.format}</Badge>,
    },
    {
      key: 'generatedAt',
      header: 'Generated At',
      render: (r) => (
        <span className="font-mono-tech text-[11px] text-slate-500">
          {r.generatedAtIso}
        </span>
      ),
    },
    {
      key: 'size',
      header: 'Size / Source',
      render: (r) => (
        <span className="font-mono-tech text-[11px]">
          {r.sizeLabel} • {r.source}
        </span>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        overline="TELEMETRY ARCHIVES • REPORT BUILDER & EXPORT"
        title="Reports & Export"
        subtitle="Configure multi-machine telemetry reports, inspect live preview, and export CSV or PDF."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={viewMode}
              onChange={(e) => setViewMode(e.target.value as DataViewMode)}
              aria-label="Preview reports state"
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="ready">State: Active</option>
              <option value="loading">State: Generating</option>
              <option value="error">State: Error</option>
            </select>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print View</span>
            </button>
          </div>
        }
      />

      {/* 6 Selectable Report Type Cards */}
      <div
        role="radiogroup"
        aria-label="Report types"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
      >
        {REPORT_TYPES_META.map((meta) => {
          const Icon = REPORT_ICONS[meta.id]
          const active = selectedType === meta.id
          return (
            <button
              key={meta.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => setSelectedType(meta.id)}
              className={`rounded-xl border p-4 text-left transition-all ${
                active
                  ? 'border-[#1E3A8A] bg-blue-50/40 ring-2 ring-[#1E3A8A]/20 dark:border-blue-500 dark:bg-blue-950/30'
                  : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-900/10 text-blue-900 dark:bg-blue-900/40 dark:text-blue-200">
                    <Icon className="h-4 w-4" />
                  </div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                    {meta.title}
                  </h2>
                </div>
                {active && <Badge tone="info">Selected</Badge>}
              </div>
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                {meta.description}
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {meta.contains.map((c) => (
                  <span
                    key={c}
                    className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                  >
                    {c}
                  </span>
                ))}
              </div>
            </button>
          )
        })}
      </div>

      {/* Left/Right Split: Builder + Live Preview */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[360px_1fr]">
        {/* Left: Report Builder Panel */}
        <Card className="space-y-4 p-5">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            Report Builder
          </h2>

          {/* Machine Multi-Select */}
          <div>
            <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Machines
            </p>
            <div className="mt-2 space-y-1.5">
              {SCADA_MACHINES_META.map((m) => (
                <label
                  key={m.id}
                  className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-200"
                >
                  <input
                    type="checkbox"
                    checked={selectedMachines.includes(m.id)}
                    onChange={() => toggleMachine(m.id)}
                  />
                  <span>
                    {m.name} ({m.code})
                  </span>
                </label>
              ))}
            </div>
          </div>

          {/* Date Range */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Date Range
              <select
                value={datePreset}
                onChange={(e) =>
                  setDatePreset(e.target.value as ReportDatePreset)
                }
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="today">Today</option>
                <option value="7d">Last 7 Days</option>
                <option value="30d">Last 30 Days</option>
                <option value="custom">Custom Range</option>
              </select>
            </label>

            {datePreset === 'custom' && (
              <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                <input
                  type="date"
                  value={customFrom}
                  onChange={(e) => setCustomFrom(e.target.value)}
                  aria-label="Custom start date"
                  className="font-mono-tech rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 dark:border-slate-700 dark:bg-slate-800"
                />
                <input
                  type="date"
                  value={customTo}
                  onChange={(e) => setCustomTo(e.target.value)}
                  aria-label="Custom end date"
                  className="font-mono-tech rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
            )}
          </div>

          {/* Sensors (filtered by selected machines) */}
          <div>
            <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Sensors (from selected machines)
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {availableSensors.length === 0 ? (
                <span className="text-[11px] text-slate-400">
                  Select at least one machine
                </span>
              ) : (
                availableSensors.map((s) => {
                  const active = selectedSensors.includes(s)
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() => toggleSensor(s)}
                      aria-pressed={active}
                      className={`font-mono-tech rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                        active
                          ? 'border-[#1E3A8A] bg-[#1E3A8A] text-white'
                          : 'border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-700 dark:bg-slate-800'
                      }`}
                    >
                      {s}
                    </button>
                  )
                })
              )}
            </div>
          </div>

          {/* Preferred Format & Include Sections */}
          <div className="grid grid-cols-2 gap-3 text-xs">
            <label className="block font-semibold text-slate-600 dark:text-slate-300">
              Default Format
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value as ReportFormat)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="PDF">PDF</option>
                <option value="CSV">CSV</option>
              </select>
            </label>
          </div>

          <div className="space-y-1.5 text-xs">
            <p className="font-semibold text-slate-600 dark:text-slate-300">
              Include Sections
            </p>
            {[
              { label: 'Summary KPIs', checked: includeSummary, set: setIncludeSummary },
              { label: 'Charts', checked: includeCharts, set: setIncludeCharts },
              { label: 'Telemetry Tables', checked: includeTables, set: setIncludeTables },
              { label: 'Data-Quality Section', checked: includeDataQuality, set: setIncludeDataQuality },
            ].map((opt) => (
              <label key={opt.label} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={opt.checked}
                  onChange={(e) => opt.set(e.target.checked)}
                />
                <span>{opt.label}</span>
              </label>
            ))}
          </div>

          {/* Export Buttons */}
          <div className="flex flex-col gap-2 border-t border-slate-100 pt-4 sm:flex-row dark:border-slate-800">
            <button
              type="button"
              disabled={!canExport}
              onClick={handleDownloadCsv}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Download CSV</span>
            </button>

            <button
              type="button"
              disabled={!canExport}
              onClick={handleDownloadPdf}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#1E3A8A] px-3 py-2 text-xs font-semibold text-white hover:bg-[#172554] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {generating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <FileText className="h-3.5 w-3.5" />
              )}
              <span>Download PDF</span>
            </button>
          </div>
        </Card>

        {/* Right: Live Report Preview */}
        <div>
          {viewMode === 'loading' && (
            <Card className="flex h-80 flex-col items-center justify-center p-8 text-center">
              <Loader2 className="h-7 w-7 animate-spin text-blue-800" />
              <p className="mt-3 text-xs font-semibold text-slate-600 dark:text-slate-300">
                Compiling report preview and telemetry aggregates...
              </p>
            </Card>
          )}

          {viewMode === 'error' && (
            <EmptyState
              variant="error"
              title="Report Generation Failed"
              description="An error occurred while compiling the selected telemetry range."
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

          {viewMode === 'ready' && previewRows.length === 0 && (
            <EmptyState
              variant="empty"
              title="No Data in Selected Report Scope"
              description={
                isInvalidCustomEmpty
                  ? 'Custom start date is after end date — export is disabled until a valid range is selected.'
                  : 'Select at least one machine and one matching sensor channel to preview and export.'
              }
            />
          )}

          {viewMode === 'ready' && previewRows.length > 0 && (
            <ReportPreviewPanel
              reportMeta={activeMeta}
              machineNames={selectedMachines}
              rangeLabel={rangeLabel}
              generatedAtIso={snapshotIso}
              includeSummary={includeSummary}
              includeCharts={includeCharts}
              includeTables={includeTables}
              includeDataQuality={includeDataQuality}
              rows={previewRows}
              chartSeries={chartSeries}
              isDark={false}
            />
          )}
        </div>
      </div>

      {/* Report History / Recent Exports */}
      <DataTable
        title="Recent Exports & Session History"
        subtitle="Displays exports generated in this session alongside archived telemetry reports"
        columns={historyColumns}
        rows={history}
        rowKey={(r) => r.id}
      />
    </div>
  )
}
