import { useEffect, useState } from 'react'
import { Sidebar } from './components/layout/Sidebar'
import { TopBar } from './components/layout/TopBar'
import {
  getNotificationsList,
  startLiveTelemetrySync,
  useTelemetrySync,
} from './services/telemetryService'
import { CommunicationNetworkPage } from './pages/CommunicationNetworkPage'
import { DiagnosisPage } from './pages/DiagnosisPage'
import { EdgeNodesPage } from './pages/EdgeNodesPage'
import { LiveMonitoringPage } from './pages/LiveMonitoringPage'
import { MachineHealthPage } from './pages/MachineHealthPage'
import { MachinesPage } from './pages/MachinesPage'
import { MaintenancePage } from './pages/MaintenancePage'
import { AlertsEventsPage } from './pages/OperationsPages'
import { OverviewDashboard } from './pages/OverviewDashboard'
import { ReportsExportPage } from './pages/ReportsExportPage'
import { SensorAnalyticsPage } from './pages/SensorAnalyticsPage'
import { SettingsPage } from './pages/SettingsPage'
import { UbuntuGatewayPage } from './pages/UbuntuGatewayPage'
import type {
  NavItemId,
  SettingsSectionId,
} from './types/telemetry'

export function App() {
  const [activeNav, setActiveNav] = useState<NavItemId>('overview')
  const [settingsSection, setSettingsSection] =
    useState<SettingsSectionId>('general')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [isDark, setIsDark] = useState(false)
  const syncRevision = useTelemetrySync()
  const [readNotificationIds, setReadNotificationIds] = useState<Set<string>>(
    () => new Set(),
  )

  useEffect(() => startLiveTelemetrySync(), [])

  const notifications = getNotificationsList().data.map((n) =>
    readNotificationIds.has(n.id) ? { ...n, unread: false } : n,
  )
  void syncRevision

  useEffect(() => {
    // Redirect legacy /audit-logs or #audit-logs URLs safely to Overview
    const path = `${window.location.pathname}${window.location.hash}`.toLowerCase()
    if (path.includes('audit')) {
      window.history.replaceState(null, '', '/')
    }
  }, [])

  useEffect(() => {
    const root = document.documentElement
    if (isDark) {
      root.classList.add('dark')
    } else {
      root.classList.remove('dark')
    }
  }, [isDark])

  const handleMarkAllRead = () => {
    setReadNotificationIds(new Set(notifications.map((n) => n.id)))
  }

  const navigateToSettingsSection = (section: SettingsSectionId) => {
    setSettingsSection(section)
    setActiveNav('settings')
  }

  const renderPage = () => {
    switch (activeNav) {
      case 'overview':
        return (
          <OverviewDashboard
            searchQuery={searchQuery}
            isDark={isDark}
            onNavigate={setActiveNav}
          />
        )
      case 'machines':
        return <MachinesPage />
      case 'live-monitoring':
        return <LiveMonitoringPage isDark={isDark} />
      case 'machine-health':
        return <MachineHealthPage isDark={isDark} />
      case 'sensor-analytics':
        return <SensorAnalyticsPage isDark={isDark} />
      case 'diagnostics':
        return <DiagnosisPage />
      case 'maintenance':
        return <MaintenancePage />
      case 'alerts-events':
        return <AlertsEventsPage />
      case 'reports-export':
        return <ReportsExportPage />
      case 'communication-network':
        return (
          <CommunicationNetworkPage
            isDark={isDark}
            onConfigure={navigateToSettingsSection}
          />
        )
      case 'edge-nodes':
        return <EdgeNodesPage onConfigure={navigateToSettingsSection} />
      case 'ubuntu-gateway':
        return <UbuntuGatewayPage onConfigure={navigateToSettingsSection} />
      case 'settings':
        return (
          <SettingsPage
            key={settingsSection}
            initialSection={settingsSection}
          />
        )
    }
  }

  return (
    <div className="min-h-screen bg-[#F4F6FA] text-slate-900 transition-colors dark:bg-[#090D16] dark:text-slate-100">
      {/* Fixed Dark Sidebar */}
      <Sidebar
        activeNav={activeNav}
        onSelectNav={setActiveNav}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      {/* Main Content Shell */}
      <div className="flex min-h-screen flex-col lg:pl-[256px]">
        <TopBar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          isDark={isDark}
          onToggleTheme={() => setIsDark((prev) => !prev)}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          notifications={notifications}
          onMarkAllRead={handleMarkAllRead}
        />

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6">
          {renderPage()}
        </main>
      </div>
    </div>
  )
}

export default App
