export default function TripSummary({ summary, locations, legs }) {
  const formatDate = (iso) => {
    const d = new Date(iso)
    return d.toLocaleString('en-US', {
      weekday: 'short', month: 'short', day: 'numeric',
      hour: 'numeric', minute: '2-digit', hour12: true,
    })
  }

  const cards = [
    { label: 'Total Distance', value: `${summary.total_distance_miles.toLocaleString()} mi`, icon: '🛣️' },
    { label: 'Driving Time', value: `${summary.total_driving_hours} hrs`, icon: '🚛' },
    { label: 'Total Trip Time', value: `${summary.total_trip_hours} hrs`, icon: '⏱️' },
    { label: 'Stops', value: summary.number_of_stops, icon: '📍' },
    { label: 'Log Days', value: summary.number_of_log_days, icon: '📋' },
  ]

  return (
    <div className="summary-card">
      <h2 className="section-title">Trip Summary</h2>

      <div className="route-overview">
        <div className="route-point">
          <span className="point-dot start" />
          <div>
            <span className="point-label">Start</span>
            <span className="point-name">{locations.current.name}</span>
          </div>
        </div>
        <div className="route-line" />
        {legs.map((leg, i) => (
          <div key={i} className="route-leg-info">
            <span className="leg-dist">{leg.distance_miles} mi</span>
          </div>
        ))}
        <div className="route-point">
          <span className="point-dot pickup" />
          <div>
            <span className="point-label">Pickup</span>
            <span className="point-name">{locations.pickup.name}</span>
          </div>
        </div>
        <div className="route-line" />
        <div className="route-point">
          <span className="point-dot dropoff" />
          <div>
            <span className="point-label">Dropoff</span>
            <span className="point-name">{locations.dropoff.name}</span>
          </div>
        </div>
      </div>

      <div className="time-range">
        <span>Depart: <strong>{formatDate(summary.start_time)}</strong></span>
        <span className="arrow">→</span>
        <span>Arrive: <strong>{formatDate(summary.end_time)}</strong></span>
      </div>

      <div className="stats-grid">
        {cards.map((c) => (
          <div key={c.label} className="stat-card">
            <span className="stat-icon">{c.icon}</span>
            <span className="stat-value">{c.value}</span>
            <span className="stat-label">{c.label}</span>
          </div>
        ))}
      </div>

      <style>{`
        .summary-card {
          background: var(--card-bg);
          border-radius: 12px;
          padding: 1.5rem;
          margin-bottom: 1.5rem;
          box-shadow: 0 1px 4px rgba(0,0,0,0.08);
        }
        .route-overview {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          padding: 1rem 0;
          flex-wrap: wrap;
        }
        .route-point {
          display: flex;
          align-items: center;
          gap: 0.5rem;
        }
        .point-dot {
          width: 14px;
          height: 14px;
          border-radius: 50%;
          flex-shrink: 0;
        }
        .point-dot.start { background: #28a745; }
        .point-dot.pickup { background: #e8a838; }
        .point-dot.dropoff { background: #dc3545; }
        .point-label {
          font-size: 0.7rem;
          color: var(--text-muted);
          text-transform: uppercase;
          font-weight: 600;
          display: block;
        }
        .point-name {
          font-size: 0.9rem;
          font-weight: 600;
          display: block;
        }
        .route-line {
          flex: 1;
          min-width: 30px;
          height: 2px;
          background: repeating-linear-gradient(90deg, var(--border) 0, var(--border) 6px, transparent 6px, transparent 10px);
        }
        .route-leg-info {
          position: relative;
        }
        .leg-dist {
          font-size: 0.75rem;
          color: var(--text-muted);
          background: #f0f4f8;
          padding: 0.15rem 0.4rem;
          border-radius: 4px;
        }
        .time-range {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          padding: 0.75rem 1rem;
          background: #f0f4f8;
          border-radius: 8px;
          font-size: 0.9rem;
          margin-bottom: 1rem;
          flex-wrap: wrap;
        }
        .arrow { color: var(--text-muted); }
        .stats-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
          gap: 0.75rem;
        }
        .stat-card {
          background: #f8fafc;
          border: 1px solid #e8ecf0;
          border-radius: 8px;
          padding: 1rem;
          text-align: center;
          display: flex;
          flex-direction: column;
          gap: 0.2rem;
        }
        .stat-icon { font-size: 1.5rem; }
        .stat-value {
          font-size: 1.3rem;
          font-weight: 700;
          color: var(--primary);
        }
        .stat-label {
          font-size: 0.75rem;
          color: var(--text-muted);
          text-transform: uppercase;
          font-weight: 600;
          letter-spacing: 0.3px;
        }
      `}</style>
    </div>
  )
}
