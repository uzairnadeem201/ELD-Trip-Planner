import { useRef, useEffect } from 'react'

// Layout constants
const W = 960
const H = 580
const GRID_LEFT = 130
const GRID_RIGHT = 870
const GRID_TOP = 175
const ROW_H = 32
const GRID_W = GRID_RIGHT - GRID_LEFT
const HOUR_W = GRID_W / 24
const TOTAL_COL_X = GRID_RIGHT + 10

const STATUS_ROWS = ['off_duty', 'sleeper_berth', 'driving', 'on_duty']
const STATUS_LABELS = ['Off Duty', 'Sleeper\nBerth', 'Driving', 'On Duty\n(Not Driving)']

const COLORS = {
  headerBg: '#1a3a5c',
  headerText: '#ffffff',
  gridLine: '#c0c8d0',
  gridLineMajor: '#8a9bae',
  gridBorder: '#2c3e50',
  dutyLine: '#1565c0',
  dutyLineFill: 'rgba(21,101,192,0.06)',
  text: '#1a1a2e',
  mutedText: '#6c757d',
  labelBg: '#f0f4f8',
  remarksBg: '#fafbfc',
}

function drawLog(canvas, log, dayNumber) {
  const ctx = canvas.getContext('2d')
  const dpr = window.devicePixelRatio || 1
  canvas.width = W * dpr
  canvas.height = H * dpr
  canvas.style.width = W + 'px'
  canvas.style.height = H + 'px'
  ctx.scale(dpr, dpr)

  // Background
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, W, H)

  // --- HEADER ---
  drawHeader(ctx, log, dayNumber)

  // --- GRID ---
  drawGrid(ctx)

  // --- DUTY STATUS LINES ---
  drawDutyLines(ctx, log.events)

  // --- TOTALS ---
  drawTotals(ctx, log.totals)

  // --- REMARKS ---
  drawRemarks(ctx, log.events)
}

function drawHeader(ctx, log, dayNumber) {
  // Header bar
  ctx.fillStyle = COLORS.headerBg
  ctx.fillRect(0, 0, W, 50)

  ctx.fillStyle = COLORS.headerText
  ctx.font = 'bold 16px Arial, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText("DRIVER'S DAILY LOG", W / 2, 22)
  ctx.font = '10px Arial, sans-serif'
  ctx.fillText('(ONE CALENDAR DAY \u2014 24 HOURS)', W / 2, 38)

  // U.S. DOT label
  ctx.textAlign = 'left'
  ctx.font = '9px Arial, sans-serif'
  ctx.fillText('U.S. DEPARTMENT OF TRANSPORTATION', 15, 22)

  // Day label
  ctx.textAlign = 'right'
  ctx.font = 'bold 11px Arial, sans-serif'
  ctx.fillText(`Day ${dayNumber}`, W - 15, 22)

  // Date row
  const dateObj = new Date(log.date + 'T00:00:00')
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

  ctx.textAlign = 'left'
  const y = 75

  // Date
  ctx.font = '11px Arial, sans-serif'
  ctx.fillStyle = COLORS.mutedText
  ctx.fillText('DATE:', 15, y - 12)
  ctx.font = 'bold 18px Arial, sans-serif'
  ctx.fillStyle = COLORS.text
  ctx.fillText(
    `${monthNames[dateObj.getMonth()]} ${dateObj.getDate()}, ${dateObj.getFullYear()}`,
    15, y + 8
  )

  // Miles
  ctx.font = '11px Arial, sans-serif'
  ctx.fillStyle = COLORS.mutedText
  ctx.fillText('TOTAL MILES DRIVING TODAY:', 200, y - 12)
  ctx.font = 'bold 22px Arial, sans-serif'
  ctx.fillStyle = COLORS.text
  ctx.fillText(`${log.total_miles_driving}`, 200, y + 10)

  // Carrier info placeholders
  ctx.font = '11px Arial, sans-serif'
  ctx.fillStyle = COLORS.mutedText
  ctx.fillText('CARRIER:', 420, y - 12)
  ctx.font = '13px Arial, sans-serif'
  ctx.fillStyle = COLORS.text
  ctx.fillText('(Carrier Name)', 420, y + 6)

  ctx.font = '11px Arial, sans-serif'
  ctx.fillStyle = COLORS.mutedText
  ctx.fillText('MAIN OFFICE:', 600, y - 12)
  ctx.font = '13px Arial, sans-serif'
  ctx.fillStyle = COLORS.text
  ctx.fillText('(Office Address)', 600, y + 6)

  ctx.font = '11px Arial, sans-serif'
  ctx.fillStyle = COLORS.mutedText
  ctx.fillText('VEHICLE:', 800, y - 12)
  ctx.font = '13px Arial, sans-serif'
  ctx.fillStyle = COLORS.text
  ctx.fillText('(Unit #)', 800, y + 6)

  // Separator line
  ctx.strokeStyle = COLORS.gridLine
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(10, y + 25)
  ctx.lineTo(W - 10, y + 25)
  ctx.stroke()

  // "GRAPH GRID" subtitle
  ctx.font = 'bold 10px Arial, sans-serif'
  ctx.fillStyle = COLORS.mutedText
  ctx.textAlign = 'center'
  ctx.fillText('24-HOUR GRAPH GRID', W / 2, GRID_TOP - 45)
}

function drawGrid(ctx) {
  const gridBottom = GRID_TOP + ROW_H * 4

  // Label background
  ctx.fillStyle = COLORS.labelBg
  ctx.fillRect(10, GRID_TOP, GRID_LEFT - 15, ROW_H * 4)

  // Row labels
  ctx.textAlign = 'right'
  STATUS_LABELS.forEach((label, i) => {
    const rowY = GRID_TOP + i * ROW_H + ROW_H / 2
    const lines = label.split('\n')
    ctx.font = 'bold 10px Arial, sans-serif'
    ctx.fillStyle = COLORS.text
    if (lines.length === 1) {
      ctx.fillText(lines[0], GRID_LEFT - 8, rowY + 4)
    } else {
      ctx.fillText(lines[0], GRID_LEFT - 8, rowY - 2)
      ctx.font = '9px Arial, sans-serif'
      ctx.fillText(lines[1], GRID_LEFT - 8, rowY + 10)
    }
  })

  // Grid border
  ctx.strokeStyle = COLORS.gridBorder
  ctx.lineWidth = 2
  ctx.strokeRect(GRID_LEFT, GRID_TOP, GRID_W, ROW_H * 4)

  // Horizontal row dividers
  ctx.lineWidth = 1
  ctx.strokeStyle = COLORS.gridLine
  for (let i = 1; i < 4; i++) {
    const y = GRID_TOP + i * ROW_H
    ctx.beginPath()
    ctx.moveTo(GRID_LEFT, y)
    ctx.lineTo(GRID_RIGHT, y)
    ctx.stroke()
  }

  // Hour lines and labels
  ctx.textAlign = 'center'
  for (let h = 0; h <= 24; h++) {
    const x = GRID_LEFT + h * HOUR_W
    const isMajor = h === 0 || h === 12 || h === 24

    // Vertical hour line
    ctx.strokeStyle = isMajor ? COLORS.gridBorder : COLORS.gridLineMajor
    ctx.lineWidth = isMajor ? 2 : 1
    ctx.beginPath()
    ctx.moveTo(x, GRID_TOP)
    ctx.lineTo(x, gridBottom)
    ctx.stroke()

    // 15-minute tick lines
    if (h < 24) {
      ctx.strokeStyle = '#dde3ea'
      ctx.lineWidth = 0.5
      for (let q = 1; q < 4; q++) {
        const qx = x + q * (HOUR_W / 4)
        ctx.beginPath()
        ctx.moveTo(qx, GRID_TOP)
        ctx.lineTo(qx, gridBottom)
        ctx.stroke()
      }
    }

    // Hour labels (top)
    if (h < 24) {
      ctx.font = '9px Arial, sans-serif'
      ctx.fillStyle = COLORS.mutedText
      const label = h === 0 ? 'Mid-\nnight' : h === 12 ? 'Noon' : h > 12 ? `${h - 12}` : `${h}`
      const lx = x + HOUR_W / 2
      if (h === 0) {
        ctx.font = '7px Arial, sans-serif'
        ctx.fillText('Mid-', lx, GRID_TOP - 16)
        ctx.fillText('night', lx, GRID_TOP - 7)
      } else {
        ctx.fillText(label, lx, GRID_TOP - 8)
      }
    }
    // Last label
    if (h === 24) {
      ctx.font = '7px Arial, sans-serif'
      ctx.fillStyle = COLORS.mutedText
      ctx.fillText('Mid-', x, GRID_TOP - 16)
      ctx.fillText('night', x, GRID_TOP - 7)
    }
  }

  // AM/PM indicators
  ctx.font = '8px Arial, sans-serif'
  ctx.fillStyle = COLORS.mutedText
  ctx.fillText('AM', GRID_LEFT + 6 * HOUR_W, GRID_TOP - 25)
  ctx.fillText('PM', GRID_LEFT + 18 * HOUR_W, GRID_TOP - 25)

  // Totals header
  ctx.textAlign = 'center'
  ctx.font = 'bold 9px Arial, sans-serif'
  ctx.fillStyle = COLORS.text
  ctx.fillText('TOTAL', TOTAL_COL_X + 35, GRID_TOP - 16)
  ctx.fillText('HOURS', TOTAL_COL_X + 35, GRID_TOP - 6)
}

function drawDutyLines(ctx, events) {
  if (!events || events.length === 0) return

  ctx.strokeStyle = COLORS.dutyLine
  ctx.lineWidth = 3
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'

  // Sort events by start time
  const sorted = [...events].sort((a, b) => a.start_hour - b.start_hour)

  // Draw filled areas first (subtle background)
  sorted.forEach((ev) => {
    const rowIdx = STATUS_ROWS.indexOf(ev.type)
    if (rowIdx === -1) return

    const x1 = GRID_LEFT + ev.start_hour * HOUR_W
    const x2 = GRID_LEFT + ev.end_hour * HOUR_W
    const y = GRID_TOP + rowIdx * ROW_H

    ctx.fillStyle = COLORS.dutyLineFill
    ctx.fillRect(x1, y, x2 - x1, ROW_H)
  })

  // Draw the connected duty status line
  ctx.beginPath()
  ctx.strokeStyle = COLORS.dutyLine
  ctx.lineWidth = 2.5

  let prevRowIdx = -1
  let started = false

  sorted.forEach((ev) => {
    const rowIdx = STATUS_ROWS.indexOf(ev.type)
    if (rowIdx === -1) return

    const x1 = GRID_LEFT + ev.start_hour * HOUR_W
    const x2 = GRID_LEFT + ev.end_hour * HOUR_W
    const y = GRID_TOP + rowIdx * ROW_H + ROW_H / 2

    if (!started) {
      ctx.moveTo(x1, y)
      started = true
    } else {
      // Vertical line from previous row to this row
      const prevY = GRID_TOP + prevRowIdx * ROW_H + ROW_H / 2
      ctx.lineTo(x1, prevY)
      ctx.lineTo(x1, y)
    }

    // Horizontal line across the event duration
    ctx.lineTo(x2, y)
    prevRowIdx = rowIdx
  })

  ctx.stroke()

  // Draw small dots at transitions
  let prevRow2 = -1
  sorted.forEach((ev) => {
    const rowIdx = STATUS_ROWS.indexOf(ev.type)
    if (rowIdx === -1) return
    const x1 = GRID_LEFT + ev.start_hour * HOUR_W
    const y = GRID_TOP + rowIdx * ROW_H + ROW_H / 2

    if (prevRow2 !== -1 && prevRow2 !== rowIdx) {
      ctx.fillStyle = COLORS.dutyLine
      ctx.beginPath()
      ctx.arc(x1, y, 3, 0, Math.PI * 2)
      ctx.fill()
    }
    prevRow2 = rowIdx
  })
}

function drawTotals(ctx, totals) {
  ctx.textAlign = 'center'
  ctx.font = 'bold 14px Arial, sans-serif'

  STATUS_ROWS.forEach((status, i) => {
    const y = GRID_TOP + i * ROW_H + ROW_H / 2 + 5
    const hrs = totals[status] || 0
    ctx.fillStyle = hrs > 0 ? COLORS.text : COLORS.gridLine
    ctx.fillText(hrs.toFixed(hrs % 1 === 0 ? 0 : 1), TOTAL_COL_X + 35, y)
  })

  // Total of all
  const totalAll = Object.values(totals).reduce((s, v) => s + v, 0)
  const totalY = GRID_TOP + 4 * ROW_H + 18
  ctx.fillStyle = COLORS.mutedText
  ctx.font = '9px Arial, sans-serif'
  ctx.fillText('TOTAL', TOTAL_COL_X + 35, totalY)
  ctx.font = 'bold 16px Arial, sans-serif'
  ctx.fillStyle = COLORS.text
  ctx.fillText(`=${totalAll.toFixed(totalAll % 1 === 0 ? 0 : 1)}`, TOTAL_COL_X + 35, totalY + 16)
}

function drawRemarks(ctx, events) {
  const remarksY = GRID_TOP + 4 * ROW_H + 50

  // Remarks header
  ctx.fillStyle = COLORS.headerBg
  ctx.fillRect(10, remarksY, W - 20, 24)
  ctx.font = 'bold 11px Arial, sans-serif'
  ctx.fillStyle = COLORS.headerText
  ctx.textAlign = 'left'
  ctx.fillText('REMARKS', 20, remarksY + 16)

  // Remarks area
  ctx.fillStyle = COLORS.remarksBg
  ctx.fillRect(10, remarksY + 24, W - 20, H - remarksY - 34)
  ctx.strokeStyle = COLORS.gridLine
  ctx.lineWidth = 1
  ctx.strokeRect(10, remarksY, W - 20, H - remarksY - 10)

  // Gather location remarks from events with duty status changes
  const remarks = []
  const seen = new Set()
  events.forEach((ev) => {
    if (ev.description && ev.description !== 'Off Duty') {
      const loc = ev.location?.name || ''
      const key = `${ev.description}${loc}`
      if (!seen.has(key)) {
        seen.add(key)
        const timeStr = formatHour(ev.start_hour)
        let text = `${timeStr} - ${ev.description}`
        if (loc) text += ` (${loc})`
        remarks.push(text)
      }
    }
  })

  ctx.font = '10px Arial, sans-serif'
  ctx.fillStyle = COLORS.text
  ctx.textAlign = 'left'
  const maxRemarks = 6
  remarks.slice(0, maxRemarks).forEach((r, i) => {
    ctx.fillText(r, 20, remarksY + 42 + i * 16)
  })
  if (remarks.length > maxRemarks) {
    ctx.fillStyle = COLORS.mutedText
    ctx.fillText(`... and ${remarks.length - maxRemarks} more`, 20, remarksY + 42 + maxRemarks * 16)
  }
}

function formatHour(h) {
  const hours = Math.floor(h)
  const mins = Math.round((h - hours) * 60)
  const period = hours < 12 ? 'AM' : 'PM'
  const display = hours === 0 ? 12 : hours > 12 ? hours - 12 : hours
  return `${display}:${mins.toString().padStart(2, '0')} ${period}`
}


export default function DailyLogSheet({ log, dayNumber }) {
  const canvasRef = useRef(null)

  useEffect(() => {
    if (canvasRef.current && log) {
      drawLog(canvasRef.current, log, dayNumber)
    }
  }, [log, dayNumber])

  const dateObj = new Date(log.date + 'T00:00:00')
  const dateLabel = dateObj.toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  })

  return (
    <div className="log-sheet-wrapper">
      <div className="log-sheet-header">
        <span className="log-day-badge">Day {dayNumber}</span>
        <span className="log-date">{dateLabel}</span>
        <span className="log-miles">{log.total_miles_driving} miles driven</span>
      </div>
      <div className="log-canvas-container">
        <canvas ref={canvasRef} />
      </div>

      <style>{`
        .log-sheet-wrapper {
          background: var(--card-bg);
          border-radius: 12px;
          margin-bottom: 1.5rem;
          box-shadow: 0 1px 4px rgba(0,0,0,0.08);
          overflow: hidden;
        }
        .log-sheet-header {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          padding: 0.75rem 1.25rem;
          background: #f0f4f8;
          border-bottom: 1px solid var(--border);
          flex-wrap: wrap;
        }
        .log-day-badge {
          background: var(--primary);
          color: white;
          padding: 0.2rem 0.6rem;
          border-radius: 4px;
          font-weight: 700;
          font-size: 0.8rem;
        }
        .log-date {
          font-weight: 600;
          font-size: 0.95rem;
        }
        .log-miles {
          color: var(--text-muted);
          font-size: 0.85rem;
          margin-left: auto;
        }
        .log-canvas-container {
          padding: 1rem;
          overflow-x: auto;
        }
        .log-canvas-container canvas {
          display: block;
          max-width: 100%;
          height: auto;
        }
      `}</style>
    </div>
  )
}
