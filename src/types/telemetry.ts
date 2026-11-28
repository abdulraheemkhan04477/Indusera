export type NavItemId =
  | 'overview'
  | 'machines'
  | 'live-monitoring'
  | 'machine-health'
  | 'sensor-analytics'
  | 'diagnostics'
  | 'maintenance'
  | 'alerts-events'
  | 'reports-export'
  | 'communication-network'
  | 'edge-nodes'
  | 'ubuntu-gateway'
  | 'settings'

export interface NavItem {
  id: NavItemId
  label: string
  section: 'monitoring' | 'operations' | 'infrastructure' | 'system'
  badge?: string | number
  badgeVariant?: 'warning' | 'info' | 'healthy'
  implemented: boolean
  description: string
}

export type MachineStatus = 'healthy' | 'attention' | 'critical'

export type MachineCategory = 'motor' | 'pump' | 'compressor' | 'gearbox'

export interface SensorParameter {
  id: string
  label: string
  sensorModel: string
  value: string
  unit: string
  statusText: string
  status: MachineStatus
  safeRange: string
}

export interface MachineAsset {
  id: string
  code: string
  name: string
  model: string
  category: MachineCategory
  imageUrl: string
  zone: string
  nodeId: string
  nodeIp: string
  mqttTopic: string
  rssiDbm: number
  healthScore: number
  status: MachineStatus
  uptime: string
  sensors: SensorParameter[]
}

export interface SummaryMetric {
  id: string
  label: string
  value: string
  unit?: string
  badgeText?: string
  badgeTone?: 'healthy' | 'warning' | 'info' | 'neutral'
  deltaText?: string
  footerLeft: string
  footerRight: string
  progressValue?: number
  iconKey:
    | 'health'
    | 'machines'
    | 'warnings'
    | 'power'
    | 'gateway'
    | 'mqtt'
}

export interface TelemetryPoint {
  time: string
  fleetHealth: number
  avgTemp: number
  motorTemp: number
  pumpTemp: number
  compressorTemp: number
  gearboxTemp: number
}

export interface SystemEventItem {
  id: string
  title: string
  detail: string
  timestamp: string
  severity: 'warning' | 'healthy' | 'info' | 'system'
  machineCode?: string
}

export interface NotificationItem {
  id: string
  title: string
  message: string
  time: string
  severity: 'warning' | 'info' | 'healthy'
  unread: boolean
}

/* -------------------------------------------------------------------------- */
/* Rich SCADA Types for Machine Health, Sensor Analytics, Maintenance, Diag   */
/* -------------------------------------------------------------------------- */

export type ScadaMachineId =
  | 'motor-01'
  | 'pump-01'
  | 'compressor-01'
  | 'gearbox-01'

export type ScadaStatus = 'Healthy' | 'Warning' | 'Critical' | 'Offline'

export type SensorKey =
  | 'temperature_c'
  | 'vibration_g'
  | 'current_a'
  | 'rpm'
  | 'pressure_bar'
  | 'flow_lpm'
  | 'runtime_hours'
  | 'oil_level_percent'

export type DataViewMode = 'ready' | 'loading' | 'empty' | 'error' | 'disconnected'

export interface HealthSensorDetail {
  key: SensorKey
  label: string
  sensorModel: string
  unit: string
  currentValue: number | null
  installed: boolean
  minLimit: number
  maxLimit: number
  warningThreshold: number
  criticalThreshold: number
  weightPercent: number
  penaltyPoints: number
  status: ScadaStatus
  availabilityPercent: number
  sparkline: Array<number | null>
  note?: string
}

export interface ConditionTrendPoint {
  timestamp: string
  conditionIndex: number | null
}

export interface AvailabilitySlot {
  slot: string
  available: boolean
  uptimePercent: number | null
}

export interface ActiveMachineIssue {
  id: string
  title: string
  severity: 'Warning' | 'Critical' | 'Info'
  sensorKey: SensorKey
  observed: string
  threshold: string
  detectedAt: string
}

export interface MachineHealthProfile {
  machineId: ScadaMachineId
  code: string
  name: string
  type: string
  model: string
  nodeId: string
  nodeOnline: boolean
  location: string
  installDate: string
  runtimeHours: number
  lastMaintenanceDate: string
  lastUpdated: string
  status: ScadaStatus
  conditionIndex: number
  sensors: HealthSensorDetail[]
  trends: {
    '24h': ConditionTrendPoint[]
    '7d': ConditionTrendPoint[]
    '30d': ConditionTrendPoint[]
  }
  availabilityTimeline: AvailabilitySlot[]
  activeIssues: ActiveMachineIssue[]
}

export type AggregationInterval = 'raw' | '1min' | '5min' | '1h'
export type AnalyticsRange = '1h' | '6h' | '24h' | '7d' | 'custom'

export interface SensorReadingSample {
  id: string
  timestamp: string
  hourLabel: string
  value: number | null
  minValue: number | null
  maxValue: number | null
  valid: boolean
  validityNote: string
}

export interface SensorAnalyticsDataset {
  machineId: ScadaMachineId
  sensorKey: SensorKey
  label: string
  unit: string
  warningThreshold: number
  criticalThreshold: number
  validCount: number
  invalidCount: number
  missingCount: number
  samples: SensorReadingSample[]
}

export type MaintenanceType = 'Preventive' | 'Corrective' | 'Inspection'
export type MaintenancePriority = 'Low' | 'Medium' | 'High' | 'Critical'
export type MaintenanceRecordStatus =
  | 'Upcoming'
  | 'Overdue'
  | 'Completed'
  | 'In Progress'

export interface MaintenanceRecord {
  id: string
  machineId: ScadaMachineId
  machineName: string
  type: MaintenanceType
  priority: MaintenancePriority
  title: string
  description: string
  scheduledDate: string
  completedDate?: string
  assignee: string
  estimatedDurationHours: number
  actualDurationHours?: number
  runtimeHoursAtService: number
  partsUsed: string
  linkedAlertId?: string
  status: MaintenanceRecordStatus
}

export interface CreateMaintenanceInput {
  machineId: ScadaMachineId
  type: MaintenanceType
  priority: MaintenancePriority
  title: string
  description: string
  scheduledDate: string
  assignee: string
  estimatedDurationHours: number
  partsUsed: string
  linkedAlertId?: string
}

export interface MaintenanceRecommendation {
  id: string
  machineId: ScadaMachineId
  machineName: string
  recommendedType: MaintenanceType
  priority: MaintenancePriority
  title: string
  reason: string
  sensorEvidence: string
}

export interface DiagnosisFinding {
  id: string
  machineId: ScadaMachineId
  finding: string
  severity: 'Healthy' | 'Warning' | 'Critical'
  ruleMatch: 'Strong rule match' | 'Moderate rule match' | 'Nominal baseline match'
  evidence: Array<{
    sensorLabel: string
    observed: string
    threshold: string
    breached: boolean
  }>
  possibleCauses: string[]
  recommendedChecks: string[]
  recommendedAction: string
}

export interface SymptomMatrixRow {
  id: string
  machineId: ScadaMachineId
  symptomPattern: string
  ruleCondition: string
  engineeringCauses: string
  recommendedCheck: string
}

export interface DiagnosisTimelineEntry {
  id: string
  machineId: ScadaMachineId
  timestamp: string
  finding: string
  severity: 'Warning' | 'Critical' | 'Info'
  acknowledged: boolean
  resolved: boolean
  owner: string
}

export interface DeviceSensorHealth {
  sensorKey: SensorKey
  label: string
  connected: boolean
  lastSampleAge: string
  bus: string
}

export interface DeviceDiagnosticsProfile {
  machineId: ScadaMachineId
  nodeId: string
  nodeIp: string
  gatewayHost: string
  nodeUptime: string
  wifiRssiDbm: number
  mqttState: 'Connected' | 'Reconnecting' | 'Disconnected'
  mqttTopic: string
  lastMessageTime: string
  publishSuccessCount: number
  publishFailCount: number
  sensorStatuses: DeviceSensorHealth[]
}


/* -------------------------------------------------------------------------- */
/* Live Monitoring, Machines Directory CRUD, and Reports & Export Types       */
/* -------------------------------------------------------------------------- */

export type LiveConnectionState = 'Live' | 'Stale' | 'Disconnected'
export type LiveRollingWindow = '5m' | '15m' | '1h'

export interface LiveSeriesPoint {
  timestamp: string
  temperature_c?: number | null
  vibration_g?: number | null
  current_a?: number | null
  rpm?: number | null
  pressure_bar?: number | null
  flow_lpm?: number | null
  runtime_hours?: number | null
  oil_level_percent?: number | null
}

export interface LiveSensorReading {
  key: SensorKey
  label: string
  unit: string
  value: number | null
  installed: boolean
  trend: 'up' | 'down' | 'flat'
  warningMax: number
  criticalMax: number
  warningMin?: number
  criticalMin?: number
  status: ScadaStatus
  updatedAtIso: string
  sparkline: Array<number | null>
}

export interface LiveEventEntry {
  id: string
  machineId: ScadaMachineId
  timestamp: string
  severity: 'Healthy' | 'Warning' | 'Critical' | 'Info'
  message: string
}

export interface LiveMachineSnapshot {
  machineId: ScadaMachineId
  code: string
  name: string
  category: MachineCategory
  nodeId: string
  nodeOnline: boolean
  wifiRssiDbm: number
  mqttState: 'Connected' | 'Reconnecting' | 'Disconnected'
  publishSuccessCount: number
  publishFailCount: number
  lastMessageIso: string
  sensors: LiveSensorReading[]
  series: Record<LiveRollingWindow, LiveSeriesPoint[]>
  events: LiveEventEntry[]
}

export interface ThresholdConfig {
  sensorKey: SensorKey
  label: string
  unit: string
  warningMin: number
  warningMax: number
  criticalMin: number
  criticalMax: number
}

export interface MachineDirectoryRecord {
  id: string
  code: string
  name: string
  machineType: MachineCategory
  imageUrl: string
  model: string
  status: ScadaStatus
  active: boolean
  nodeId: string
  nodeOnline: boolean
  firmware: string
  nodeIp: string
  lastHeartbeatIso: string
  location: string
  installDate: string
  runtimeHours: number
  lastMaintenanceDate: string
  conditionIndex: number
  activeAlertsCount: number
  sensors: HealthSensorDetail[]
  thresholds: ThresholdConfig[]
}

export interface UpsertMachineInput {
  id?: string
  code: string
  name: string
  machineType: MachineCategory
  model: string
  nodeId: string
  location: string
  installDate: string
}

export type ReportTypeId =
  | 'machine-health'
  | 'sensor-performance'
  | 'alert-summary'
  | 'maintenance'
  | 'operating'
  | 'communication-reliability'

export type ReportDatePreset = 'today' | '7d' | '30d' | 'custom'
export type ReportFormat = 'PDF' | 'CSV'

export interface ReportTypeMeta {
  id: ReportTypeId
  title: string
  description: string
  contains: string[]
}

export interface ReportExportRecord {
  id: string
  name: string
  reportType: ReportTypeId
  reportTypeLabel: string
  rangeLabel: string
  format: ReportFormat
  generatedAtIso: string
  sizeLabel: string
  source: 'Simulated' | 'Local Archive' | 'Live database'
}


/* -------------------------------------------------------------------------- */
/* Settings (10 Sections), Ubuntu Gateway, Comm & Network, ESP32 Edge Nodes   */
/* -------------------------------------------------------------------------- */

export type SettingsSectionId =
  | 'general'
  | 'system'
  | 'users'
  | 'security'
  | 'notifications'
  | 'gateway'
  | 'network'
  | 'mqtt'
  | 'esp32'
  | 'integrations'

export type UserRole = 'Administrator' | 'Engineer' | 'Operator' | 'Viewer'

export interface PlatformUser {
  id: string
  name: string
  email: string
  role: UserRole
  active: boolean
  lastActiveIso: string
}

export interface ApiKeyEntry {
  id: string
  label: string
  maskedKey: string
  createdAt: string
  active: boolean
}

export interface Esp32DeviceConfig {
  nodeId: string
  machineId: ScadaMachineId
  publishIntervalSec: number
  samplingIntervalMs: number
  targetFirmware: string
  enabledSensors: SensorKey[]
}

export interface PlatformSettingsState {
  general: {
    language: 'en-US' | 'en-GB' | 'hi-IN'
    timezone: string
    dateFormat: 'YYYY-MM-DD HH:mm' | 'DD/MM/YYYY hh:mm A'
    tempUnit: 'C' | 'F'
    pressureUnit: 'bar' | 'psi'
    themePreference: 'system' | 'light' | 'dark'
    dashboardRefreshSec: number
    staleTimeoutSec: number
  }
  system: {
    systemName: string
    plantName: string
    retentionDays: number
    loggingLevel: 'INFO' | 'WARN' | 'DEBUG' | 'ERROR'
    version: string
    build: string
  }
  security: {
    minPasswordLength: number
    requireMfaForAdmins: boolean
    sessionTimeoutMinutes: number
    allowedOrigins: string
  }
  notifications: {
    inAppEnabled: boolean
    emailEnabled: boolean
    emailConfigured: boolean
    emailSender?: string
    severityFilter: 'INFO' | 'WARNING' | 'CRITICAL'
    quietHoursStart: string
    quietHoursEnd: string
    perMachineEnabled: Record<ScadaMachineId, boolean>
  }
  gateway: {
    gatewayName: string
    alertEngineEnabled: boolean
    strictSchemaValidation: boolean
    deduplicatePackets: boolean
    storagePath: string
    maxStorageMb: number
  }
  network: {
    gatewayHostIp: string
    apiPort: number
    expectedWifiSsid: string
    reachabilityTimeoutMs: number
    reconnectPolicy: 'exponential-backoff' | 'fixed-5s' | 'manual'
    apiBaseUrl: string
  }
  mqtt: {
    brokerHost: string
    port: number
    topicPrefix: string
    qos: 0 | 1 | 2
    keepaliveSec: number
    username: string
    passwordMasked: string
    tlsEnabled: boolean
  }
  esp32Devices: Esp32DeviceConfig[]
  integrations: {
    databaseEngine: string
    databaseStatus: 'Configured (Local)' | 'Not connected'
    csvDefaultDelimiter: ',' | ';'
    supabaseEnabled: boolean
    restEndpointInfo: string
    wsEndpointInfo: string
  }
}

export interface GatewayServiceStatus {
  name: string
  status: 'running' | 'stopped' | 'not-available'
  uptime: string | null
  lastRestart: string | null
}

export interface GatewayLogLine {
  id: string
  timestamp: string
  level: 'INFO' | 'WARN' | 'ERROR' | 'DEBUG'
  service: string
  message: string
}

export interface GatewayMetricPoint {
  time: string
  cpuPercent: number
  ramPercent: number
  diskPercent: number
  networkKbps: number
}

export interface GatewayMonitoringData {
  hostname: string
  osKernel: string | null
  status: 'Online' | 'Degraded' | 'Offline' | 'Not available'
  lastUpdateIso: string
  cpuPercent: number | null
  ramPercent: number | null
  diskPercent: number | null
  hostUptime: string | null
  connectedDevicesCount: number
  totalDevicesCount: number
  mqttBrokerState: 'Active' | 'Stopped' | 'Not available'
  mqttClientCount: number | null
  mqttMessageRatePerSec: number | null
  mqttLastError: string | null
  metricsHistoryAvailable: boolean
  metricsHistory?: GatewayMetricPoint[]
  services: GatewayServiceStatus[]
  logs?: GatewayLogLine[]
  connectedDevices: Array<{
    nodeId: string
    machineName: string
    ip: string
    lastMessageIso: string
  }>
}

export interface CommNodeMetrics {
  nodeId: string
  machineId: ScadaMachineId
  machineName: string
  rssiDbm: number | null
  ip: string
  lastMessageIso: string
  publishSuccess: number
  publishFail: number
  expectedPerHour: number
  receivedPerHour: number
  messageLossPercent: number | null
  status: 'Online' | 'Stale' | 'Offline'
}

export interface CommTopicMetrics {
  topic: string
  lastPayloadIso: string
  messageCount: number
  ratePerSec: number | null
  status: 'Active' | 'Idle' | 'Stale'
}

export interface CommLogEvent {
  id: string
  timestamp: string
  nodeId: string
  eventType: 'connect' | 'disconnect' | 'reconnect'
  reason: string
}

export interface CommunicationMonitoringData {
  mqttStatus: 'Connected' | 'Disconnected'
  httpApiStatus: 'Not connected' | 'Healthy'
  nodesConnected: number
  totalNodes: number
  avgLatencyMs: number | null
  avgRssiDbm: number | null
  packetLossPercent: number | null
  messageRatePerSec: number | null
  totalMessagesReceived: number
  totalBytesReceived: number
  invalidPayloadCount: number
  rs485Configured: boolean
  rs485Detail?: string | null
  nodes: CommNodeMetrics[]
  topics: CommTopicMetrics[]
  series: Array<{
    time: string
    latencyMs: number | null
    msgsPerMin: number | null
    successCount: number
    failCount: number
  }>
  connectionHistory: CommLogEvent[]
}

export interface EdgeSensorMappingRow {
  sensorKey: SensorKey
  label: string
  sensorType: string
  gpioPin: string | null
  unit: string
  connectionStatus: 'OK' | 'Disconnected' | 'Invalid'
  lastValue: number | null
  lastReadIso: string | null
}

export interface EdgeHealthCheckItem {
  category: 'Wi-Fi' | 'MQTT' | 'Sensors' | 'Memory'
  status: 'Pass' | 'Warn' | 'Fail' | 'Not reported'
  reason: string
}

export interface EdgeNodeDetail {
  nodeId: string
  machineId: ScadaMachineId
  machineName: string
  status: 'Online' | 'Stale' | 'Offline'
  firmwareVersion: string | null
  ip: string
  macAddress: string | null
  wifiRssiDbm: number | null
  uptimeSec: number | null
  freeHeapBytes: number | null
  lastDataReceivedIso: string
  publishSuccessCount: number
  publishFailCount: number
  healthSummary: string
  sensorMappings: EdgeSensorMappingRow[]
  healthChecks: EdgeHealthCheckItem[]
  recentEvents: Array<{
    id: string
    timestamp: string
    level: 'Info' | 'Warning'
    message: string
  }>
}
