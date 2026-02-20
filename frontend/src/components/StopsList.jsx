export default function StopsList({ stops }) {
  if (!stops || stops.length === 0) return null

  const typeConfig = {
    pickup: { color: '#e8a838', label: 'Pickup', bg: '#fef7ec' },
    dropoff: { color: '#dc3545', label: 'Dropoff', bg: '#fef2f2' },
    fuel: { color: '#6f42c1', label: 'Fuel', bg: '#f5f0ff' },
    break: { color: '#17a2b8', label: 'Break', bg: '#eef9fc' },
    rest: { color: '#6c757d', label: 'Rest', bg: '#f3f4f5' },
  }

  const formatTime = (iso) => {
    const d = new Date(iso)
    return d.toLocaleString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    })
  }

  const formatDuration = (hrs) => {
    if (hrs >= 1) {
      const h = Math.floor(hrs)
      const m = Math.round((hrs - h) * 60)
      return m > 0 ? `${h}h ${m}m` : `${h}h`
    }
    return `${Math.round(hrs * 60)}m`
  }

  return (
    <div className="stops-card">
      <h2 className="section-title">Stops & Rest Schedule</h2>
      <div className="stops-timeline">
        {stops.map((stop, i) => {
          const cfg = typeConfig[stop.type] || typeConfig.break
          return (
            <div key={i} className="stop-item">
              <div className="stop-connector">
                <div className="stop-dot" style={{ background: cfg.color }} />
                {i < stops.length - 1 && <div className="stop-line" />}
              </div>
              <div className="stop-content" style={{ background: cfg.bg }}>
                <div className="stop-header">
                  <span className="stop-badge" style={{ background: cfg.color }}>{cfg.label}</span>
                  <span className="stop-duration">{formatDuration(stop.duration_hours)}</span>
                </div>
                <div className="stop-desc">{stop.description}</div>
                <div className="stop-meta">
                  <span>{formatTime(stop.time)}</span>
                  {stop.location?.name && <span> &bull; {stop.location.name}</span>}
                </div>
              </div>
            </div>
          )
        })}
      </div>

      <style>{`
        .stops-card {
          background: var(--card-bg);
          border-radius: 12px;
          padding: 1.5rem;
          margin-bottom: 1.5rem;
          box-shadow: 0 1px 4px rgba(0,0,0,0.08);
        }
        .stops-timeline {
          display: flex;
          flex-direction: column;
        }
        .stop-item {
          display: flex;
          gap: 0.75rem;
        }
        .stop-connector {
          display: flex;
          flex-direction: column;
          align-items: center;
          width: 20px;
          flex-shrink: 0;
        }
        .stop-dot {
          width: 14px;
          height: 14px;
          border-radius: 50%;
          border: 2px solid white;
          box-shadow: 0 1px 3px rgba(0,0,0,0.2);
          flex-shrink: 0;
          margin-top: 0.75rem;
        }
        .stop-line {
          width: 2px;
          flex: 1;
          background: var(--border);
          min-height: 10px;
        }
        .stop-content {
          flex: 1;
          border-radius: 8px;
          padding: 0.75rem 1rem;
          margin-bottom: 0.5rem;
        }
        .stop-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 0.25rem;
        }
        .stop-badge {
          color: white;
          font-size: 0.7rem;
          font-weight: 700;
          padding: 0.15rem 0.5rem;
          border-radius: 4px;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }
        .stop-duration {
          font-size: 0.85rem;
          font-weight: 600;
          color: var(--text-muted);
        }
        .stop-desc {
          font-weight: 600;
          font-size: 0.9rem;
          margin-bottom: 0.15rem;
        }
        .stop-meta {
          font-size: 0.8rem;
          color: var(--text-muted);
        }
      `}</style>
    </div>
  )
}
