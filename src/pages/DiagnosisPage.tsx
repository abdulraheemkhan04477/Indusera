import {
  AlertTriangle,
  BrainCircuit,
  CheckCircle2,
  Cpu,
  Play,
  Radio,
  ShieldAlert,
  Wifi,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { Badge } from '../components/ui/Badge'
import { Card } from '../components/ui/Card'
import { DataTable, type DataTableColumn } from '../components/ui/DataTable'
import { EmptyState, LoadingSkeletonGrid } from '../components/ui/EmptyState'
import { PageHeader } from '../components/ui/PageHeader'
import { StatusBadge } from '../components/ui/StatusBadge'
import { SCADA_MACHINES_META } from '../demo/demoData'
import {
  getDiagnosisData,
  getMachineHealthProfiles,
  getSnapshotTimestampLabel,
  useTelemetrySync,
} from '../services/telemetryService'
import type {
  DataViewMode,
  ScadaMachineId,
  SymptomMatrixRow,
} from '../types/telemetry'

export function DiagnosisPage() {
  const syncRevision = useTelemetrySync()
  const [viewMode, setViewMode] = useState<DataViewMode>('ready')
  const [selectedMachineId, setSelectedMachineId] =
    useState<ScadaMachineId>('pump-01')
  const [evaluatedAt, setEvaluatedAt] = useState<string>(() =>
    getSnapshotTimestampLabel(),
  )

  const healthProfiles = useMemo(() => {
    void syncRevision
    return getMachineHealthProfiles().data
  }, [syncRevision])
  const diagResult = useMemo(() => {
    void syncRevision
    return getDiagnosisData(selectedMachineId)
  }, [selectedMachineId, syncRevision])

  const activeHealth = healthProfiles.find(
    (p) => p.machineId === selectedMachineId,
  )
  const { finding, matrix, timeline, device } = diagResult.data

  const handleRunRuleDiagnosis = () => {
    setEvaluatedAt(
      `Evaluated at ${new Date().toLocaleTimeString()}`,
    )
  }

  const matrixColumns: DataTableColumn<SymptomMatrixRow>[] = [
    {
      key: 'symptom',
      header: 'Symptom Pattern',
      render: (r) => (
        <span className="font-semibold text-slate-900 dark:text-white">
          {r.symptomPattern}
        </span>
      ),
    },
    {
      key: 'rule',
      header: 'Threshold Rule Condition',
      render: (r) => (
        <span className="font-mono-tech text-[11px] text-blue-800 dark:text-blue-300">
          {r.ruleCondition}
        </span>
      ),
    },
    {
      key: 'causes',
      header: 'Engineering Causes',
      render: (r) => (
        <span className="text-slate-600 dark:text-slate-300">
          {r.engineeringCauses}
        </span>
      ),
    },
    {
      key: 'check',
      header: 'Recommended Check',
      render: (r) => (
        <span className="text-slate-600 dark:text-slate-300">
          {r.recommendedCheck}
        </span>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        overline="PREDICTIVE MAINTENANCE • RULE-BASED FAULT DIAGNOSIS"
        title="Fault Diagnosis"
        subtitle="Deterministic threshold-rule fault isolation, symptom-to-cause matrix, and ESP32/MQTT device health."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={viewMode}
              onChange={(e) => setViewMode(e.target.value as DataViewMode)}
              aria-label="Preview diagnosis state"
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
              onClick={handleRunRuleDiagnosis}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A8A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#172554]"
            >
              <Play className="h-3.5 w-3.5" />
              <span>Run Rule-Based Diagnosis</span>
            </button>
          </div>
        }
      />

      {/* Machine Selector */}
      <div
        role="tablist"
        aria-label="Select machine for rule diagnosis"
        className="flex flex-wrap gap-2"
      >
        {SCADA_MACHINES_META.map((m) => {
          const active = m.id === selectedMachineId
          const profile = healthProfiles.find((h) => h.machineId === m.id)
          const dotColor =
            profile?.status === 'Warning' ? 'bg-amber-500' : 'bg-emerald-500'
          return (
            <button
              key={m.id}
              role="tab"
              aria-selected={active}
              type="button"
              onClick={() => setSelectedMachineId(m.id)}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                active
                  ? 'bg-[#1E3A8A] text-white shadow-xs'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              <span className={`h-2 w-2 rounded-full ${dotColor}`} aria-hidden="true" />
              <span>{m.name}</span>
              <span className="font-mono-tech text-[10px] opacity-80">
                ({m.code})
              </span>
            </button>
          )
        })}
      </div>

      {viewMode === 'loading' && <LoadingSkeletonGrid />}
      {viewMode === 'empty' && (
        <EmptyState
          variant="empty"
          title="No Rule Evaluation Records"
          description="Select a machine or restore the static telemetry snapshot."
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
          title="Diagnosis Engine Unavailable"
          description="Could not evaluate rule thresholds against sensor snapshot."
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
          description="Ubuntu Linux Gateway MQTT feed is disconnected. Waiting for telemetry stream."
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

      {viewMode === 'ready' && finding && device && (
        <>
          {/* Rule-Based Diagnosis Summary Banner */}
          <Card className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-xs">
            <div className="flex items-center gap-2.5">
              <ShieldAlert className="h-4 w-4 text-blue-800 dark:text-blue-400" />
              <span>
                <strong>Rule Engine Summary:</strong> Evaluated{' '}
                <span className="font-mono-tech font-semibold">
                  {activeHealth?.sensors.length ?? 0}
                </span>{' '}
                sensors on{' '}
                <span className="font-semibold">{activeHealth?.name}</span>{' '}
                against static operating thresholds.
              </span>
            </div>
            <span className="font-mono-tech text-[11px] text-slate-500">
              {evaluatedAt}
            </span>
          </Card>

          {/* Diagnosis Result Card */}
          <Card
            className={`p-5 ${
              finding.severity === 'Warning'
                ? 'border-amber-300 bg-amber-50/30 dark:border-amber-800 dark:bg-amber-950/15'
                : ''
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={finding.severity} />
                  <Badge tone="info">{finding.ruleMatch}</Badge>
                  <span className="font-mono-tech text-[11px] text-slate-500">
                    {finding.id}
                  </span>
                </div>
                <h2 className="mt-2 text-base font-bold text-slate-900 dark:text-white">
                  {finding.finding}
                </h2>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
              {/* Evidence */}
              <div>
                <h3 className="text-xs font-bold tracking-wider text-slate-500 uppercase">
                  Sensor Evidence vs Thresholds
                </h3>
                <ul className="mt-2 space-y-2 text-xs">
                  {finding.evidence.map((ev) => (
                    <li
                      key={ev.sensorLabel}
                      className={`flex items-center justify-between rounded-lg border px-3 py-2 ${
                        ev.breached
                          ? 'border-amber-300 bg-amber-50/70 dark:border-amber-800 dark:bg-amber-950/30'
                          : 'border-slate-200 bg-slate-50/80 dark:border-slate-800 dark:bg-slate-800/40'
                      }`}
                    >
                      <span className="font-mono-tech font-semibold text-slate-800 dark:text-slate-200">
                        {ev.sensorLabel}
                      </span>
                      <span className="font-mono-tech text-right">
                        <strong
                          className={
                            ev.breached
                              ? 'text-amber-700 dark:text-amber-300'
                              : 'text-slate-900 dark:text-white'
                          }
                        >
                          {ev.observed}
                        </strong>{' '}
                        <span className="text-[10px] text-slate-500">
                          (limit {ev.threshold})
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Ranked Possible Causes */}
              <div>
                <h3 className="text-xs font-bold tracking-wider text-slate-500 uppercase">
                  Possible Engineering Causes (Ranked)
                </h3>
                <ol className="mt-2 list-decimal space-y-2 pl-4 text-xs text-slate-700 dark:text-slate-300">
                  {finding.possibleCauses.map((cause) => (
                    <li key={cause} className="leading-snug">
                      {cause}
                    </li>
                  ))}
                </ol>
              </div>

              {/* Recommended Checks & Action */}
              <div className="flex flex-col justify-between">
                <div>
                  <h3 className="text-xs font-bold tracking-wider text-slate-500 uppercase">
                    Recommended Checks
                  </h3>
                  <ul className="mt-2 space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                    {finding.recommendedChecks.map((chk) => (
                      <li key={chk} className="flex items-start gap-1.5">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                        <span>{chk}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-4 rounded-lg border border-blue-200 bg-blue-50/70 p-3 text-xs dark:border-blue-900 dark:bg-blue-950/30">
                  <p className="font-bold text-blue-900 dark:text-blue-200">
                    Recommended Action
                  </p>
                  <p className="mt-0.5 text-slate-700 dark:text-slate-300">
                    {finding.recommendedAction}
                  </p>
                </div>
              </div>
            </div>
          </Card>

          {/* Symptom-to-Cause Matrix Table */}
          <DataTable
            title={`Symptom-to-Cause Rule Matrix (${selectedMachineId})`}
            subtitle="Deterministic multi-sensor rules defined for this equipment class"
            columns={matrixColumns}
            rows={matrix}
            rowKey={(r) => r.id}
          />

          {/* Diagnostic Timeline + Device Diagnostics Block */}
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            {/* Past Findings Timeline */}
            <Card className="p-5">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Diagnostic Timeline (Past Findings)
              </h3>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Historical rule triggers and acknowledgement/resolution status
              </p>

              <ul className="mt-4 space-y-3">
                {timeline.map((item) => (
                  <li
                    key={item.id}
                    className="rounded-xl border border-slate-200 p-3.5 text-xs dark:border-slate-800"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 font-semibold text-slate-900 dark:text-white">
                        {item.severity === 'Warning' ? (
                          <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                        ) : (
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                        )}
                        {item.finding}
                      </span>
                      <span className="font-mono-tech text-[10px] text-slate-500">
                        {item.timestamp}
                      </span>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <Badge tone={item.acknowledged ? 'info' : 'neutral'}>
                        {item.acknowledged ? 'Acknowledged' : 'Unacknowledged'}
                      </Badge>
                      <Badge tone={item.resolved ? 'healthy' : 'attention'}>
                        {item.resolved ? 'Resolved' : 'Open'}
                      </Badge>
                      <span className="text-[11px] text-slate-500">
                        Owner: {item.owner}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            </Card>

            {/* Device Diagnostics Block */}
            <Card className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Device &amp; Telemetry Link Diagnostics
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Edge ESP32 node health and Ubuntu Linux Gateway MQTT state
                  </p>
                </div>
                <Badge tone="healthy" dot>
                  {device.mqttState}
                </Badge>
              </div>

              <dl className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
                <div className="rounded-lg bg-slate-50 p-2.5 dark:bg-slate-800/50">
                  <dt className="text-[10px] text-slate-500">Node &amp; Uptime</dt>
                  <dd className="font-mono-tech mt-0.5 flex items-center gap-1 font-semibold">
                    <Cpu className="h-3.5 w-3.5 text-blue-700" />
                    {device.nodeId} • {device.nodeUptime}
                  </dd>
                </div>
                <div className="rounded-lg bg-slate-50 p-2.5 dark:bg-slate-800/50">
                  <dt className="text-[10px] text-slate-500">Wi-Fi RSSI</dt>
                  <dd className="font-mono-tech mt-0.5 flex items-center gap-1 font-semibold text-emerald-600">
                    <Wifi className="h-3.5 w-3.5" />
                    {device.wifiRssiDbm} dBm
                  </dd>
                </div>
                <div className="rounded-lg bg-slate-50 p-2.5 dark:bg-slate-800/50">
                  <dt className="text-[10px] text-slate-500">Last Message Time</dt>
                  <dd className="font-mono-tech mt-0.5 font-semibold">
                    {device.lastMessageTime}
                  </dd>
                </div>
                <div className="rounded-lg bg-slate-50 p-2.5 dark:bg-slate-800/50">
                  <dt className="text-[10px] text-slate-500">Publish Success / Fail</dt>
                  <dd className="font-mono-tech mt-0.5 flex items-center gap-1 font-semibold">
                    <Radio className="h-3.5 w-3.5 text-teal-600" />
                    {device.publishSuccessCount.toLocaleString()} /{' '}
                    <span className="text-amber-600">
                      {device.publishFailCount}
                    </span>
                  </dd>
                </div>
              </dl>

              <div className="mt-4">
                <p className="mb-2 text-[11px] font-semibold text-slate-500 uppercase">
                  Per-Sensor Hardware Connection Status
                </p>
                <div className="space-y-1.5 text-xs">
                  {device.sensorStatuses.map((s) => (
                    <div
                      key={s.sensorKey}
                      className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-1.5 dark:border-slate-800"
                    >
                      <span className="font-medium text-slate-800 dark:text-slate-200">
                        {s.label}{' '}
                        <span className="font-mono-tech text-[10px] text-slate-400">
                          ({s.bus})
                        </span>
                      </span>
                      <Badge tone={s.connected ? 'healthy' : 'neutral'} dot>
                        {s.connected
                          ? `Connected (${s.lastSampleAge})`
                          : 'Not Installed / Offline'}
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>
            </Card>
          </div>

          {/* Experimental ML Section (Purple) */}
          <Card className="border-purple-200 bg-purple-50/50 p-5 dark:border-purple-900/70 dark:bg-purple-950/20">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-600/15 text-purple-700 dark:text-purple-300">
                  <BrainCircuit className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-bold text-purple-950 dark:text-purple-100">
                      Experimental Anomaly ML Workspace
                    </h3>
                    <Badge tone="info">ML model: not trained / experimental</Badge>
                  </div>
                  <p className="mt-1 text-xs text-purple-900/80 dark:text-purple-200/80">
                    Placeholder for unsupervised vibration/thermal anomaly scoring once historical labeled cycles are collected on the Ubuntu Linux Gateway.
                  </p>
                </div>
              </div>
            </div>
          </Card>
        </>
      )}
    </div>
  )
}
