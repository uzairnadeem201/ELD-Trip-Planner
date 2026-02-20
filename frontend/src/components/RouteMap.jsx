import { useEffect, useRef } from 'react'
import { MapContainer, TileLayer, Polyline, Marker, Popup, useMap } from 'react-leaflet'
import L from 'leaflet'

// Fix default marker icon issue with bundlers
delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
})

function createIcon(color, size = 28) {
  return L.divIcon({
    className: 'custom-marker',
    html: `<div style="
      background:${color};
      width:${size}px;height:${size}px;
      border-radius:50%;
      border:3px solid white;
      box-shadow:0 2px 6px rgba(0,0,0,0.35);
      display:flex;align-items:center;justify-content:center;
      font-size:${size * 0.5}px;color:white;font-weight:bold;
    "></div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  })
}

function createLabelIcon(emoji, color) {
  return L.divIcon({
    className: 'custom-marker',
    html: `<div style="
      background:${color};
      width:32px;height:32px;
      border-radius:50%;
      border:3px solid white;
      box-shadow:0 2px 6px rgba(0,0,0,0.35);
      display:flex;align-items:center;justify-content:center;
      font-size:16px;
    ">${emoji}</div>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
  })
}

const STOP_ICONS = {
  pickup: createLabelIcon('📦', '#e8a838'),
  dropoff: createLabelIcon('🏁', '#dc3545'),
  fuel: createLabelIcon('⛽', '#6f42c1'),
  break: createLabelIcon('☕', '#17a2b8'),
  rest: createLabelIcon('🛏️', '#6c757d'),
}

function FitBounds({ coordinates }) {
  const map = useMap()
  useEffect(() => {
    if (coordinates && coordinates.length > 1) {
      const bounds = L.latLngBounds(coordinates)
      map.fitBounds(bounds, { padding: [40, 40] })
    }
  }, [coordinates, map])
  return null
}

export default function RouteMap({ coordinates, stops, locations }) {
  if (!coordinates || coordinates.length === 0) return null

  const center = coordinates[Math.floor(coordinates.length / 2)]

  const formatTime = (iso) => {
    const d = new Date(iso)
    return d.toLocaleString('en-US', {
      weekday: 'short', hour: 'numeric', minute: '2-digit', hour12: true,
    })
  }

  return (
    <div className="map-wrapper">
      <MapContainer center={center} zoom={6} style={{ height: '480px', borderRadius: '8px' }}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <Polyline positions={coordinates} pathOptions={{ color: '#1a3a5c', weight: 4, opacity: 0.8 }} />
        <FitBounds coordinates={coordinates} />

        {/* Start marker */}
        <Marker position={[locations.current.lat, locations.current.lng]} icon={createIcon('#28a745', 32)}>
          <Popup><strong>Start:</strong> {locations.current.name}</Popup>
        </Marker>

        {/* Stop markers */}
        {stops.map((stop, i) => {
          const loc = stop.location
          if (!loc || !loc.lat) return null
          const icon = STOP_ICONS[stop.type] || STOP_ICONS.break
          return (
            <Marker key={i} position={[loc.lat, loc.lng]} icon={icon}>
              <Popup>
                <div style={{ minWidth: 150 }}>
                  <strong>{stop.description}</strong><br />
                  <span style={{ fontSize: '0.85em', color: '#666' }}>
                    {formatTime(stop.time)} &bull; {stop.duration_hours}hr
                  </span>
                  {loc.name && <><br /><span style={{ fontSize: '0.85em' }}>{loc.name}</span></>}
                </div>
              </Popup>
            </Marker>
          )
        })}
      </MapContainer>

      <div className="map-legend">
        <span className="legend-item"><span className="legend-dot" style={{ background: '#28a745' }} /> Start</span>
        <span className="legend-item"><span className="legend-dot" style={{ background: '#e8a838' }} /> Pickup</span>
        <span className="legend-item"><span className="legend-dot" style={{ background: '#dc3545' }} /> Dropoff</span>
        <span className="legend-item"><span className="legend-dot" style={{ background: '#6f42c1' }} /> Fuel</span>
        <span className="legend-item"><span className="legend-dot" style={{ background: '#17a2b8' }} /> Break</span>
        <span className="legend-item"><span className="legend-dot" style={{ background: '#6c757d' }} /> Rest</span>
      </div>

      <style>{`
        .map-wrapper { position: relative; }
        .leaflet-container { z-index: 1; }
        .map-legend {
          display: flex;
          flex-wrap: wrap;
          gap: 1rem;
          padding: 0.75rem 0;
          justify-content: center;
        }
        .legend-item {
          display: flex;
          align-items: center;
          gap: 0.3rem;
          font-size: 0.8rem;
          color: var(--text-muted);
        }
        .legend-dot {
          width: 12px;
          height: 12px;
          border-radius: 50%;
          border: 2px solid white;
          box-shadow: 0 1px 3px rgba(0,0,0,0.2);
        }
      `}</style>
    </div>
  )
}
