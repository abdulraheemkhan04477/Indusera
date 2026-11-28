import {
  Cog,
  Cpu,
  Droplets,
  Edit3,
  LayoutGrid,
  MapPin,
  Plus,
  Power,
  Search,
  Table2,
  Wind,
  Zap,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { MachineDetailDrawer } from '../components/machines/MachineDetailDrawer'
import { MachineFormModal } from '../components/machines/MachineFormModal'
import { Card } from '../components/ui/Card'
import { DataTable, type DataTableColumn } from '../components/ui/DataTable'
import { EmptyState, LoadingSkeletonGrid } from '../components/ui/EmptyState'
import { PageHeader } from '../components/ui/PageHeader'
import { StatusBadge } from '../components/ui/StatusBadge'
import {
  getMachinesDirectory,
  saveMachineThresholds,
  toggleMachineActive,
  upsertMachineRecord,
  useTelemetrySync,
} from '../services/telemetryService'
import type {
  DataViewMode,
  MachineCategory,
  MachineDirectoryRecord,
  ScadaStatus,
  ThresholdConfig,
  UpsertMachineInput,
} from '../types/telemetry'

function TypeIcon({ type }: { type: MachineCategory }) {
  switch (type) {
    case 'motor':
      return <Zap className="h-4.5 w-4.5 text-blue-800 dark:text-blue-300" />
    case 'pump':
      return <Droplets className="h-4.5 w-4.5 text-amber-700 dark:text-amber-300" />
    case 'compressor':
      return <Wind className="h-4.5 w-4.5 text-teal-700 dark:text-teal-300" />
    case 'gearbox':
      return <Cog className="h-4.5 w-4.5 text-indigo-700 dark:text-indigo-300" />
  }
}

export function MachinesPage() {
  const syncRevision = useTelemetrySync()
  const initial = useMemo(() => {
    void syncRevision
    return getMachinesDirectory()
  }, [syncRevision])
  const machines = initial.data
  const [viewStateOverride, setViewState] = useState<DataViewMode | null>(null)
  const viewState = viewStateOverride ?? initial.mode
  const [layoutMode, setLayoutMode] = useState<'grid' | 'table'>('grid')
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState<'all' | MachineCategory>('all')
  const [statusFilter, setStatusFilter] = useState<'all' | ScadaStatus>('all')
  const [sortKey, setSortKey] = useState<string>('code')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc')

  const [detailMachineId, setDetailMachineId] = useState<string | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [editingMachine, setEditingMachine] =
    useState<MachineDirectoryRecord | null>(null)
  const [confirmDeactivate, setConfirmDeactivate] =
    useState<MachineDirectoryRecord | null>(null)

  const refreshMachines = () => {
    // Store mutation already notifies subscribers via telemetryService
  }

  const filteredMachines = useMemo(() => {
    const q = search.trim().toLowerCase()
    const list = machines.filter((m) => {
      if (typeFilter !== 'all' && m.machineType !== typeFilter) return false
      const effectiveStatus: ScadaStatus = m.active ? m.status : 'Offline'
      if (statusFilter !== 'all' && effectiveStatus !== statusFilter)
        return false
      if (!q) return true
      return (
        m.name.toLowerCase().includes(q) ||
        m.code.toLowerCase().includes(q) ||
        m.nodeId.toLowerCase().includes(q) ||
        m.location.toLowerCase().includes(q)
      )
    })

    list.sort((a, b) => {
      let cmp = 0
      switch (sortKey) {
        case 'name':
          cmp = a.name.localeCompare(b.name)
          break
        case 'type':
          cmp = a.machineType.localeCompare(b.machineType)
          break
        case 'node':
          cmp = a.nodeId.localeCompare(b.nodeId)
          break
        case 'location':
          cmp = a.location.localeCompare(b.location)
          break
        case 'status':
          cmp = (a.active ? a.status : 'Offline').localeCompare(
            b.active ? b.status : 'Offline',
          )
          break
        case 'condition':
          cmp = a.conditionIndex - b.conditionIndex
          break
        case 'alerts':
          cmp = a.activeAlertsCount - b.activeAlertsCount
          break
        case 'installed':
          cmp = a.installDate.localeCompare(b.installDate)
          break
        default:
          cmp = a.code.localeCompare(b.code)
      }
      return sortDir === 'asc' ? cmp : -cmp
    })

    return list
  }, [machines, search, typeFilter, statusFilter, sortKey, sortDir])

  const detailMachine =
    machines.find((m) => m.id === detailMachineId) ?? null

  const handleSort = (key: string) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortKey(key)
      setSortDir('asc')
    }
  }

  const handleUpsert = (input: UpsertMachineInput) => {
    const res = upsertMachineRecord(input)
    if (res.ok) {
      refreshMachines()
      return { ok: true as const }
    }
    return { ok: false as const, error: res.error }
  }

  const handleSaveThresholds = (
    machineId: string,
    thresholds: ThresholdConfig[],
  ) => {
    const res = saveMachineThresholds(machineId, thresholds)
    if (res.ok) {
      refreshMachines()
      return { ok: true as const }
    }
    return { ok: false as const, error: res.error }
  }

  const handleConfirmDeactivate = () => {
    if (!confirmDeactivate) return
    toggleMachineActive(confirmDeactivate.id, !confirmDeactivate.active)
    refreshMachines()
    setConfirmDeactivate(null)
  }

  const tableColumns: DataTableColumn<MachineDirectoryRecord>[] = [
    {
      key: 'code',
      header: 'ID',
      sortable: true,
      render: (m) => (
        <span className="font-mono-tech font-bold text-blue-800 dark:text-blue-300">
          {m.code}
        </span>
      ),
    },
    {
      key: 'name',
      header: 'Name',
      sortable: true,
      render: (m) => (
        <span className="font-semibold text-slate-900 dark:text-white">
          {m.name}
        </span>
      ),
    },
    {
      key: 'type',
      header: 'Type',
      sortable: true,
      render: (m) => (
        <span className="capitalize text-slate-600 dark:text-slate-300">
          {m.machineType}
        </span>
      ),
    },
    {
      key: 'node',
      header: 'Node',
      sortable: true,
      render: (m) => (
        <span className="font-mono-tech text-[11px]">
          {m.nodeId} ({m.nodeOnline && m.active ? 'Online' : 'Offline'})
        </span>
      ),
    },
    {
      key: 'location',
      header: 'Location',
      sortable: true,
      render: (m) => (
        <span className="text-slate-600 dark:text-slate-300">{m.location}</span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      render: (m) => <StatusBadge status={m.active ? m.status : 'Offline'} />,
    },
    {
      key: 'condition',
      header: 'Cond. Index',
      sortable: true,
      render: (m) => (
        <span className="font-mono-tech font-bold">
          {m.active ? `${m.conditionIndex}%` : '—'}
        </span>
      ),
    },
    {
      key: 'alerts',
      header: 'Alerts',
      sortable: true,
      render: (m) => (
        <span className="font-mono-tech font-semibold">
          {m.activeAlertsCount}
        </span>
      ),
    },
    {
      key: 'installed',
      header: 'Installed',
      sortable: true,
      render: (m) => (
        <span className="font-mono-tech text-slate-500">{m.installDate}</span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (m) => (
        <div
          className="inline-flex items-center gap-1.5"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => {
              setEditingMachine(m)
              setFormOpen(true)
            }}
            aria-label={`Edit ${m.name}`}
            className="rounded border border-slate-200 p-1 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300"
          >
            <Edit3 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setConfirmDeactivate(m)}
            aria-label={m.active ? `Deactivate ${m.name}` : `Reactivate ${m.name}`}
            className="rounded border border-slate-200 p-1 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300"
          >
            <Power className="h-3.5 w-3.5" />
          </button>
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        overline="FLEET ASSET DIRECTORY • HUB 01"
        title="Machines"
        subtitle="Manage plant assets, assigned ESP32 nodes, sensor thresholds, and active status."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={viewState}
              onChange={(e) => setViewState(e.target.value as DataViewMode)}
              aria-label="Preview machines state"
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="ready">State: Active</option>
              <option value="loading">State: Loading</option>
              <option value="error">State: Error</option>
            </select>
            <button
              type="button"
              onClick={() => {
                setEditingMachine(null)
                setFormOpen(true)
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A8A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#172554]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Machine</span>
            </button>
          </div>
        }
      />

      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative min-w-52 flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search machine name, ID, node, zone..."
              aria-label="Search machines"
              className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pr-3 pl-8 text-xs dark:border-slate-700 dark:bg-slate-800"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) =>
              setTypeFilter(e.target.value as 'all' | MachineCategory)
            }
            aria-label="Filter by machine type"
            className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
          >
            <option value="all">All Types</option>
            <option value="motor">Motor</option>
            <option value="pump">Pump</option>
            <option value="compressor">Compressor</option>
            <option value="gearbox">Gearbox</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as 'all' | ScadaStatus)
            }
            aria-label="Filter by machine status"
            className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
          >
            <option value="all">All Statuses</option>
            <option value="Healthy">Healthy</option>
            <option value="Warning">Warning</option>
            <option value="Critical">Critical</option>
            <option value="Offline">Offline</option>
          </select>
        </div>

        {/* Grid / Table View Toggle */}
        <div
          role="group"
          aria-label="Layout toggle"
          className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800"
        >
          <button
            type="button"
            onClick={() => setLayoutMode('grid')}
            aria-pressed={layoutMode === 'grid'}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold ${
              layoutMode === 'grid'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                : 'text-slate-500'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            <span>Grid</span>
          </button>
          <button
            type="button"
            onClick={() => setLayoutMode('table')}
            aria-pressed={layoutMode === 'table'}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold ${
              layoutMode === 'table'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                : 'text-slate-500'
            }`}
          >
            <Table2 className="h-3.5 w-3.5" />
            <span>Table</span>
          </button>
        </div>
      </div>

      {viewState === 'loading' && <LoadingSkeletonGrid />}
      {viewState === 'error' && (
        <EmptyState
          variant="error"
          title="Unable to Load Machine Directory"
          description="The telemetry service returned an error fetching asset metadata."
          action={
            <button
              type="button"
              onClick={() => setViewState('ready')}
              className="rounded-lg bg-[#1E3A8A] px-3.5 py-1.5 text-xs font-semibold text-white"
            >
              Retry
            </button>
          }
        />
      )}

      {viewState === 'ready' && filteredMachines.length === 0 && (
        <EmptyState
          variant="empty"
          title="No machines match filters"
          description="Adjust search terms, machine type, or status filters to view matching industrial equipment."
          action={
            <button
              type="button"
              onClick={() => {
                setSearch('')
                setTypeFilter('all')
                setStatusFilter('all')
              }}
              className="rounded-lg bg-[#1E3A8A] px-3.5 py-1.5 text-xs font-semibold text-white"
            >
              Clear Filters
            </button>
          }
        />
      )}

      {viewState === 'ready' && filteredMachines.length > 0 && layoutMode === 'grid' && (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {filteredMachines.map((m) => (
            <Card
              key={m.id}
              hoverable
              className={`overflow-hidden ${!m.active ? 'opacity-65' : ''}`}
            >
              <div
                role="button"
                tabIndex={0}
                onClick={() => setDetailMachineId(m.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    setDetailMachineId(m.id)
                  }
                }}
                className="cursor-pointer focus:outline-none"
              >
                {/* Machine Hardware Photo Banner */}
                <div className="relative h-44 w-full overflow-hidden border-b border-slate-100 bg-slate-100 dark:border-slate-800 dark:bg-slate-800">
                  <img
                    src={m.imageUrl}
                    alt={`${m.name} (${m.code})`}
                    className="h-full w-full object-cover"
                  />
                  <div className="font-mono-tech absolute bottom-3 left-3 rounded-md bg-white/95 px-2.5 py-1 text-xs font-bold text-slate-900 shadow-xs backdrop-blur-xs dark:bg-slate-900/90 dark:text-white">
                    {m.active ? `${m.conditionIndex}% Condition Index` : 'Inactive'}
                  </div>
                  <div className="absolute top-3 right-3">
                    <StatusBadge status={m.active ? m.status : 'Offline'} />
                  </div>
                </div>

                <div className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800">
                        <TypeIcon type={m.machineType} />
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                            {m.name}
                          </h2>
                          <span className="font-mono-tech rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                            {m.code}
                          </span>
                        </div>
                        <p className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3 w-3" /> {m.location}
                          </span>
                          <span className="font-mono-tech inline-flex items-center gap-1">
                            <Cpu className="h-3 w-3" /> {m.nodeId} (
                            {m.nodeOnline && m.active ? 'Online' : 'Offline'})
                          </span>
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Machine-specific live sensors */}
                  <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    {m.sensors.map((s) => (
                      <div
                        key={s.key}
                        className="rounded-lg border border-slate-100 bg-slate-50/80 p-2.5 dark:border-slate-800 dark:bg-slate-800/50"
                      >
                        <p className="truncate text-[10px] text-slate-500">
                          {s.label}
                        </p>
                        <p className="font-mono-tech mt-0.5 text-sm font-bold text-slate-900 dark:text-white">
                          {!m.active || s.currentValue === null
                            ? '—'
                            : s.currentValue}
                          {m.active && s.currentValue !== null && (
                            <span className="ml-0.5 text-[10px] font-normal text-slate-500">
                              {s.unit}
                            </span>
                          )}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-[11px] dark:border-slate-800">
                    <div className="flex flex-wrap gap-3 text-slate-500">
                      <span>
                        Alerts:{' '}
                        <strong className="font-mono-tech text-slate-900 dark:text-white">
                          {m.activeAlertsCount}
                        </strong>
                      </span>
                      <span>
                        Last Maint.:{' '}
                        <strong className="font-mono-tech text-slate-700 dark:text-slate-300">
                          {m.lastMaintenanceDate}
                        </strong>
                      </span>
                    </div>

                    <div
                      className="flex items-center gap-2"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setEditingMachine(m)
                          setFormOpen(true)
                        }}
                        className="rounded border border-slate-200 px-2 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeactivate(m)}
                        className="rounded border border-slate-200 px-2 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300"
                      >
                        {m.active ? 'Deactivate' : 'Reactivate'}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {viewState === 'ready' && filteredMachines.length > 0 && layoutMode === 'table' && (
        <DataTable
          title="Machines Directory Table"
          subtitle="Click any row to open the 5-tab machine details drawer"
          columns={tableColumns}
          rows={filteredMachines}
          rowKey={(m) => m.id}
          sortKey={sortKey}
          sortDirection={sortDir}
          onSort={handleSort}
          onRowClick={(m) => setDetailMachineId(m.id)}
        />
      )}

      {/* 5-Tab Machine Details Drawer */}
      <MachineDetailDrawer
        key={detailMachine?.id ?? 'closed'}
        machine={detailMachine}
        onClose={() => setDetailMachineId(null)}
        onSaveThresholds={handleSaveThresholds}
      />

      {/* Add / Edit Machine Modal */}
      <MachineFormModal
        key={`${formOpen}-${editingMachine?.id ?? 'new'}`}
        open={formOpen}
        editingMachine={editingMachine}
        existingMachines={machines}
        onClose={() => setFormOpen(false)}
        onSubmit={handleUpsert}
      />

      {/* Soft-Deactivate Confirmation Dialog */}
      {confirmDeactivate && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="deactivate-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-slate-900">
            <h3
              id="deactivate-title"
              className="text-base font-bold text-slate-900 dark:text-white"
            >
              {confirmDeactivate.active
                ? `Deactivate ${confirmDeactivate.name} (${confirmDeactivate.code})?`
                : `Reactivate ${confirmDeactivate.name} (${confirmDeactivate.code})?`}
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {confirmDeactivate.active
                ? 'Soft-deactivation marks the asset offline in monitoring views while preserving all historical telemetry, alerts, and maintenance logs.'
                : 'Reactivating this machine restores live monitoring status and threshold evaluation.'}
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeactivate(null)}
                className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeactivate}
                className="rounded-lg bg-[#1E3A8A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#172554]"
              >
                {confirmDeactivate.active ? 'Confirm Deactivate' : 'Confirm Reactivate'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
