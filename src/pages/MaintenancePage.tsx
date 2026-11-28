import {
  Calendar as CalendarIcon,
  Clock,
  Plus,
  Wrench,
  X,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { Badge, type BadgeTone } from '../components/ui/Badge'
import { Card } from '../components/ui/Card'
import { DataTable, type DataTableColumn } from '../components/ui/DataTable'
import { EmptyState, LoadingSkeletonGrid } from '../components/ui/EmptyState'
import { PageHeader } from '../components/ui/PageHeader'
import { StatCard } from '../components/ui/StatCard'
import { SCADA_MACHINES_META, relativeDate } from '../demo/demoData'
import {
  createMaintenanceRecord,
  getMaintenanceData,
  useTelemetrySync,
} from '../services/telemetryService'
import type {
  CreateMaintenanceInput,
  DataViewMode,
  MaintenancePriority,
  MaintenanceRecommendation,
  MaintenanceRecord,
  MaintenanceType,
  ScadaMachineId,
} from '../types/telemetry'

type MaintenanceTab =
  | 'calendar'
  | 'upcoming'
  | 'overdue'
  | 'completed'
  | 'history'

const TYPE_COLORS: Record<MaintenanceType, string> = {
  Preventive:
    'border-blue-200 bg-blue-50 text-blue-900 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-200',
  Corrective:
    'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200',
  Inspection:
    'border-purple-200 bg-purple-50 text-purple-900 dark:border-purple-800 dark:bg-purple-950/60 dark:text-purple-200',
}

const PRIORITY_TONE: Record<MaintenancePriority, BadgeTone> = {
  Low: 'neutral',
  Medium: 'info',
  High: 'attention',
  Critical: 'critical',
}

export function MaintenancePage() {
  const syncRevision = useTelemetrySync()
  const initial = useMemo(() => {
    void syncRevision
    return getMaintenanceData()
  }, [syncRevision])
  const [viewModeOverride, setViewMode] = useState<DataViewMode | null>(null)
  const viewMode = viewModeOverride ?? initial.mode
  const records = initial.data.records
  const recommendations = initial.data.recommendations

  const [activeTab, setActiveTab] = useState<MaintenanceTab>('upcoming')
  const [selectedRecord, setSelectedRecord] =
    useState<MaintenanceRecord | null>(null)
  const [historyMachineFilter, setHistoryMachineFilter] = useState<
    ScadaMachineId | 'all'
  >('all')

  // Create Maintenance Record Drawer State
  const [createOpen, setCreateOpen] = useState(false)
  const [formErrors, setFormErrors] = useState<Record<string, string>>({})
  const [form, setForm] = useState<CreateMaintenanceInput>({
    machineId: 'pump-01',
    type: 'Corrective',
    priority: 'High',
    title: '',
    description: '',
    scheduledDate: relativeDate(2),
    assignee: 'Marcus Chen',
    estimatedDurationHours: 2.0,
    partsUsed: '',
    linkedAlertId: '',
  })

  // KPIs derived from records
  const kpis = useMemo(() => {
    const upcoming = records.filter((r) => r.status === 'Upcoming').length
    const overdue = records.filter((r) => r.status === 'Overdue').length
    const completed = records.filter((r) => r.status === 'Completed').length
    const preventive = records.filter((r) => r.type === 'Preventive').length
    const corrective = records.filter((r) => r.type === 'Corrective').length
    const totalHours = records.reduce(
      (sum, r) => sum + (r.actualDurationHours ?? r.estimatedDurationHours),
      0,
    )
    return {
      upcoming,
      overdue,
      completed,
      ratio: `${preventive}:${corrective}`,
      totalHours: totalHours.toFixed(1),
    }
  }, [records])

  const filteredTasks = useMemo(() => {
    if (activeTab === 'upcoming') {
      return records.filter((r) => r.status === 'Upcoming')
    }
    if (activeTab === 'overdue') {
      return records.filter((r) => r.status === 'Overdue')
    }
    if (activeTab === 'completed') {
      return records.filter((r) => r.status === 'Completed')
    }
    return records
  }, [records, activeTab])

  const historyRecords = useMemo(() => {
    return records.filter(
      (r) =>
        historyMachineFilter === 'all' || r.machineId === historyMachineFilter,
    )
  }, [records, historyMachineFilter])

  // November 2026 calendar grid (Nov 1 2026 = Sunday)
  const calendarDays = useMemo(() => {
    return Array.from({ length: 30 }, (_, idx) => {
      const day = idx + 1
      const dateStr = `2026-11-${String(day).padStart(2, '0')}`
      const dayEvents = records.filter((r) => r.scheduledDate === dateStr)
      return { day, dateStr, dayEvents }
    })
  }, [records])

  const openFromRecommendation = (rec: MaintenanceRecommendation) => {
    setForm({
      machineId: rec.machineId,
      type: rec.recommendedType,
      priority: rec.priority,
      title: rec.title,
      description: `${rec.reason} Evidence: ${rec.sensorEvidence}`,
      scheduledDate: relativeDate(2),
      assignee: 'Marcus Chen',
      estimatedDurationHours: 2.0,
      partsUsed: '',
      linkedAlertId: rec.machineId === 'pump-01' ? 'ALT-1049' : '',
    })
    setFormErrors({})
    setCreateOpen(true)
  }

  const handleSubmitCreate = (e: React.FormEvent) => {
    e.preventDefault()
    const errors: Record<string, string> = {}
    if (!form.title.trim()) errors.title = 'Title is required'
    if (!form.description.trim())
      errors.description = 'Description is required'
    if (!form.scheduledDate) errors.scheduledDate = 'Scheduled date is required'
    if (!form.assignee.trim()) errors.assignee = 'Assignee is required'
    if (
      Number.isNaN(form.estimatedDurationHours) ||
      form.estimatedDurationHours <= 0
    ) {
      errors.estimatedDurationHours = 'Duration must be > 0'
    }

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors)
      return
    }

    const res = createMaintenanceRecord(form)
    if (res.mode === 'ready') {
      setCreateOpen(false)
      setActiveTab('upcoming')
      setFormErrors({})
    }
  }

  const columns: DataTableColumn<MaintenanceRecord>[] = [
    {
      key: 'id',
      header: 'ID',
      render: (r) => (
        <span className="font-mono-tech font-bold text-blue-800 dark:text-blue-300">
          {r.id}
        </span>
      ),
    },
    {
      key: 'machine',
      header: 'Machine',
      render: (r) => (
        <div>
          <p className="font-semibold text-slate-900 dark:text-white">
            {r.machineName}
          </p>
          <p className="truncate text-[11px] text-slate-500">{r.title}</p>
        </div>
      ),
    },
    {
      key: 'type',
      header: 'Type',
      render: (r) => (
        <span
          className={`inline-block rounded-full border px-2 py-0.5 text-[11px] font-semibold ${TYPE_COLORS[r.type]}`}
        >
          {r.type}
        </span>
      ),
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (r) => <Badge tone={PRIORITY_TONE[r.priority]}>{r.priority}</Badge>,
    },
    {
      key: 'assignee',
      header: 'Assigned Engineer',
      render: (r) => (
        <span className="text-slate-700 dark:text-slate-300">{r.assignee}</span>
      ),
    },
    {
      key: 'due',
      header: 'Due Date',
      render: (r) => (
        <span className="font-mono-tech text-slate-600 dark:text-slate-300">
          {r.scheduledDate}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => (
        <Badge
          tone={
            r.status === 'Overdue'
              ? 'critical'
              : r.status === 'Completed'
                ? 'healthy'
                : 'info'
          }
          dot
        >
          {r.status}
        </Badge>
      ),
    },
    {
      key: 'alert',
      header: 'Linked Alert',
      render: (r) => (
        <span className="font-mono-tech text-[11px] text-slate-500">
          {r.linkedAlertId ?? '—'}
        </span>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        overline="OPERATIONS • PREDICTIVE & PREVENTIVE WORK ORDERS"
        title="Maintenance Management"
        subtitle="Work order scheduling, calendar planning, runtime-hour history, and rule-based recommendations."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={viewMode}
              onChange={(e) => setViewMode(e.target.value as DataViewMode)}
              aria-label="Preview maintenance data state"
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="ready">State: Active</option>
              <option value="loading">State: Loading</option>
              <option value="empty">State: Empty</option>
              <option value="error">State: Error</option>
              <option value="disconnected">State: Disconnected</option>
            </select>
            <button
              type="button"
              onClick={() => {
                setFormErrors({})
                setCreateOpen(true)
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A8A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#172554]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Create Maintenance Record</span>
            </button>
          </div>
        }
      />

      {viewMode === 'loading' && <LoadingSkeletonGrid />}
      {viewMode === 'empty' && (
        <EmptyState
          variant="empty"
          title="No Maintenance Records Found"
          description="Create a maintenance record or restore the prototype schedule."
          action={
            <button
              type="button"
              onClick={() => setViewMode('ready')}
              className="rounded-lg bg-[#1E3A8A] px-3.5 py-1.5 text-xs font-semibold text-white"
            >
              Restore Schedule
            </button>
          }
        />
      )}
      {viewMode === 'error' && (
        <EmptyState
          variant="error"
          title="Maintenance Service Unavailable"
          description="Could not fetch work order records from the data service layer."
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
          description="Gateway sync is offline. Reconnect gateway to resume live maintenance updates."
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

      {viewMode === 'ready' && (
        <>
          {/* 5 KPI Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <StatCard
              label="Upcoming"
              value={String(kpis.upcoming)}
              subtitle="Scheduled active tasks"
            />
            <StatCard
              label="Overdue"
              value={String(kpis.overdue)}
              accent={kpis.overdue > 0 ? 'critical' : 'healthy'}
              subtitle="Requires immediate attention"
            />
            <StatCard
              label="Completed This Month"
              value={String(kpis.completed)}
              accent="healthy"
              subtitle="Signed off & verified"
            />
            <StatCard
              label="Preventive : Corrective"
              value={kpis.ratio}
              accent="analytics"
              subtitle="Work order mix ratio"
            />
            <StatCard
              label="Total Maintenance Hours"
              value={kpis.totalHours}
              unit="hrs"
              subtitle="Estimated + logged labor"
            />
          </div>

          {/* 5 Tabs */}
          <div
            role="tablist"
            aria-label="Maintenance sections"
            className="flex flex-wrap gap-2 border-b border-slate-200 pb-3 dark:border-slate-800"
          >
            {(
              [
                { id: 'calendar', label: 'Calendar' },
                { id: 'upcoming', label: `Upcoming (${kpis.upcoming})` },
                { id: 'overdue', label: `Overdue (${kpis.overdue})` },
                { id: 'completed', label: `Completed (${kpis.completed})` },
                { id: 'history', label: 'History' },
              ] as Array<{ id: MaintenanceTab; label: string }>
            ).map((tab) => (
              <button
                key={tab.id}
                role="tab"
                aria-selected={activeTab === tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                  activeTab === tab.id
                    ? 'bg-[#1E3A8A] text-white'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Calendar Tab */}
          {activeTab === 'calendar' && (
            <Card className="p-5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <CalendarIcon className="h-4 w-4 text-blue-800 dark:text-blue-400" />
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                    November 2026 — Maintenance Schedule
                  </h2>
                </div>
                <div className="flex flex-wrap gap-2 text-[11px]">
                  <span className={`rounded-full border px-2 py-0.5 font-semibold ${TYPE_COLORS.Preventive}`}>
                    Preventive
                  </span>
                  <span className={`rounded-full border px-2 py-0.5 font-semibold ${TYPE_COLORS.Corrective}`}>
                    Corrective
                  </span>
                  <span className={`rounded-full border px-2 py-0.5 font-semibold ${TYPE_COLORS.Inspection}`}>
                    Inspection
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-7 gap-2 text-center text-[11px] font-semibold text-slate-400">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                  <div key={d} className="py-1">
                    {d}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
                {calendarDays.map((cell) => (
                  <div
                    key={cell.dateStr}
                    className="min-h-24 rounded-lg border border-slate-200/80 bg-slate-50/50 p-2 dark:border-slate-800 dark:bg-slate-950/40"
                  >
                    <p className="font-mono-tech text-[11px] font-semibold text-slate-500">
                      {cell.day}
                    </p>
                    <div className="mt-1 space-y-1">
                      {cell.dayEvents.map((ev) => (
                        <button
                          key={ev.id}
                          type="button"
                          onClick={() => setSelectedRecord(ev)}
                          className={`block w-full truncate rounded border px-1.5 py-1 text-left text-[10px] font-semibold transition-opacity hover:opacity-85 ${TYPE_COLORS[ev.type]}`}
                        >
                          {ev.id}: {ev.machineId}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* Task Table Tabs */}
          {(activeTab === 'upcoming' ||
            activeTab === 'overdue' ||
            activeTab === 'completed') && (
            <DataTable
              title={`${activeTab[0].toUpperCase()}${activeTab.slice(1)} Work Orders`}
              subtitle="Click any row to inspect work order specifications and parts"
              columns={columns}
              rows={filteredTasks}
              rowKey={(r) => r.id}
              onRowClick={setSelectedRecord}
            />
          )}

          {/* History Timeline Tab */}
          {activeTab === 'history' && (
            <Card className="p-5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                    Per-Machine Maintenance History Timeline
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Chronological service events with cumulative runtime hours at service
                  </p>
                </div>
                <select
                  value={historyMachineFilter}
                  onChange={(e) =>
                    setHistoryMachineFilter(
                      e.target.value as ScadaMachineId | 'all',
                    )
                  }
                  aria-label="Filter timeline by machine"
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value="all">All Machines</option>
                  {SCADA_MACHINES_META.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.code})
                    </option>
                  ))}
                </select>
              </div>

              <ol className="space-y-3 border-l-2 border-slate-200 pl-4 dark:border-slate-800">
                {historyRecords.map((rec) => (
                  <li key={rec.id} className="relative rounded-xl border border-slate-200 p-3.5 dark:border-slate-800">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono-tech text-xs font-bold text-blue-800 dark:text-blue-300">
                          {rec.id}
                        </span>
                        <span className="text-xs font-bold text-slate-900 dark:text-white">
                          {rec.title}
                        </span>
                      </div>
                      <span className="font-mono-tech flex items-center gap-1 text-[11px] text-slate-500">
                        <Clock className="h-3 w-3" />
                        {rec.runtimeHoursAtService} runtime hrs • {rec.scheduledDate}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                      {rec.machineName} • {rec.assignee} • Parts: {rec.partsUsed}
                    </p>
                  </li>
                ))}
              </ol>
            </Card>
          )}

          {/* Rule-Based Recommended Maintenance Panel */}
          <Card className="p-5">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  Recommended Maintenance (Rule-Based Conditions)
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Generated from threshold rules and runtime milestones — click to schedule
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
              {recommendations.map((rec) => (
                <div
                  key={rec.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900 dark:text-white">
                        {rec.machineName}
                      </span>
                      <Badge tone={PRIORITY_TONE[rec.priority]}>
                        {rec.priority}
                      </Badge>
                    </div>
                    <p className="mt-1.5 text-xs font-semibold text-blue-900 dark:text-blue-300">
                      {rec.title}
                    </p>
                    <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-300">
                      {rec.reason}
                    </p>
                    <p className="font-mono-tech mt-2 rounded bg-white px-2 py-1 text-[10px] text-slate-600 dark:bg-slate-900 dark:text-slate-300">
                      {rec.sensorEvidence}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => openFromRecommendation(rec)}
                    className="mt-3 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#1E3A8A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#172554]"
                  >
                    <Wrench className="h-3.5 w-3.5" />
                    <span>Schedule Work Order</span>
                  </button>
                </div>
              ))}
            </div>
          </Card>
        </>
      )}

      {/* Detail Drawer */}
      {selectedRecord && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Maintenance work order detail"
        >
          <div className="flex h-full w-full max-w-md flex-col justify-between border-l border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="space-y-4 overflow-y-auto">
              <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
                <div>
                  <span className="font-mono-tech text-xs font-bold text-blue-800 dark:text-blue-300">
                    {selectedRecord.id}
                  </span>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    {selectedRecord.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedRecord(null)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                  aria-label="Close work order drawer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                <Badge tone={PRIORITY_TONE[selectedRecord.priority]}>
                  Priority: {selectedRecord.priority}
                </Badge>
                <Badge tone="info">{selectedRecord.type}</Badge>
                <Badge tone="neutral">{selectedRecord.status}</Badge>
              </div>

              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {selectedRecord.description}
              </p>

              <dl className="space-y-2 rounded-xl bg-slate-50 p-4 text-xs dark:bg-slate-800/50">
                <div className="flex justify-between">
                  <dt className="text-slate-500">Machine</dt>
                  <dd className="font-semibold">{selectedRecord.machineName}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Assigned Engineer</dt>
                  <dd className="font-semibold">{selectedRecord.assignee}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Scheduled Date</dt>
                  <dd className="font-mono-tech font-semibold">
                    {selectedRecord.scheduledDate}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Est. Duration</dt>
                  <dd className="font-mono-tech font-semibold">
                    {selectedRecord.estimatedDurationHours} hrs
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Runtime at Service</dt>
                  <dd className="font-mono-tech font-semibold">
                    {selectedRecord.runtimeHoursAtService} hrs
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Parts Used</dt>
                  <dd className="text-right font-semibold">
                    {selectedRecord.partsUsed}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Linked Alert</dt>
                  <dd className="font-mono-tech font-semibold">
                    {selectedRecord.linkedAlertId ?? '—'}
                  </dd>
                </div>
              </dl>
            </div>

            <button
              type="button"
              onClick={() => setSelectedRecord(null)}
              className="mt-4 w-full rounded-lg bg-[#1E3A8A] py-2 text-xs font-semibold text-white hover:bg-[#172554]"
            >
              Close Details
            </button>
          </div>
        </div>
      )}

      {/* Create Maintenance Record Drawer */}
      {createOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Create maintenance record"
        >
          <form
            onSubmit={handleSubmitCreate}
            className="flex h-full w-full max-w-lg flex-col justify-between border-l border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="space-y-3 overflow-y-auto pr-1">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      Create Maintenance Record
                    </h3>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Submits directly to telemetryService.createMaintenanceRecord()
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                  aria-label="Close create record drawer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <label className="text-xs">
                  <span className="font-semibold text-slate-600 dark:text-slate-300">
                    Machine
                  </span>
                  <select
                    value={form.machineId}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        machineId: e.target.value as ScadaMachineId,
                      }))
                    }
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                  >
                    {SCADA_MACHINES_META.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="text-xs">
                  <span className="font-semibold text-slate-600 dark:text-slate-300">
                    Type
                  </span>
                  <select
                    value={form.type}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        type: e.target.value as MaintenanceType,
                      }))
                    }
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                  >
                    <option value="Preventive">Preventive</option>
                    <option value="Corrective">Corrective</option>
                    <option value="Inspection">Inspection</option>
                  </select>
                </label>

                <label className="text-xs">
                  <span className="font-semibold text-slate-600 dark:text-slate-300">
                    Priority
                  </span>
                  <select
                    value={form.priority}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        priority: e.target.value as MaintenancePriority,
                      }))
                    }
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Critical">Critical</option>
                  </select>
                </label>
              </div>

              <label className="block text-xs">
                <span className="font-semibold text-slate-600 dark:text-slate-300">
                  Title *
                </span>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, title: e.target.value }))
                  }
                  placeholder="e.g. Inspect coolant sleeve & mechanical seal"
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                />
                {formErrors.title && (
                  <span className="text-[11px] text-rose-600">
                    {formErrors.title}
                  </span>
                )}
              </label>

              <label className="block text-xs">
                <span className="font-semibold text-slate-600 dark:text-slate-300">
                  Description *
                </span>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, description: e.target.value }))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                />
                {formErrors.description && (
                  <span className="text-[11px] text-rose-600">
                    {formErrors.description}
                  </span>
                )}
              </label>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="text-xs">
                  <span className="font-semibold text-slate-600 dark:text-slate-300">
                    Scheduled Date *
                  </span>
                  <input
                    type="date"
                    value={form.scheduledDate}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, scheduledDate: e.target.value }))
                    }
                    className="font-mono-tech mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                  />
                  {formErrors.scheduledDate && (
                    <span className="text-[11px] text-rose-600">
                      {formErrors.scheduledDate}
                    </span>
                  )}
                </label>

                <label className="text-xs">
                  <span className="font-semibold text-slate-600 dark:text-slate-300">
                    Assignee *
                  </span>
                  <input
                    type="text"
                    value={form.assignee}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, assignee: e.target.value }))
                    }
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                  />
                  {formErrors.assignee && (
                    <span className="text-[11px] text-rose-600">
                      {formErrors.assignee}
                    </span>
                  )}
                </label>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="text-xs">
                  <span className="font-semibold text-slate-600 dark:text-slate-300">
                    Estimated Duration (hrs) *
                  </span>
                  <input
                    type="number"
                    step="0.5"
                    min="0.5"
                    value={form.estimatedDurationHours}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        estimatedDurationHours: Number(e.target.value),
                      }))
                    }
                    className="font-mono-tech mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                  />
                  {formErrors.estimatedDurationHours && (
                    <span className="text-[11px] text-rose-600">
                      {formErrors.estimatedDurationHours}
                    </span>
                  )}
                </label>

                <label className="text-xs">
                  <span className="font-semibold text-slate-600 dark:text-slate-300">
                    Linked Alert ID
                  </span>
                  <input
                    type="text"
                    value={form.linkedAlertId}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, linkedAlertId: e.target.value }))
                    }
                    placeholder="e.g. ALT-1049"
                    className="font-mono-tech mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                  />
                </label>
              </div>

              <label className="block text-xs">
                <span className="font-semibold text-slate-600 dark:text-slate-300">
                  Parts Used
                </span>
                <input
                  type="text"
                  value={form.partsUsed}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, partsUsed: e.target.value }))
                  }
                  placeholder="e.g. Mechanical seal kit, O-ring"
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                />
              </label>
            </div>

            <div className="mt-4 flex gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="flex-1 rounded-lg border border-slate-200 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 rounded-lg bg-[#1E3A8A] py-2 text-xs font-semibold text-white hover:bg-[#172554]"
              >
                Save Record
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
