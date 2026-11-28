import {
  getDataSourceFooterLabel,
  getOverviewMachines,
} from '../services/telemetryService'

function escapePdfText(text: string): string {
  return text
    .replace(/[^\x20-\x7E]/g, (ch) => {
      if (ch === '°') return ' deg '
      if (ch === '±') return '+/-'
      if (ch === '•') return '-'
      if (ch === '—' || ch === '–') return '-'
      return ' '
    })
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)')
}

export interface PdfReportOptions {
  title: string
  subtitle?: string
  sections?: { heading: string; lines: string[] }[]
}

/**
 * Generates a valid single-page PDF 1.4 document in memory and opens it in a new browser tab.
 */
export function openInduseraPdf({
  title,
  subtitle = 'Plant Hub 01 • Central Gateway: Ubuntu Linux 22.04 LTS (192.168.1.10)',
  sections,
}: PdfReportOptions): void {
  const defaultSections =
    sections ??
    getOverviewMachines().data.map((m) => ({
      heading: `${m.name} (${m.code}) - ${m.status.toUpperCase()} (${m.healthScore}% Health) | Node: ${m.nodeId} (${m.nodeIp})`,
      lines: m.sensors.map(
        (s) =>
          `  * ${s.label}: ${s.value} ${s.unit} [${s.statusText}] (Safe: ${s.safeRange})`,
      ),
    }))

  const streamOps: string[] = []

  // Top dark navy header bar (#1E3A8A)
  streamOps.push('0.118 0.227 0.541 rg')
  streamOps.push('0 732 612 60 re f')

  // Header brand & title
  streamOps.push('1 1 1 rg')
  streamOps.push('BT /F2 18 Tf 40 760 Td (INDUSERA SCADA REPORT) Tj ET')
  streamOps.push('BT /F1 10 Tf 40 744 Td (Industrial Condition Monitoring & Telemetry Summary) Tj ET')

  // Document Title & Subtitle
  let y = 702
  streamOps.push('0.059 0.090 0.165 rg')
  streamOps.push(`BT /F2 14 Tf 40 ${y} Td (${escapePdfText(title)}) Tj ET`)
  y -= 16
  streamOps.push('0.392 0.455 0.545 rg')
  streamOps.push(`BT /F1 9 Tf 40 ${y} Td (${escapePdfText(subtitle)}) Tj ET`)
  y -= 12
  streamOps.push(
    `BT /F1 8.5 Tf 40 ${y} Td (Generated: ${escapePdfText(new Date().toLocaleString())}) Tj ET`,
  )

  // Divider line
  y -= 10
  streamOps.push('0.886 0.910 0.941 RG 1 w')
  streamOps.push(`40 ${y} m 572 ${y} l S`)
  y -= 20

  // Sections
  for (const section of defaultSections) {
    if (y < 70) break
    streamOps.push('0.118 0.227 0.541 rg')
    streamOps.push(`BT /F2 10.5 Tf 40 ${y} Td (${escapePdfText(section.heading)}) Tj ET`)
    y -= 15

    streamOps.push('0.120 0.160 0.220 rg')
    for (const line of section.lines) {
      if (y < 55) break
      streamOps.push(`BT /F3 9 Tf 46 ${y} Td (${escapePdfText(line)}) Tj ET`)
      y -= 13
    }
    y -= 8
  }

  // Footer
  streamOps.push('0.392 0.455 0.545 rg')
  streamOps.push(
    `BT /F1 8 Tf 40 32 Td (${escapePdfText(`INDUSERA Condition Monitoring Report • ${getDataSourceFooterLabel()}`)}) Tj ET`,
  )

  const contentStream = streamOps.join('\n')
  const encoder = new TextEncoder()
  const contentByteLength = encoder.encode(contentStream).length

  const objects: string[] = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R /F3 7 0 R >> >> >>\nendobj\n',
    `4 0 obj\n<< /Length ${contentByteLength} >>\nstream\n${contentStream}\nendstream\nendobj\n`,
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    '6 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n',
    '7 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>\nendobj\n',
  ]

  let pdf = '%PDF-1.4\n'
  const offsets: number[] = [0]

  for (const obj of objects) {
    offsets.push(encoder.encode(pdf).length)
    pdf += obj
  }

  const xrefOffset = encoder.encode(pdf).length
  pdf += `xref\n0 ${objects.length + 1}\n`
  pdf += '0000000000 65535 f \n'
  for (let i = 1; i <= objects.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`
  }

  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`

  const blob = new Blob([encoder.encode(pdf)], { type: 'application/pdf' })
  const url = URL.createObjectURL(blob)

  const opened = window.open(url, '_blank', 'noopener,noreferrer')
  if (!opened) {
    const link = document.createElement('a')
    link.href = url
    link.target = '_blank'
    link.rel = 'noopener noreferrer'
    link.click()
  }

  window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
}
