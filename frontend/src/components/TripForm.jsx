import { useState } from 'react'

const EXAMPLE_TRIPS = [
  {
    label: 'Short: Chicago to Indianapolis',
    current_location: 'Chicago, IL',
    pickup_location: 'Joliet, IL',
    dropoff_location: 'Indianapolis, IN',
    current_cycle_used: 10,
  },
  {
    label: 'Medium: Dallas to Atlanta',
    current_location: 'Dallas, TX',
    pickup_location: 'Shreveport, LA',
    dropoff_location: 'Atlanta, GA',
    current_cycle_used: 5,
  },
  {
    label: 'Long: Los Angeles to New York',
    current_location: 'Los Angeles, CA',
    pickup_location: 'San Bernardino, CA',
    dropoff_location: 'New York, NY',
    current_cycle_used: 0,
  },
]

export default function TripForm({ onSubmit, loading }) {
  const [form, setForm] = useState({
    current_location: '',
    pickup_location: '',
    dropoff_location: '',
    current_cycle_used: 0,
  })

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    onSubmit({
      ...form,
      current_cycle_used: parseFloat(form.current_cycle_used) || 0,
    })
  }

  const loadExample = (ex) => {
    setForm({
      current_location: ex.current_location,
      pickup_location: ex.pickup_location,
      dropoff_location: ex.dropoff_location,
      current_cycle_used: ex.current_cycle_used,
    })
  }

  return (
    <div className="trip-form-card">
      <h2 className="form-title">Plan Your Trip</h2>
      <p className="form-subtitle">Enter trip details to generate HOS-compliant route and daily logs</p>

      <div className="example-trips">
        <span className="example-label">Quick fill:</span>
        {EXAMPLE_TRIPS.map((ex) => (
          <button
            key={ex.label}
            type="button"
            className="example-btn"
            onClick={() => loadExample(ex)}
            disabled={loading}
          >
            {ex.label}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="trip-form">
        <div className="form-grid">
          <div className="form-group">
            <label htmlFor="current_location">
              <span className="label-icon">📍</span> Current Location
            </label>
            <input
              id="current_location"
              name="current_location"
              type="text"
              value={form.current_location}
              onChange={handleChange}
              placeholder="e.g. Chicago, IL"
              required
              disabled={loading}
            />
          </div>

          <div className="form-group">
            <label htmlFor="pickup_location">
              <span className="label-icon">📦</span> Pickup Location
            </label>
            <input
              id="pickup_location"
              name="pickup_location"
              type="text"
              value={form.pickup_location}
              onChange={handleChange}
              placeholder="e.g. St. Louis, MO"
              required
              disabled={loading}
            />
          </div>

          <div className="form-group">
            <label htmlFor="dropoff_location">
              <span className="label-icon">🏁</span> Dropoff Location
            </label>
            <input
              id="dropoff_location"
              name="dropoff_location"
              type="text"
              value={form.dropoff_location}
              onChange={handleChange}
              placeholder="e.g. Nashville, TN"
              required
              disabled={loading}
            />
          </div>

          <div className="form-group">
            <label htmlFor="current_cycle_used">
              <span className="label-icon">⏱️</span> Current Cycle Used (hrs)
            </label>
            <input
              id="current_cycle_used"
              name="current_cycle_used"
              type="number"
              min="0"
              max="70"
              step="0.5"
              value={form.current_cycle_used}
              onChange={handleChange}
              disabled={loading}
            />
            <span className="form-hint">Hours used in current 70hr/8-day cycle (0-70)</span>
          </div>
        </div>

        <button type="submit" className="submit-btn" disabled={loading}>
          {loading ? 'Planning Route...' : 'Plan Trip'}
        </button>
      </form>

      <style>{`
        .trip-form-card {
          background: var(--card-bg);
          border-radius: 12px;
          padding: 2rem;
          box-shadow: 0 1px 4px rgba(0,0,0,0.08);
        }
        .form-title {
          font-size: 1.25rem;
          font-weight: 700;
          color: var(--primary);
          margin-bottom: 0.25rem;
        }
        .form-subtitle {
          color: var(--text-muted);
          font-size: 0.9rem;
          margin-bottom: 1rem;
        }
        .example-trips {
          display: flex;
          flex-wrap: wrap;
          gap: 0.5rem;
          align-items: center;
          margin-bottom: 1.25rem;
          padding: 0.75rem;
          background: #f0f4f8;
          border-radius: 8px;
        }
        .example-label {
          font-size: 0.8rem;
          font-weight: 600;
          color: var(--text-muted);
        }
        .example-btn {
          font-size: 0.78rem;
          padding: 0.3rem 0.65rem;
          border: 1px solid var(--border);
          border-radius: 6px;
          background: white;
          color: var(--primary);
          cursor: pointer;
          transition: all 0.15s;
        }
        .example-btn:hover:not(:disabled) {
          background: var(--primary);
          color: white;
          border-color: var(--primary);
        }
        .form-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 1rem;
        }
        @media (max-width: 640px) {
          .form-grid { grid-template-columns: 1fr; }
        }
        .form-group {
          display: flex;
          flex-direction: column;
          gap: 0.3rem;
        }
        .form-group label {
          font-weight: 600;
          font-size: 0.85rem;
          color: var(--text);
        }
        .label-icon {
          margin-right: 0.25rem;
        }
        .form-group input {
          padding: 0.6rem 0.85rem;
          border: 1.5px solid var(--border);
          border-radius: 8px;
          font-size: 0.95rem;
          transition: border-color 0.15s;
          outline: none;
        }
        .form-group input:focus {
          border-color: var(--primary-light);
          box-shadow: 0 0 0 3px rgba(44,95,138,0.1);
        }
        .form-hint {
          font-size: 0.75rem;
          color: var(--text-muted);
        }
        .submit-btn {
          margin-top: 1.25rem;
          width: 100%;
          padding: 0.85rem;
          font-size: 1rem;
          font-weight: 700;
          color: white;
          background: linear-gradient(135deg, var(--primary) 0%, var(--primary-light) 100%);
          border: none;
          border-radius: 8px;
          cursor: pointer;
          transition: all 0.2s;
          letter-spacing: 0.3px;
        }
        .submit-btn:hover:not(:disabled) {
          transform: translateY(-1px);
          box-shadow: 0 4px 12px rgba(26,58,92,0.3);
        }
        .submit-btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
      `}</style>
    </div>
  )
}
