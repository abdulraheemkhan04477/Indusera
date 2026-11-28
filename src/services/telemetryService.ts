import { useEffect, useState } from 'react'
import {
  GATEWAY_PIPELINE_NODES,
  INITIAL_NOTIFICATIONS,
  MACHINES_DATA,
  RECENT_EVENTS,
  SUMMARY_METRICS,
  TELEMETRY_SERIES_24H,
} from '../data/demoData'
import { ALERTS_LIST, type AlertRecord } from '../data/extraDemoData'
import {
  buildSuggestedThresholdsForType,
  COMMUNICATION_MONITORING_DEMO,
  DEFAULT_PLATFORM_SETTINGS,
  DEVICE_DIAGNOSTICS_DEMO,
  DIAGNOSIS_FINDINGS_DEMO,
  DIAGNOSIS_TIMELINE_DEMO,
  EDGE_NODES_DETAIL_DEMO,
  GATEWAY_LOGS_DEMO,
  GATEWAY_MONITORING_DEMO,
  getMachineImageByType,
  INITIAL_API_KEYS_DEMO,
  INITIAL_MACHINE_DIRECTORY,
  INITIAL_REPORT_EXPORTS_DEMO,
  INITIAL_USERS_DEMO,
  LIVE_MONITORING_SNAPSHOTS,
  MACHINE_HEALTH_PROFILES,
  MAINTENANCE_RECORDS_DEMO,
  MAINTENANCE_RECOMMENDATIONS_DEMO,
  relativeTimestamp,
  SCADA_MACHINES_META,
  SENSOR_ANALYTICS_DATASETS,
  SYMPTOM_MATRIX_ROWS,
} from '../demo/demoData'
import type {
  ApiKeyEntry,
  CommunicationMonitoringData,
  CreateMaintenanceInput,
  DataViewMode,
  DeviceDiagnosticsProfile,
  DiagnosisFinding,
  DiagnosisTimelineEntry,
  EdgeNodeDetail,
  GatewayLogLine,
  GatewayMonitoringData,
  HealthSensorDetail,
  LiveMachineSnapshot,
  MachineAsset,
  MachineDirectoryRecord,
  MachineHealthProfile,
  MaintenanceRecommendation,
  MaintenanceRecord,
  NotificationItem,
  PlatformSettingsState,
  PlatformUser,
  ReportExportRecord,
  ScadaMachineId,
  SensorAnalyticsDataset,
  SensorKey,
  SummaryMetric,
  SymptomMatrixRow,
  SystemEventItem,
  TelemetryPoint,
  ThresholdConfig,
  UpsertMachineInput,
  UserRole,
} from '../types/telemetry'

/* -------------------------------------------------------------------------- */
/* Single Data Mode Controller (VITE_DATA_MODE=demo | live)                   */
/* -------------------------------------------------------------------------- */

export type DataMode = 'demo' | 'live'

const RAW_DATA_MODE = (
  import.meta.env.VITE_DATA_MODE as string | undefined
)
  ?.trim()
  .toLowerCase()

export const DATA_MODE: DataMode = RAW_DATA_MODE === 'live' ? 'live' : 'demo'
export const IS_DEMO_MODE = DATA_MODE === 'demo'

export function getDataSourceFooterLabel(): string {
  return IS_DEMO_MODE ? 'Simulated data source' : 'Live gateway telemetry'
}

export interface ServiceResult<T> {
  data: T
  isDemo: boolean
  mode: DataViewMode
}

/* -------------------------------------------------------------------------- */
/* Subscriber Notification & Live API/WebSocket Store                         */
/* -------------------------------------------------------------------------- */

type TelemetryListener = () => void
const telemetryListeners = new Set<TelemetryListener>()
let telemetryRevision = 0

function notifyTelemetrySubscribers(): void {
  telemetryRevision += 1
  for (const listener of telemetryListeners) {
    listener()
  }
}

export function subscribeTelemetry(listener: TelemetryListener): () => void {
  telemetryListeners.add(listener)
  return () => {
    telemetryListeners.delete(listener)
  }
}

export function useTelemetrySync(): number {
  const [rev, setRev] = useState(telemetryRevision)
  useEffect(() => {
    return subscribeTelemetry(() => setRev(telemetryRevision))
  }, [])
  return rev
}

/* -------------------------------------------------------------------------- */
/* Demo In-Memory Store                                                       */
/* -------------------------------------------------------------------------- */

let demoMaintenanceRecords: MaintenanceRecord[] = [...MAINTENANCE_RECORDS_DEMO]
let demoMachines: MachineDirectoryRecord[] = INITIAL_MACHINE_DIRECTORY.map(
  (m) => ({
    ...m,
    sensors: [...m.sensors],
    thresholds: [...m.thresholds],
  }),
)
let demoReportExports: ReportExportRecord[] = [...INITIAL_REPORT_EXPORTS_DEMO]
let demoSettings: PlatformSettingsState = structuredClone(DEFAULT_PLATFORM_SETTINGS)
let demoUsers: PlatformUser[] = [...INITIAL_USERS_DEMO]
let demoApiKeys: ApiKeyEntry[] = [...INITIAL_API_KEYS_DEMO]

/* -------------------------------------------------------------------------- */
/* Live Mode Store (populated by real REST API + WebSocket when live)         */
/* -------------------------------------------------------------------------- */

interface LiveTelemetryStore {
  summaryMetrics: SummaryMetric[]
  overviewMachines: MachineAsset[]
  telemetrySeries24h: TelemetryPoint[]
  recentEvents: SystemEventItem[]
  notifications: NotificationItem[]
  alerts: AlertRecord[]
  healthProfiles: MachineHealthProfile[]
  analyticsDatasets: SensorAnalyticsDataset[]
  maintenanceRecords: MaintenanceRecord[]
  maintenanceRecommendations: MaintenanceRecommendation[]
  diagnosisFindings: DiagnosisFinding[]
  symptomMatrix: SymptomMatrixRow[]
  diagnosisTimeline: DiagnosisTimelineEntry[]
  deviceDiagnostics: DeviceDiagnosticsProfile[]
  liveSnapshots: LiveMachineSnapshot[]
  machinesDirectory: MachineDirectoryRecord[]
  reportExports: ReportExportRecord[]
  settings: PlatformSettingsState
  users: PlatformUser[]
  apiKeys: ApiKeyEntry[]
  gateway: GatewayMonitoringData
  communication: CommunicationMonitoringData
  edgeNodes: EdgeNodeDetail[]
  connected: boolean
}

const EMPTY_LIVE_GATEWAY: GatewayMonitoringData = {
  hostname: DEFAULT_PLATFORM_SETTINGS.gateway.gatewayName,
  osKernel: null,
  status: 'Not available',
  lastUpdateIso: new Date().toISOString(),
  cpuPercent: null,
  ramPercent: null,
  diskPercent: null,
  hostUptime: null,
  connectedDevicesCount: 0,
  totalDevicesCount: 4,
  mqttBrokerState: 'Not available',
  mqttClientCount: null,
  mqttMessageRatePerSec: null,
  mqttLastError: null,
  metricsHistoryAvailable: false,
  metricsHistory: [],
  services: [
    { name: 'mosquitto', status: 'not-available', uptime: null, lastRestart: null },
    { name: 'mqtt-receiver', status: 'not-available', uptime: null, lastRestart: null },
    { name: 'alert-engine', status: 'not-available', uptime: null, lastRestart: null },
    { name: 'api-service', status: 'not-available', uptime: null, lastRestart: null },
    { name: 'database', status: 'not-available', uptime: null, lastRestart: null },
  ],
  logs: [],
  connectedDevices: [],
}

const EMPTY_LIVE_COMMUNICATION: CommunicationMonitoringData = {
  mqttStatus: 'Disconnected',
  httpApiStatus: 'Not connected',
  nodesConnected: 0,
  totalNodes: 4,
  avgLatencyMs: null,
  avgRssiDbm: null,
  packetLossPercent: null,
  messageRatePerSec: null,
  totalMessagesReceived: 0,
  totalBytesReceived: 0,
  invalidPayloadCount: 0,
  rs485Configured: false,
  rs485Detail: null,
  nodes: [],
  topics: [],
  series: [],
  connectionHistory: [],
}

const liveStore: LiveTelemetryStore = {
  summaryMetrics: [],
  overviewMachines: [],
  telemetrySeries24h: [],
  recentEvents: [],
  notifications: [],
  alerts: [],
  healthProfiles: [],
  analyticsDatasets: [],
  maintenanceRecords: [],
  maintenanceRecommendations: [],
  diagnosisFindings: [],
  symptomMatrix: [],
  diagnosisTimeline: [],
  deviceDiagnostics: [],
  liveSnapshots: [],
  machinesDirectory: [],
  reportExports: [],
  settings: structuredClone({
    ...DEFAULT_PLATFORM_SETTINGS,
    notifications: {
      ...DEFAULT_PLATFORM_SETTINGS.notifications,
      emailEnabled: false,
      emailConfigured: false,
    },
    integrations: {
      ...DEFAULT_PLATFORM_SETTINGS.integrations,
      databaseStatus: 'Not connected',
      supabaseEnabled: false,
    },
  }),
  users: [],
  apiKeys: [],
  gateway: structuredClone(EMPTY_LIVE_GATEWAY),
  communication: structuredClone(EMPTY_LIVE_COMMUNICATION),
  edgeNodes: [],
  connected: false,
}

async function fetchJsonSafe<T>(url: string, timeoutMs = 4000): Promise<T | null> {
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), timeoutMs)
  try {
    const res = await fetch(url, { signal: controller.signal })
    window.clearTimeout(timer)
    if (!res.ok) return null
    return (await res.json()) as T
  } catch {
    window.clearTimeout(timer)
    return null
  }
}

let liveSyncStarted = false

export function startLiveTelemetrySync(): () => void {
  if (IS_DEMO_MODE || liveSyncStarted) {
    return () => {}
  }
  liveSyncStarted = true
  let disposed = false
  let ws: WebSocket | null = null

  const base = (
    (import.meta.env.VITE_API_BASE_URL as string | undefined) ||
    liveStore.settings.network.apiBaseUrl
  ).replace(/\/$/, '')

  const loadInitialRest = async () => {
    const [
      overview,
      health,
      live,
      machines,
      analytics,
      maintenance,
      diagnosis,
      alerts,
      reports,
      gateway,
      comm,
      edgeNodes,
      settings,
      users,
      apiKeys,
    ] = await Promise.all([
      fetchJsonSafe<{
        summaryMetrics?: SummaryMetric[]
        machines?: MachineAsset[]
        telemetrySeries24h?: TelemetryPoint[]
        recentEvents?: SystemEventItem[]
        notifications?: NotificationItem[]
      }>(`${base}/api/v1/overview`),
      fetchJsonSafe<MachineHealthProfile[]>(`${base}/api/v1/health`),
      fetchJsonSafe<LiveMachineSnapshot[]>(`${base}/api/v1/live`),
      fetchJsonSafe<MachineDirectoryRecord[]>(`${base}/api/v1/machines`),
      fetchJsonSafe<SensorAnalyticsDataset[]>(`${base}/api/v1/analytics`),
      fetchJsonSafe<{
        records: MaintenanceRecord[]
        recommendations: MaintenanceRecommendation[]
      }>(`${base}/api/v1/maintenance`),
      fetchJsonSafe<{
        findings: DiagnosisFinding[]
        matrix: SymptomMatrixRow[]
        timeline: DiagnosisTimelineEntry[]
        devices: DeviceDiagnosticsProfile[]
      }>(`${base}/api/v1/diagnosis`),
      fetchJsonSafe<AlertRecord[]>(`${base}/api/v1/alerts`),
      fetchJsonSafe<ReportExportRecord[]>(`${base}/api/v1/reports/history`),
      fetchJsonSafe<GatewayMonitoringData>(`${base}/api/gateway/system-metrics`),
      fetchJsonSafe<CommunicationMonitoringData>(`${base}/api/v1/communication`),
      fetchJsonSafe<EdgeNodeDetail[]>(`${base}/api/v1/edge-nodes`),
      fetchJsonSafe<PlatformSettingsState>(`${base}/api/v1/settings`),
      fetchJsonSafe<PlatformUser[]>(`${base}/api/v1/users`),
      fetchJsonSafe<ApiKeyEntry[]>(`${base}/api/v1/api-keys`),
    ])

    if (disposed) return

    if (overview) {
      if (overview.summaryMetrics) liveStore.summaryMetrics = overview.summaryMetrics
      if (overview.machines) liveStore.overviewMachines = overview.machines
      if (overview.telemetrySeries24h) liveStore.telemetrySeries24h = overview.telemetrySeries24h
      if (overview.recentEvents) liveStore.recentEvents = overview.recentEvents
      if (overview.notifications) liveStore.notifications = overview.notifications
    }
    if (health) liveStore.healthProfiles = health
    if (live) liveStore.liveSnapshots = live
    if (machines) liveStore.machinesDirectory = machines
    if (analytics) liveStore.analyticsDatasets = analytics
    if (maintenance) {
      liveStore.maintenanceRecords = maintenance.records
      liveStore.maintenanceRecommendations = maintenance.recommendations
    }
    if (diagnosis) {
      liveStore.diagnosisFindings = diagnosis.findings
      liveStore.symptomMatrix = diagnosis.matrix
      liveStore.diagnosisTimeline = diagnosis.timeline
      liveStore.deviceDiagnostics = diagnosis.devices
    }
    if (alerts) liveStore.alerts = alerts
    if (reports) liveStore.reportExports = reports
    if (gateway) liveStore.gateway = gateway
    if (comm) liveStore.communication = comm
    if (edgeNodes) liveStore.edgeNodes = edgeNodes
    if (settings) liveStore.settings = settings
    if (users) liveStore.users = users
    if (apiKeys) liveStore.apiKeys = apiKeys

    liveStore.connected = Boolean(
      overview || health || live || machines || gateway || comm || edgeNodes,
    )
    notifyTelemetrySubscribers()
  }

  void loadInitialRest()

  const wsUrl =
    (import.meta.env.VITE_WS_URL as string | undefined) ||
    liveStore.settings.integrations.wsEndpointInfo

  try {
    ws = new WebSocket(wsUrl)
    ws.onopen = () => {
      liveStore.connected = true
      notifyTelemetrySubscribers()
    }
    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(String(event.data)) as {
          type?: string
          payload?: Record<string, unknown>
        }
        if (msg.type === 'live_snapshots' && Array.isArray(msg.payload)) {
          liveStore.liveSnapshots = msg.payload as unknown as LiveMachineSnapshot[]
          notifyTelemetrySubscribers()
        } else if (msg.type === 'gateway_metrics' && msg.payload) {
          liveStore.gateway = msg.payload as unknown as GatewayMonitoringData
          notifyTelemetrySubscribers()
        } else if (msg.type === 'communication' && msg.payload) {
          liveStore.communication = msg.payload as unknown as CommunicationMonitoringData
          notifyTelemetrySubscribers()
        } else if (msg.type === 'overview' && msg.payload) {
          const p = msg.payload as {
            summaryMetrics?: SummaryMetric[]
            machines?: MachineAsset[]
            telemetrySeries24h?: TelemetryPoint[]
            recentEvents?: SystemEventItem[]
          }
          if (p.summaryMetrics) liveStore.summaryMetrics = p.summaryMetrics
          if (p.machines) liveStore.overviewMachines = p.machines
          if (p.telemetrySeries24h) liveStore.telemetrySeries24h = p.telemetrySeries24h
          if (p.recentEvents) liveStore.recentEvents = p.recentEvents
          notifyTelemetrySubscribers()
        }
      } catch {
        // Ignore malformed WebSocket payloads safely
      }
    }
    ws.onclose = () => {
      liveStore.connected = false
      notifyTelemetrySubscribers()
    }
  } catch {
    // WebSocket URL unavailable or rejected
  }

  return () => {
    disposed = true
    liveSyncStarted = false
    ws?.close()
  }
}

/* -------------------------------------------------------------------------- */
/* Overview, Events, Alerts, Gateway Topology Getters                         */
/* -------------------------------------------------------------------------- */

export function getSummaryMetrics(): ServiceResult<SummaryMetric[]> {
  if (IS_DEMO_MODE) {
    return { data: SUMMARY_METRICS, isDemo: true, mode: 'ready' }
  }
  return {
    data: liveStore.summaryMetrics,
    isDemo: false,
    mode: liveStore.connected ? 'ready' : 'disconnected',
  }
}

export function getOverviewMachines(): ServiceResult<MachineAsset[]> {
  if (IS_DEMO_MODE) {
    return { data: MACHINES_DATA, isDemo: true, mode: 'ready' }
  }
  return {
    data: liveStore.overviewMachines,
    isDemo: false,
    mode: liveStore.connected ? 'ready' : 'disconnected',
  }
}

export function getTelemetrySeries24h(): ServiceResult<TelemetryPoint[]> {
  if (IS_DEMO_MODE) {
    return { data: TELEMETRY_SERIES_24H, isDemo: true, mode: 'ready' }
  }
  return {
    data: liveStore.telemetrySeries24h,
    isDemo: false,
    mode: liveStore.connected ? 'ready' : 'disconnected',
  }
}

export function getRecentEvents(): ServiceResult<SystemEventItem[]> {
  if (IS_DEMO_MODE) {
    return { data: RECENT_EVENTS, isDemo: true, mode: 'ready' }
  }
  return {
    data: liveStore.recentEvents,
    isDemo: false,
    mode: liveStore.connected ? 'ready' : 'disconnected',
  }
}

export function getNotificationsList(): ServiceResult<NotificationItem[]> {
  if (IS_DEMO_MODE) {
    return { data: INITIAL_NOTIFICATIONS, isDemo: true, mode: 'ready' }
  }
  return {
    data: liveStore.notifications,
    isDemo: false,
    mode: liveStore.connected ? 'ready' : 'disconnected',
  }
}

export function getGatewayPipelineNodes() {
  if (IS_DEMO_MODE) {
    return GATEWAY_PIPELINE_NODES
  }
  const gw = liveStore.gateway
  const comm = liveStore.communication
  return {
    edgeLayer: {
      title: `ESP32 Edge Fleet (${gw.totalDevicesCount}x)`,
      subtitle: 'ESP32-WROOM-32 • Wi-Fi 802.11b/g/n',
      detail: `${gw.connectedDevicesCount}/${gw.totalDevicesCount} Nodes Active`,
    },
    transport: {
      protocol: `MQTT :${liveStore.settings.mqtt.port}`,
      qos:
        comm.avgLatencyMs === null
          ? `QoS ${liveStore.settings.mqtt.qos}`
          : `QoS ${liveStore.settings.mqtt.qos} • ${comm.avgLatencyMs}ms Avg`,
    },
    gatewayLayer: {
      title: 'Ubuntu Linux Laptop Gateway',
      os: gw.osKernel ?? 'Linux Host',
      ip: liveStore.settings.network.gatewayHostIp,
      services: 'Mosquitto Broker • SQLite WAL Buffer',
    },
    clientLink: {
      protocol: 'WS://8080',
      rate:
        gw.mqttMessageRatePerSec === null
          ? 'Awaiting telemetry'
          : `${gw.mqttMessageRatePerSec} msgs/s`,
    },
  }
}

export function getAlertsList(): ServiceResult<AlertRecord[]> {
  if (IS_DEMO_MODE) {
    return { data: ALERTS_LIST, isDemo: true, mode: 'ready' }
  }
  return {
    data: liveStore.alerts,
    isDemo: false,
    mode: liveStore.connected ? 'ready' : 'disconnected',
  }
}

export function getSnapshotTimestampLabel(): string {
  return relativeTimestamp(0)
}

/* -------------------------------------------------------------------------- */
/* Machine Health, Analytics, Maintenance, Diagnosis Services                 */
/* -------------------------------------------------------------------------- */

export function getMachineHealthProfiles(): ServiceResult<MachineHealthProfile[]> {
  if (IS_DEMO_MODE) {
    return { data: MACHINE_HEALTH_PROFILES, isDemo: true, mode: 'ready' }
  }
  return {
    data: liveStore.healthProfiles,
    isDemo: false,
    mode:
      liveStore.healthProfiles.length > 0
        ? 'ready'
        : liveStore.connected
          ? 'empty'
          : 'disconnected',
  }
}

export function getSensorAnalyticsDataset(
  machineId: ScadaMachineId,
  sensorKey: SensorKey,
): ServiceResult<SensorAnalyticsDataset | null> {
  const source = IS_DEMO_MODE ? SENSOR_ANALYTICS_DATASETS : liveStore.analyticsDatasets
  const found =
    source.find(
      (d) => d.machineId === machineId && d.sensorKey === sensorKey,
    ) ?? null
  return {
    data: found,
    isDemo: IS_DEMO_MODE,
    mode: found ? 'ready' : IS_DEMO_MODE || liveStore.connected ? 'empty' : 'disconnected',
  }
}

export function getMachineSensorDatasets(
  machineId: ScadaMachineId,
): ServiceResult<SensorAnalyticsDataset[]> {
  const source = IS_DEMO_MODE ? SENSOR_ANALYTICS_DATASETS : liveStore.analyticsDatasets
  return {
    data: source.filter((d) => d.machineId === machineId),
    isDemo: IS_DEMO_MODE,
    mode: IS_DEMO_MODE || liveStore.connected ? 'ready' : 'disconnected',
  }
}

export function getMaintenanceData(): ServiceResult<{
  records: MaintenanceRecord[]
  recommendations: MaintenanceRecommendation[]
}> {
  if (IS_DEMO_MODE) {
    return {
      data: {
        records: demoMaintenanceRecords,
        recommendations: MAINTENANCE_RECOMMENDATIONS_DEMO,
      },
      isDemo: true,
      mode: 'ready',
    }
  }
  return {
    data: {
      records: liveStore.maintenanceRecords,
      recommendations: liveStore.maintenanceRecommendations,
    },
    isDemo: false,
    mode: liveStore.connected ? 'ready' : 'disconnected',
  }
}

export function createMaintenanceRecord(
  input: CreateMaintenanceInput,
): ServiceResult<MaintenanceRecord> {
  const targetList = IS_DEMO_MODE ? demoMaintenanceRecords : liveStore.maintenanceRecords
  const healthList = IS_DEMO_MODE ? MACHINE_HEALTH_PROFILES : liveStore.healthProfiles
  const machineMeta = SCADA_MACHINES_META.find((m) => m.id === input.machineId)
  const health = healthList.find((m) => m.machineId === input.machineId)
  const nextId = `WO-${8922 + targetList.length}`

  const created: MaintenanceRecord = {
    id: nextId,
    machineId: input.machineId,
    machineName: machineMeta
      ? `${machineMeta.name} (${machineMeta.code})`
      : input.machineId,
    type: input.type,
    priority: input.priority,
    title: input.title.trim(),
    description: input.description.trim(),
    scheduledDate: input.scheduledDate,
    assignee: input.assignee.trim(),
    estimatedDurationHours: input.estimatedDurationHours,
    runtimeHoursAtService: health?.runtimeHours ?? 0,
    partsUsed: input.partsUsed.trim() || 'Standard inspection kit',
    linkedAlertId: input.linkedAlertId?.trim() || undefined,
    status: 'Upcoming',
  }

  if (IS_DEMO_MODE) {
    demoMaintenanceRecords = [created, ...demoMaintenanceRecords]
  } else {
    liveStore.maintenanceRecords = [created, ...liveStore.maintenanceRecords]
  }
  notifyTelemetrySubscribers()

  return {
    data: created,
    isDemo: IS_DEMO_MODE,
    mode: 'ready',
  }
}

export function getDiagnosisData(machineId: ScadaMachineId): ServiceResult<{
  finding: DiagnosisFinding | null
  matrix: SymptomMatrixRow[]
  timeline: DiagnosisTimelineEntry[]
  device: DeviceDiagnosticsProfile | null
}> {
  const findings = IS_DEMO_MODE ? DIAGNOSIS_FINDINGS_DEMO : liveStore.diagnosisFindings
  const matrix = IS_DEMO_MODE ? SYMPTOM_MATRIX_ROWS : liveStore.symptomMatrix
  const timeline = IS_DEMO_MODE ? DIAGNOSIS_TIMELINE_DEMO : liveStore.diagnosisTimeline
  const devices = IS_DEMO_MODE ? DEVICE_DIAGNOSTICS_DEMO : liveStore.deviceDiagnostics

  return {
    data: {
      finding: findings.find((f) => f.machineId === machineId) ?? null,
      matrix: matrix.filter((r) => r.machineId === machineId),
      timeline: timeline.filter((t) => t.machineId === machineId),
      device: devices.find((d) => d.machineId === machineId) ?? null,
    },
    isDemo: IS_DEMO_MODE,
    mode: IS_DEMO_MODE || liveStore.connected ? 'ready' : 'disconnected',
  }
}

/* -------------------------------------------------------------------------- */
/* Live Monitoring, Machines Directory CRUD, and Reports Export Services      */
/* -------------------------------------------------------------------------- */

export function getLiveMonitoringSnapshots(): ServiceResult<LiveMachineSnapshot[]> {
  if (IS_DEMO_MODE) {
    return {
      data: LIVE_MONITORING_SNAPSHOTS,
      isDemo: true,
      mode: 'ready',
    }
  }
  return {
    data: liveStore.liveSnapshots,
    isDemo: false,
    mode: liveStore.connected ? 'ready' : 'disconnected',
  }
}

export function getMachinesDirectory(): ServiceResult<MachineDirectoryRecord[]> {
  if (IS_DEMO_MODE) {
    return {
      data: demoMachines,
      isDemo: true,
      mode: 'ready',
    }
  }
  return {
    data: liveStore.machinesDirectory,
    isDemo: false,
    mode: liveStore.connected ? 'ready' : 'disconnected',
  }
}

export function upsertMachineRecord(
  input: UpsertMachineInput,
): { ok: true; data: MachineDirectoryRecord } | { ok: false; error: string } {
  const list = IS_DEMO_MODE ? demoMachines : liveStore.machinesDirectory
  const setList = (next: MachineDirectoryRecord[]) => {
    if (IS_DEMO_MODE) {
      demoMachines = next
    } else {
      liveStore.machinesDirectory = next
    }
  }

  const cleanCode = input.code.trim().toUpperCase()
  const cleanNode = input.nodeId.trim().toUpperCase()

  const duplicateCode = list.find(
    (m) => m.code.toUpperCase() === cleanCode && m.id !== input.id,
  )
  if (duplicateCode) {
    return {
      ok: false,
      error: `Machine ID "${cleanCode}" is already assigned to ${duplicateCode.name}.`,
    }
  }

  const duplicateNode = list.find(
    (m) => m.nodeId.toUpperCase() === cleanNode && m.id !== input.id,
  )
  if (duplicateNode) {
    return {
      ok: false,
      error: `Node ID "${cleanNode}" is already assigned to ${duplicateNode.name}.`,
    }
  }

  if (input.id) {
    let updatedRecord: MachineDirectoryRecord | null = null
    setList(
      list.map((m) => {
        if (m.id !== input.id) return m
        const typeChanged = m.machineType !== input.machineType
        const suggestedThresholds = typeChanged
          ? buildSuggestedThresholdsForType(input.machineType)
          : m.thresholds
        updatedRecord = {
          ...m,
          code: cleanCode,
          name: input.name.trim(),
          machineType: input.machineType,
          imageUrl: getMachineImageByType(input.machineType),
          model: input.model.trim() || m.model,
          nodeId: cleanNode,
          location: input.location.trim(),
          installDate: input.installDate,
          thresholds: suggestedThresholds,
        }
        return updatedRecord
      }),
    )
    if (!updatedRecord) {
      return { ok: false, error: 'Target machine record was not found.' }
    }
    notifyTelemetrySubscribers()
    return { ok: true, data: updatedRecord }
  }

  const thresholds = buildSuggestedThresholdsForType(input.machineType)
  const defaultSensors: HealthSensorDetail[] = thresholds.map((t) => ({
    key: t.sensorKey,
    label: t.label,
    sensorModel: 'ESP32 Configured Channel',
    unit: t.unit,
    currentValue: null,
    installed: true,
    minLimit: t.criticalMin,
    maxLimit: t.criticalMax,
    warningThreshold: t.warningMax,
    criticalThreshold: t.criticalMax,
    weightPercent: Math.round(100 / thresholds.length),
    penaltyPoints: 0,
    status: 'Offline',
    availabilityPercent: 0,
    sparkline: [null, null, null, null, null, null],
    note: 'Awaiting initial MQTT packet via Ubuntu Gateway',
  }))

  const created: MachineDirectoryRecord = {
    id: `${input.machineType}-${Date.now()}`,
    code: cleanCode,
    name: input.name.trim(),
    machineType: input.machineType,
    imageUrl: getMachineImageByType(input.machineType),
    model: input.model.trim() || 'Industrial Asset',
    status: 'Offline',
    active: true,
    nodeId: cleanNode,
    nodeOnline: false,
    firmware: 'v4.1.8-RC2',
    nodeIp: '192.168.1.120',
    lastHeartbeatIso: new Date().toISOString(),
    location: input.location.trim(),
    installDate: input.installDate,
    runtimeHours: 0,
    lastMaintenanceDate: input.installDate,
    conditionIndex: 100,
    activeAlertsCount: 0,
    sensors: defaultSensors,
    thresholds,
  }

  setList([created, ...list])
  notifyTelemetrySubscribers()
  return { ok: true, data: created }
}

export function saveMachineThresholds(
  machineId: string,
  thresholds: ThresholdConfig[],
): { ok: true; data: MachineDirectoryRecord } | { ok: false; error: string } {
  const list = IS_DEMO_MODE ? demoMachines : liveStore.machinesDirectory
  let updated: MachineDirectoryRecord | null = null
  const next = list.map((m) => {
    if (m.id !== machineId) return m
    updated = { ...m, thresholds }
    return updated
  })
  if (IS_DEMO_MODE) {
    demoMachines = next
  } else {
    liveStore.machinesDirectory = next
  }
  if (!updated) {
    return { ok: false, error: 'Machine record not found.' }
  }
  notifyTelemetrySubscribers()
  return { ok: true, data: updated }
}

export function toggleMachineActive(
  machineId: string,
  active: boolean,
): { ok: true; data: MachineDirectoryRecord } | { ok: false; error: string } {
  const list = IS_DEMO_MODE ? demoMachines : liveStore.machinesDirectory
  let updated: MachineDirectoryRecord | null = null
  const next = list.map((m) => {
    if (m.id !== machineId) return m
    updated = {
      ...m,
      active,
      status: active ? (m.activeAlertsCount > 0 ? 'Warning' : 'Healthy') : 'Offline',
    }
    return updated
  })
  if (IS_DEMO_MODE) {
    demoMachines = next
  } else {
    liveStore.machinesDirectory = next
  }
  if (!updated) {
    return { ok: false, error: 'Machine record not found.' }
  }
  notifyTelemetrySubscribers()
  return { ok: true, data: updated }
}

export function getReportExportHistory(): ServiceResult<ReportExportRecord[]> {
  if (IS_DEMO_MODE) {
    return { data: demoReportExports, isDemo: true, mode: 'ready' }
  }
  return { data: liveStore.reportExports, isDemo: false, mode: 'ready' }
}

export function recordReportExport(
  entry: Omit<ReportExportRecord, 'id'>,
): ServiceResult<ReportExportRecord> {
  const list = IS_DEMO_MODE ? demoReportExports : liveStore.reportExports
  const created: ReportExportRecord = {
    ...entry,
    id: `EXP-${102 + list.length}`,
  }
  if (IS_DEMO_MODE) {
    demoReportExports = [created, ...demoReportExports]
  } else {
    liveStore.reportExports = [created, ...liveStore.reportExports]
  }
  return {
    data: created,
    isDemo: IS_DEMO_MODE,
    mode: 'ready',
  }
}

/* -------------------------------------------------------------------------- */
/* Settings, Users/API Keys, Gateway, Comm & Network, ESP32 Node Services     */
/* -------------------------------------------------------------------------- */

export function getPlatformSettings(): ServiceResult<PlatformSettingsState> {
  const src = IS_DEMO_MODE ? demoSettings : liveStore.settings
  return {
    data: structuredClone(src),
    isDemo: IS_DEMO_MODE,
    mode: 'ready',
  }
}

export function savePlatformSettings(
  next: PlatformSettingsState,
): { ok: true; data: PlatformSettingsState } | { ok: false; error: string } {
  const seenNodes = new Set<string>()
  const seenMachines = new Set<string>()
  for (const d of next.esp32Devices) {
    const nid = d.nodeId.trim().toUpperCase()
    if (!nid) return { ok: false, error: 'Every ESP32 device must have a Node ID.' }
    if (seenNodes.has(nid)) {
      return { ok: false, error: `Duplicate ESP32 Node ID "${nid}" is not allowed.` }
    }
    if (seenMachines.has(d.machineId)) {
      return { ok: false, error: `Machine "${d.machineId}" can only be assigned to one ESP32 node.` }
    }
    seenNodes.add(nid)
    seenMachines.add(d.machineId)
  }

  if (IS_DEMO_MODE) {
    demoSettings = structuredClone(next)
    return { ok: true, data: structuredClone(demoSettings) }
  }
  liveStore.settings = structuredClone(next)
  return { ok: true, data: structuredClone(liveStore.settings) }
}

export function resetPlatformSettings(): PlatformSettingsState {
  if (IS_DEMO_MODE) {
    demoSettings = structuredClone(DEFAULT_PLATFORM_SETTINGS)
    return structuredClone(demoSettings)
  }
  return structuredClone(liveStore.settings)
}

export function getUsersList(): ServiceResult<PlatformUser[]> {
  const list = IS_DEMO_MODE ? demoUsers : liveStore.users
  return { data: [...list], isDemo: IS_DEMO_MODE, mode: 'ready' }
}

export function upsertUser(input: {
  id?: string
  name: string
  email: string
  role: UserRole
}): { ok: true; data: PlatformUser[] } | { ok: false; error: string } {
  const list = IS_DEMO_MODE ? demoUsers : liveStore.users
  const setList = (next: PlatformUser[]) => {
    if (IS_DEMO_MODE) {
      demoUsers = next
    } else {
      liveStore.users = next
    }
  }

  const email = input.email.trim().toLowerCase()
  if (!input.name.trim() || !email.includes('@')) {
    return { ok: false, error: 'Valid name and email are required.' }
  }
  if (input.id) {
    const next = list.map((u) =>
      u.id === input.id
        ? { ...u, name: input.name.trim(), email, role: input.role }
        : u,
    )
    setList(next)
    return { ok: true, data: [...next] }
  }
  if (list.some((u) => u.email.toLowerCase() === email)) {
    return { ok: false, error: `User with email "${email}" already exists.` }
  }
  const next: PlatformUser[] = [
    {
      id: `USR-0${list.length + 1}`,
      name: input.name.trim(),
      email,
      role: input.role,
      active: true,
      lastActiveIso: new Date().toISOString(),
    },
    ...list,
  ]
  setList(next)
  return { ok: true, data: [...next] }
}

export function toggleUserActive(id: string): PlatformUser[] {
  const list = IS_DEMO_MODE ? demoUsers : liveStore.users
  const next = list.map((u) => (u.id === id ? { ...u, active: !u.active } : u))
  if (IS_DEMO_MODE) {
    demoUsers = next
  } else {
    liveStore.users = next
  }
  return [...next]
}

export function getApiKeysList(): ServiceResult<ApiKeyEntry[]> {
  const list = IS_DEMO_MODE ? demoApiKeys : liveStore.apiKeys
  return { data: [...list], isDemo: IS_DEMO_MODE, mode: 'ready' }
}

export function createApiKey(label: string): {
  entry: ApiKeyEntry
  plaintextOnce: string
} {
  const list = IS_DEMO_MODE ? demoApiKeys : liveStore.apiKeys
  const suffix = Math.random().toString(16).slice(2, 6)
  const plaintextOnce = `ind_live_${Math.random().toString(36).slice(2, 18)}${suffix}`
  const entry: ApiKeyEntry = {
    id: `KEY-0${list.length + 1}`,
    label: label.trim() || 'Gateway Token',
    maskedKey: `ind_live_••••••••••••${suffix}`,
    createdAt: new Date().toISOString().slice(0, 10),
    active: true,
  }
  const next = [entry, ...list]
  if (IS_DEMO_MODE) {
    demoApiKeys = next
  } else {
    liveStore.apiKeys = next
  }
  return { entry, plaintextOnce }
}

export function revokeApiKey(id: string): ApiKeyEntry[] {
  const list = IS_DEMO_MODE ? demoApiKeys : liveStore.apiKeys
  const next = list.map((k) => (k.id === id ? { ...k, active: false } : k))
  if (IS_DEMO_MODE) {
    demoApiKeys = next
  } else {
    liveStore.apiKeys = next
  }
  return [...next]
}

export async function testMqttConnection(
  apiBaseUrl: string,
  mqttConfig: PlatformSettingsState['mqtt'],
): Promise<{ ok: boolean; message: string }> {
  const endpoint = `${apiBaseUrl.replace(/\/$/, '')}/api/mqtt/test`
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), 3500)

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        brokerHost: mqttConfig.brokerHost,
        port: mqttConfig.port,
        topicPrefix: mqttConfig.topicPrefix,
        tlsEnabled: mqttConfig.tlsEnabled,
      }),
      signal: controller.signal,
    })
    window.clearTimeout(timer)
    if (!response.ok) {
      return {
        ok: false,
        message: `Backend returned HTTP ${response.status} from ${endpoint}`,
      }
    }
    const text = await response.text()
    return {
      ok: true,
      message: text || `Connected to ${mqttConfig.brokerHost}:${mqttConfig.port}`,
    }
  } catch (err) {
    window.clearTimeout(timer)
    const detail = err instanceof Error ? err.message : 'Network error'
    return {
      ok: false,
      message: `Unable to reach real backend endpoint (${endpoint}): ${detail}`,
    }
  }
}

export function getGatewayMonitoringData(): ServiceResult<GatewayMonitoringData> {
  if (IS_DEMO_MODE) {
    return {
      data: GATEWAY_MONITORING_DEMO,
      isDemo: true,
      mode: 'ready',
    }
  }
  return {
    data: liveStore.gateway,
    isDemo: false,
    mode: liveStore.connected ? 'ready' : 'disconnected',
  }
}

export async function fetchGatewayLogs(
  apiBaseUrl: string,
): Promise<{ ok: true; logs: GatewayLogLine[] } | { ok: false; error: string }> {
  if (IS_DEMO_MODE) {
    return { ok: true, logs: GATEWAY_LOGS_DEMO }
  }

  const endpoint = `${apiBaseUrl.replace(/\/$/, '')}/api/gateway/logs`
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), 3000)

  try {
    const res = await fetch(endpoint, { signal: controller.signal })
    window.clearTimeout(timer)
    if (!res.ok) {
      return {
        ok: false,
        error: `Gateway log endpoint returned HTTP ${res.status} (${endpoint}).`,
      }
    }
    const json = (await res.json()) as GatewayLogLine[]
    return { ok: true, logs: Array.isArray(json) ? json : [] }
  } catch (err) {
    window.clearTimeout(timer)
    const msg = err instanceof Error ? err.message : 'Network unreachable'
    return {
      ok: false,
      error: `Real log endpoint not available (${endpoint}): ${msg}`,
    }
  }
}

export function getCommunicationMonitoringData(): ServiceResult<CommunicationMonitoringData> {
  if (IS_DEMO_MODE) {
    return {
      data: COMMUNICATION_MONITORING_DEMO,
      isDemo: true,
      mode: 'ready',
    }
  }
  return {
    data: liveStore.communication,
    isDemo: false,
    mode: liveStore.connected ? 'ready' : 'disconnected',
  }
}

export function getEdgeNodesDetail(): ServiceResult<EdgeNodeDetail[]> {
  if (IS_DEMO_MODE) {
    return {
      data: EDGE_NODES_DETAIL_DEMO,
      isDemo: true,
      mode: 'ready',
    }
  }
  return {
    data: liveStore.edgeNodes,
    isDemo: false,
    mode: liveStore.connected ? 'ready' : 'disconnected',
  }
}
