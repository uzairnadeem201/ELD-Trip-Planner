import { useState } from 'react'
import TripForm from './components/TripForm'
import RouteMap from './components/RouteMap'
import TripSummary from './components/TripSummary'
import StopsList from './components/StopsList'
import DailyLogSheet from './components/DailyLogSheet'
import './App.css'

const API_BASE = import.meta.env.VITE_API_URL || ''

function App() {
  const [tripData, setTripData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const handlePlanTrip = async (formData) => {
    setLoading(true)
    setError(null)
    setTripData(null)

    try {
      const res = await fetch(`${API_BASE}/api/trip/plan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })
      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.error || 'Failed to plan trip')
      }
      setTripData(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-content">
          <div className="header-logo">
            <span className="logo-icon">🚛</span>
            <div>
              <h1>ELD Trip Planner</h1>
              <p className="header-subtitle">HOS-Compliant Route Planning</p>
            </div>
          </div>
          <div className="header-badge">FMCSA 70hr/8day</div>
        </div>
      </header>

      <main className="app-main">
        <section className="input-section">
          <TripForm onSubmit={handlePlanTrip} loading={loading} />
        </section>

        {loading && (
          <div className="loading-overlay">
            <div className="loading-card">
              <div className="spinner" />
              <p className="loading-text">Planning your route...</p>
              <p className="loading-sub">Calculating HOS-compliant stops and daily logs</p>
            </div>
          </div>
        )}

        {error && (
          <div className="error-banner">
            <span className="error-icon">!</span>
            <div>
              <strong>Error:</strong> {error}
            </div>
          </div>
        )}

        {tripData && (
          <div className="results-section">
            <TripSummary summary={tripData.summary} locations={tripData.locations} legs={tripData.route.legs} />

            <div className="map-section">
              <h2 className="section-title">Route Map</h2>
              <RouteMap
                coordinates={tripData.route.coordinates}
                stops={tripData.stops}
                locations={tripData.locations}
              />
            </div>

            <StopsList stops={tripData.stops} />

            <div className="logs-section">
              <h2 className="section-title">Daily Log Sheets</h2>
              <p className="section-desc">
                ELD daily logs for each 24-hour period (midnight to midnight)
              </p>
              {tripData.daily_logs.map((log, i) => (
                <DailyLogSheet key={log.date} log={log} dayNumber={i + 1} />
              ))}
            </div>
          </div>
        )}
      </main>

      <footer className="app-footer">
        <p>Property-carrying driver &bull; 70hr/8day cycle &bull; No adverse driving conditions</p>
      </footer>
    </div>
  )
}

export default App
