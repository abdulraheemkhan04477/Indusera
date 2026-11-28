export interface AlertRecord {
  id: string
  severity: 'Warning' | 'Info' | 'Resolved'
  machine: string
  node: string
  sensorTrigger: string
  valueVsLimit: string
  timestamp: string
  status: string
  handledBy: string
}

export interface MaintenanceTask {
  id: string
  title: string
  priority: 'HIGH' | 'MEDIUM' | 'LOW'
  machine: string
  assignee: string
  due: string
  status: string
  description: string
}

export interface TechnicianInfo {
  initials: string
  name: string
  role: string
  status: 'On Duty' | 'In Field' | 'Standby'
  assigned: string
  activeLoad: string
}

export interface MaintenanceHistoryRow {
  workOrder: string
  asset: string
  type: 'Inspection' | 'Preventative'
  technician: string
  dateCompleted: string
  partsReplaced: string
  cost: string
  status: string
}

export interface SensorRegistryRow {
  id: string
  machine: string
  hardwareModel: string
  currentReading: string
  mean24h: string
  minMax: string
  dataQuality: number
  status: 'Healthy' | 'Attention'
}

export interface MqttMessageRow {
  timestamp: string
  originNode: string
  topic: string
  size: string
  qos: number
  status: string
}

export interface ReportArchiveRow {
  id: string
  filename: string
  description: string
  generatedBy: string
  date: string
  format: 'PDF'
  size: string
}

export const ALERTS_LIST: AlertRecord[] = [
  {
    id: 'ALT-1049',
    severity: 'Warning',
    machine: 'Water Pump (PMP-01)',
    node: 'ESP32-02 (192.168.1.102)',
    sensorTrigger: 'DS18B20 Bearing Temp',
    valueVsLimit: '48.6°C (Limit: 45.0°C)',
    timestamp: '14m ago',
    status: 'Open (Under Review)',
    handledBy: 'Marcus Chen',
  },
  {
    id: 'ALT-1050',
    severity: 'Warning',
    machine: 'Water Pump (PMP-01)',
    node: 'ESP32-02 (192.168.1.102)',
    sensorTrigger: 'YF-S201 Coolant Flow',
    valueVsLimit: '18.4 L/m (Min: 19.0 L/m)',
    timestamp: '32m ago',
    status: 'Open (Linked WO-8914)',
    handledBy: 'Marcus Chen',
  },
  {
    id: 'EVT-1048',
    severity: 'Info',
    machine: 'Water Pump (PMP-01)',
    node: 'ESP32-02 (192.168.1.102)',
    sensorTrigger: 'Wi-Fi Signal',
    valueVsLimit: '-62 dBm (Reconnected)',
    timestamp: '11m ago',
    status: 'Auto-Resolved',
    handledBy: 'System Daemon',
  },
  {
    id: 'ALT-1042',
    severity: 'Resolved',
    machine: 'Air Compressor (CMP-01)',
    node: 'ESP32-03 (192.168.1.103)',
    sensorTrigger: 'Manifold Pressure',
    valueVsLimit: '7.6 bar (Limit: 7.5 bar)',
    timestamp: 'Yesterday',
    status: 'Resolved',
    handledBy: 'David K.',
  },
  {
    id: 'ALT-1038',
    severity: 'Resolved',
    machine: 'Industrial Motor (MTR-01)',
    node: 'ESP32-01 (192.168.1.101)',
    sensorTrigger: 'MPU6050 Vib',
    valueVsLimit: '0.29g (Limit: 0.28g)',
    timestamp: '12d ago',
    status: 'Closed',
    handledBy: 'Sarah J.',
  },
  {
    id: 'EVT-1031',
    severity: 'Info',
    machine: 'Central Gateway',
    node: 'Ubuntu Hub 01 (192.168.1.10)',
    sensorTrigger: 'Mosquitto Broker',
    valueVsLimit: '4/4 Nodes Heartbeat OK',
    timestamp: '1h ago',
    status: 'Logged',
    handledBy: 'Auto-Daemon',
  },
]

export const MAINTENANCE_TASKS: MaintenanceTask[] = [
  {
    id: 'WO-8910',
    title: 'PMP-01 Coolant Sleeve Inspection',
    priority: 'HIGH',
    machine: 'Water Pump',
    assignee: 'Marcus Chen',
    due: 'Tomorrow, 10:00 AM',
    status: 'Ready for Review',
    description:
      'Investigate thermal elevation up to 48.6°C observed in telemetry cycle. Verify flow clearance and seal status.',
  },
  {
    id: 'WO-8911',
    title: 'CMP-01 Pneumatic Seal Check',
    priority: 'MEDIUM',
    machine: 'Air Compressor',
    assignee: 'David K.',
    due: 'In 4 Days',
    status: 'Scheduled',
    description:
      'Quarterly valve inspection and acoustic check for potential micro-leaks in line manifold section.',
  },
  {
    id: 'WO-8912',
    title: 'MTR-01 Routine Bearing Grease Top-up',
    priority: 'LOW',
    machine: 'Industrial Motor',
    assignee: 'Sarah Jenkins',
    due: 'Oct 28, 2024',
    status: 'Scheduled',
    description:
      'Apply high-temperature synthetic grease to primary front and rear casing bearings.',
  },
]

export const TECHNICIANS: TechnicianInfo[] = [
  {
    initials: 'MC',
    name: 'Marcus Chen',
    role: 'Senior Hydrology Specialist',
    status: 'On Duty',
    assigned: 'PMP-01 (Pump)',
    activeLoad: '2 Orders',
  },
  {
    initials: 'SJ',
    name: 'Sarah Jenkins',
    role: 'Electro-Mechanical Tech',
    status: 'In Field',
    assigned: 'MTR-01, GBX-01',
    activeLoad: '1 Order',
  },
  {
    initials: 'DK',
    name: 'David K.',
    role: 'Pneumatics Specialist',
    status: 'Standby',
    assigned: 'CMP-01',
    activeLoad: '1 Order',
  },
]

export const MAINTENANCE_HISTORY: MaintenanceHistoryRow[] = [
  {
    workOrder: 'WO-8902',
    asset: 'Industrial Gearbox (GBX-01)',
    type: 'Inspection',
    technician: 'David K.',
    dateCompleted: 'Oct 18, 2024',
    partsReplaced: 'Synthetic Gear Oil Grade A',
    cost: '$120.00',
    status: 'Verified Optimal',
  },
  {
    workOrder: 'WO-8891',
    asset: 'Industrial Motor (MTR-01)',
    type: 'Preventative',
    technician: 'Sarah Jenkins',
    dateCompleted: 'Oct 12, 2024',
    partsReplaced: 'Terminal block lugs & leads',
    cost: '$45.00',
    status: 'Completed & Tested',
  },
  {
    workOrder: 'WO-8874',
    asset: 'Water Pump (PMP-01)',
    type: 'Inspection',
    technician: 'Marcus Chen',
    dateCompleted: 'Oct 05, 2024',
    partsReplaced: 'Impeller gasket ring',
    cost: '$85.00',
    status: 'Signed off',
  },
  {
    workOrder: 'WO-8850',
    asset: 'Air Compressor (CMP-01)',
    type: 'Preventative',
    technician: 'David K.',
    dateCompleted: 'Sep 28, 2024',
    partsReplaced: 'Intake air filter cartridge',
    cost: '$68.00',
    status: 'Completed',
  },
]

export const SENSOR_REGISTRY: SensorRegistryRow[] = [
  {
    id: 'SNS-MTR-TH01',
    machine: 'Industrial Motor (MTR-01)',
    hardwareModel: 'Dallas DS18B20 1-Wire',
    currentReading: '42.2°C',
    mean24h: '41.6°C',
    minMax: '38.4°C / 44.1°C',
    dataQuality: 100,
    status: 'Healthy',
  },
  {
    id: 'SNS-MTR-VB02',
    machine: 'Industrial Motor (MTR-01)',
    hardwareModel: 'InvenSense MPU6050',
    currentReading: '0.18g',
    mean24h: '0.18g',
    minMax: '0.11g / 0.24g',
    dataQuality: 99.8,
    status: 'Healthy',
  },
  {
    id: 'SNS-PMP-TH01',
    machine: 'Water Pump (PMP-01)',
    hardwareModel: 'Dallas DS18B20 1-Wire',
    currentReading: '48.6°C',
    mean24h: '43.7°C',
    minMax: '39.8°C / 48.6°C',
    dataQuality: 100,
    status: 'Attention',
  },
  {
    id: 'SNS-PMP-PR02',
    machine: 'Water Pump (PMP-01)',
    hardwareModel: 'U-10V Piezoresistive',
    currentReading: '3.2 bar',
    mean24h: '3.1 bar',
    minMax: '2.8 bar / 3.4 bar',
    dataQuality: 98.6,
    status: 'Healthy',
  },
  {
    id: 'SNS-CMP-PR01',
    machine: 'Air Compressor (CMP-01)',
    hardwareModel: 'Keller 4-20mA Gauge',
    currentReading: '7.1 bar',
    mean24h: '6.9 bar',
    minMax: '6.2 bar / 7.4 bar',
    dataQuality: 100,
    status: 'Healthy',
  },
  {
    id: 'SNS-GBX-VB01',
    machine: 'Industrial Gearbox (GBX-01)',
    hardwareModel: 'Wilcoxon 786A Piezo',
    currentReading: '0.22g',
    mean24h: '0.20g',
    minMax: '0.15g / 0.26g',
    dataQuality: 99.4,
    status: 'Healthy',
  },
]

export const HEALTH_30D_SERIES = [
  { day: 'Day 1', health: 93.2, limit: 85 },
  { day: 'Day 5', health: 94.1, limit: 85 },
  { day: 'Day 10', health: 95.0, limit: 85 },
  { day: 'Day 15', health: 94.3, limit: 85 },
  { day: 'Day 20', health: 93.8, limit: 85 },
  { day: 'Day 25', health: 92.9, limit: 85 },
  { day: 'Today', health: 94.0, limit: 85 },
]

export const MQTT_MESSAGES: MqttMessageRow[] = [
  {
    timestamp: '14:32:08.412',
    originNode: 'Node 01 (Motor)',
    topic: 'indusera/motor-01/telemetry',
    size: '426 B',
    qos: 1,
    status: 'ACK Received',
  },
  {
    timestamp: '14:32:07.980',
    originNode: 'Node 04 (Gearbox)',
    topic: 'indusera/gearbox-01/telemetry',
    size: '512 B',
    qos: 1,
    status: 'ACK Received',
  },
  {
    timestamp: '14:32:07.410',
    originNode: 'Node 03 (Compressor)',
    topic: 'indusera/compressor-01/telemetry',
    size: '388 B',
    qos: 1,
    status: 'ACK Received',
  },
  {
    timestamp: '14:32:06.915',
    originNode: 'Node 02 (Pump)',
    topic: 'indusera/pump-01/telemetry',
    size: '340 B',
    qos: 1,
    status: 'ACK Received',
  },
]

export const REPORT_ARCHIVES: ReportArchiveRow[] = [
  {
    id: 'REP-128',
    filename: 'Weekly_Fleet_Health_Oct_Week3.pdf',
    description: 'All 4 Machines • 99.8% fleet uptime',
    generatedBy: 'Automated Daemon',
    date: 'Oct 22, 2024',
    format: 'PDF',
    size: '4.2 MB',
  },
  {
    id: 'REP-127',
    filename: 'Spindle_M01_Vibration_Anomaly.pdf',
    description: 'High-sampling 100Hz vibration capture',
    generatedBy: 'David K.',
    date: 'Oct 21, 2024',
    format: 'PDF',
    size: '18.6 MB',
  },
  {
    id: 'REP-126',
    filename: 'Pump_P02_Hydraulic_Inspection_Q3.pdf',
    description: 'Quarterly physical check • Oil viscosity attached',
    generatedBy: 'Marcus Chen',
    date: 'Oct 19, 2024',
    format: 'PDF',
    size: '2.1 MB',
  },
]
