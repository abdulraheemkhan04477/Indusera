import { Download, Filter, Laptop, ShieldCheck } from 'lucide-react'
import { useMemo, useState } from 'react'
import { MachineGrid } from '../components/overview/MachineGrid'
import { MachineInspectModal } from '../components/overview/MachineInspectModal'
import { RecentEventsPanel } from '../components/overview/RecentEventsPanel'
import { SummaryMetricsGrid } from '../components/overview/SummaryMetricsGrid'
import { TelemetryChart } from '../components/overview/TelemetryChart'
import {
  getOverviewMachines,
  getRecentEvents,
  getSummaryMetrics,
  useTelemetrySync,
} from '../services/telemetryService'
import type {
  MachineAsset,
  MachineStatus,
  NavItemId,
} from '../types/telemetry'
import { openInduseraPdf } from '../utils/pdfReport'

interface OverviewDashboardProps {
  searchQuery: string
  isDark: boolean
  onNavigate: (id: NavItemId) => void
}

type StatusFilter = 'all' | MachineStatus

export function OverviewDashboard({
  searchQuery,
  isDark,
  onNavigate,
}: OverviewDashboardProps) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [inspectedMachine, setInspectedMachine] =
    useState<MachineAsset | null>(null)
  const syncRevision = useTelemetrySync()

  const summaryMetrics = useMemo(() => {
    void syncRevision
    return getSummaryMetrics().data
  }, [syncRevision])
  const machinesData = useMemo(() => {
    void syncRevision
    return getOverviewMachines().data
  }, [syncRevision])
  const recentEvents = useMemo(() => {
    void syncRevision
    return getRecentEvents().data
  }, [syncRevision])

  const filteredMachines = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    return machinesData.filter((machine) => {
      const matchesStatus =
        statusFilter === 'all' || machine.status === statusFilter
      if (!matchesStatus) return false
      if (!query) return true

      return (
        machine.name.toLowerCase().includes(query) ||
        machine.code.toLowerCase().includes(query) ||
        machine.nodeId.toLowerCase().includes(query) ||
        machine.model.toLowerCase().includes(query) ||
        machine.sensors.some((s) => s.label.toLowerCase().includes(query))
      )
    })
  }, [machinesData, searchQuery, statusFilter])

  const cycleFilter = () => {
    setStatusFilter((prev) =>
      prev === 'all' ? 'attention' : prev === 'attention' ? 'healthy' : 'all',
    )
  }

  const handleExportPdfSnapshot = () => {
    openInduseraPdf({
      title: 'Dashboard Fleet Telemetry Summary',
    })
  }

  return (
    <div className="space-y-6">
      {/* Clean Page Header (Stitch style) */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mb-1.5 flex flex-wrap items-center gap-2">
            <span className="font-mono-tech inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-emerald-700 uppercase dark:bg-emerald-500/15 dark:text-emerald-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Plant Hub 01 • Active Loop
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-[26px] dark:text-white">
            Welcome back, David
          </h1>
          <p className="mt-0.5 text-xs text-slate-500 sm:text-sm dark:text-slate-400">
            All 4 industrial machines are monitored and running via Ubuntu Linux Central Gateway.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('machine-health')}
            className="inline-flex items-center gap-2 rounded-lg bg-[#1E3A8A] px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#172554]"
          >
            <ShieldCheck className="h-4 w-4" />
            <span>Fleet Diagnostics</span>
          </button>

          <button
            type="button"
            onClick={cycleFilter}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Filter className="h-3.5 w-3.5" />
            <span>
              Filter:{' '}
              {statusFilter === 'all'
                ? 'All'
                : statusFilter === 'attention'
                  ? 'Attention'
                  : 'Healthy'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleExportPdfSnapshot}
            title="Open Fleet PDF Report"
            aria-label="Open telemetry PDF report"
            className="inline-flex h-8.5 w-8.5 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            <Download className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* 6 Summary Metric Cards */}
      <SummaryMetricsGrid metrics={summaryMetrics} />

      {/* 4 Machine Cards (Motor, Pump, Compressor, Gearbox) */}
      <MachineGrid
        machines={filteredMachines}
        onInspectMachine={setInspectedMachine}
      />

      {/* Chart + Recent Events Row */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.85fr_1fr]">
        <TelemetryChart isDark={isDark} />
        <RecentEventsPanel events={recentEvents} onNavigate={onNavigate} />
      </div>

      {/* Clean Single-Line Ubuntu Linux Laptop Gateway Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/90 bg-white px-4 py-3 text-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2.5 text-slate-700 dark:text-slate-300">
          <Laptop className="h-4 w-4 text-blue-800 dark:text-blue-400" />
          <span>
            <strong className="font-semibold text-slate-900 dark:text-white">
              Central Gateway:
            </strong>{' '}
            Ubuntu Linux 22.04 LTS Laptop (<span className="font-mono-tech">192.168.1.10</span>) • Mosquitto MQTT :1883 • 4x ESP32 Edge Nodes
          </span>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('communication-network')}
          className="font-semibold text-blue-800 hover:underline dark:text-blue-400"
        >
          View Network Topology →
        </button>
      </div>

      <MachineInspectModal
        machine={inspectedMachine}
        onClose={() => setInspectedMachine(null)}
      />
    </div>
  )
}
