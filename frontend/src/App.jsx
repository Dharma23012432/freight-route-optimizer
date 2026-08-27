import { useState, useEffect } from 'react';
import axios from 'axios';
import { MapContainer, TileLayer, Marker, Popup, Polyline } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './App.css';

// Fix default marker icon issue with Leaflet + bundlers
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

// Custom industrial/logistics styled map pins
const createCustomMarker = (isDepot, index) => {
  return L.divIcon({
    className: 'custom-map-icon',
    html: `
      <div class="map-pin ${isDepot ? 'map-pin-depot' : 'map-pin-stop'}">
        <div class="pin-head">
          <span>${isDepot ? 'DEPOT' : (index !== undefined ? index + 1 : '•')}</span>
        </div>
        <div class="pin-tail"></div>
      </div>
    `,
    iconSize: isDepot ? [64, 36] : [34, 36],
    iconAnchor: isDepot ? [32, 36] : [17, 36],
    popupAnchor: [0, -34],
  });
};

const API_BASE = 'http://localhost:5000/api';
const CHENNAI_CENTER = [13.0827, 80.2707];

function App() {
  const [addresses, setAddresses] = useState([]);
  const [form, setForm] = useState({ name: '', fullAddress: '', lat: '', lng: '', isDepot: false });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchAddresses = async () => {
    try {
      const res = await axios.get(`${API_BASE}/addresses`);
      setAddresses(res.data);
    } catch {
      // Backend not running or offline
    }
  };

  useEffect(() => {
    fetchAddresses();
  }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await axios.post(`${API_BASE}/addresses`, {
        ...form,
        lat: parseFloat(form.lat),
        lng: parseFloat(form.lng)
      });
      setForm({ name: '', fullAddress: '', lat: '', lng: '', isDepot: false });
      fetchAddresses();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to add address');
    }
  };

  const handleDelete = async (id) => {
    try {
      await axios.delete(`${API_BASE}/addresses/${id}`);
      fetchAddresses();
      setResult(null);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to delete stop');
    }
  };

  const handleOptimize = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await axios.get(`${API_BASE}/route/optimize`);
      setResult(res.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to optimize route');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async () => {
    try {
      await axios.delete(`${API_BASE}/addresses`);
      setAddresses([]);
      setResult(null);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to reset stops');
    }
  };

  const routeToShow = result?.optimized?.stops || [];
  // Use real road-following geometry when available; fall back to straight lines between stops
  const positions = result?.routeGeometry?.length
    ? result.routeGeometry
    : routeToShow.map(s => [s.lat, s.lng]);

  const depotCount = addresses.filter(a => a.isDepot).length;
  const stopCount = addresses.length - depotCount;

  return (
    <div className="app">
      {/* Top Navigation Bar */}
      <header className="app-header">
        <div className="brand-section">
          <div className="brand-icon">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2" />
              <path d="M15 18H9" />
              <path d="M19 18h2a1 1 0 0 0 1-1v-5l-4-4h-4v10" />
              <circle cx="7" cy="18" r="2" />
              <circle cx="17" cy="18" r="2" />
            </svg>
          </div>
          <div>
            <div className="brand-title-row">
              <h1 className="brand-title">Freight Route Optimizer</h1>
              <span className="brand-pill">LOGISTICS DISPATCH</span>
            </div>
            <p className="brand-subtitle">Automated multi-stop TSP sequencing & road network distance minimization</p>
          </div>
        </div>

        <div className="header-status">
          <div className="status-indicator">
            <span className="status-dot"></span>
            <span className="status-text">{result ? 'Route Active' : 'Ready for Dispatch'}</span>
          </div>
          <div className="manifest-badge">
            <span>{addresses.length} Waypoints</span>
          </div>
        </div>
      </header>

      {/* Main Workspace Layout */}
      <div className="layout">
        {/* Left Control Sidebar */}
        <aside className="sidebar">
          {/* Add Stop Form Card */}
          <section className="card form-card">
            <div className="card-header">
              <div className="card-header-icon">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                  <circle cx="12" cy="10" r="3" />
                </svg>
              </div>
              <div>
                <h2>Add Delivery Stop</h2>
                <span className="card-subhead">Register depot or customer delivery waypoint</span>
              </div>
            </div>

            <form onSubmit={handleAdd} className="add-form">
              <div className="form-group">
                <label className="input-label">Stop / Facility Name</label>
                <input
                  className="input-field"
                  placeholder="e.g. Central Warehouse, North Hub, Client A"
                  value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label className="input-label">Full Street Address</label>
                <input
                  className="input-field"
                  placeholder="e.g. 42 Harbor Road, Industrial Zone"
                  value={form.fullAddress}
                  onChange={e => setForm({ ...form, fullAddress: e.target.value })}
                  required
                />
              </div>

              <div className="coord-grid">
                <div className="form-group">
                  <label className="input-label">Latitude</label>
                  <div className="input-with-prefix">
                    <span className="input-prefix">LAT</span>
                    <input
                      className="input-field prefix-input"
                      placeholder="13.0827"
                      type="number"
                      step="any"
                      value={form.lat}
                      onChange={e => setForm({ ...form, lat: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="input-label">Longitude</label>
                  <div className="input-with-prefix">
                    <span className="input-prefix">LNG</span>
                    <input
                      className="input-field prefix-input"
                      placeholder="80.2707"
                      type="number"
                      step="any"
                      value={form.lng}
                      onChange={e => setForm({ ...form, lng: e.target.value })}
                      required
                    />
                  </div>
                </div>
              </div>

              <label className={`depot-toggle-card ${form.isDepot ? 'is-active' : ''}`}>
                <input
                  type="checkbox"
                  checked={form.isDepot}
                  onChange={e => setForm({ ...form, isDepot: e.target.checked })}
                />
                <div className="depot-toggle-content">
                  <div className="depot-icon-badge">🏢</div>
                  <div>
                    <span className="depot-title">Mark as Depot / Starting Warehouse</span>
                    <span className="depot-desc">Fleet will dispatch and return from this origin point</span>
                  </div>
                </div>
              </label>

              <button type="submit" className="btn btn-add">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="12" y1="5" x2="12" y2="19" />
                  <line x1="5" y1="12" x2="19" y2="12" />
                </svg>
                <span>Add Stop to Manifest</span>
              </button>
            </form>

            {error && (
              <div className="alert-error">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="8" x2="12" y2="12" />
                  <line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
                <span>{error}</span>
              </div>
            )}
          </section>

          {/* Delivery Manifest / Stop List Card */}
          <section className="card stops-card">
            <div className="card-header space-between">
              <div className="flex-row gap-2">
                <div className="card-header-icon">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="8" y1="6" x2="21" y2="6" />
                    <line x1="8" y1="12" x2="21" y2="12" />
                    <line x1="8" y1="18" x2="21" y2="18" />
                    <line x1="3" y1="6" x2="3.01" y2="6" />
                    <line x1="3" y1="12" x2="3.01" y2="12" />
                    <line x1="3" y1="18" x2="3.01" y2="18" />
                  </svg>
                </div>
                <div>
                  <h2>Delivery Manifest</h2>
                  <span className="card-subhead">{depotCount} Depot · {stopCount} Drops</span>
                </div>
              </div>
              <span className="count-pill">{addresses.length} Total</span>
            </div>

            {addresses.length === 0 ? (
              <div className="empty-manifest">
                <div className="empty-icon">📍</div>
                <p className="empty-title">No Stops in Manifest</p>
                <p className="empty-text">Add your warehouse depot and at least one delivery stop to calculate optimal routes.</p>
              </div>
            ) : (
              <ul className="address-list">
                {addresses.map((a, idx) => (
                  <li key={a._id} className={`address-item ${a.isDepot ? 'depot-item' : ''}`}>
                    <div className="stop-badge-col">
                      {a.isDepot ? (
                        <span className="badge badge-depot">DEPOT</span>
                      ) : (
                        <span className="badge badge-stop">STOP {idx + 1}</span>
                      )}
                    </div>
                    <div className="stop-info-col">
                      <strong className="stop-name">{a.name}</strong>
                      <span className="stop-address">{a.fullAddress}</span>
                      <span className="stop-coords">
                        {Number(a.lat).toFixed(4)}, {Number(a.lng).toFixed(4)}
                      </span>
                    </div>
                    <button
                      className="delete-btn"
                      onClick={() => handleDelete(a._id)}
                      title="Remove stop"
                      aria-label="Remove stop"
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <line x1="18" y1="6" x2="6" y2="18" />
                        <line x1="6" y1="6" x2="18" y2="18" />
                      </svg>
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <div className="actions">
              <button
                onClick={handleOptimize}
                disabled={addresses.length < 2 || loading}
                className="btn btn-primary"
              >
                {loading ? (
                  <>
                    <span className="btn-spinner"></span>
                    <span>Optimizing Route...</span>
                  </>
                ) : (
                  <>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
                    </svg>
                    <span>Optimize Route</span>
                  </>
                )}
              </button>
              <button
                onClick={handleReset}
                disabled={addresses.length === 0}
                className="btn btn-secondary"
              >
                Reset All
              </button>
            </div>
          </section>

          {/* Results Dashboard Card */}
          {result && (
            <section className="card results-card">
              <div className="card-header space-between">
                <div className="flex-row gap-2">
                  <div className="card-header-icon success-icon">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  </div>
                  <div>
                    <h2>Optimization Results</h2>
                    <span className="card-subhead">Nearest-Neighbor Solution</span>
                  </div>
                </div>
                <span className="engine-pill">
                  {result.dataSource === 'openrouteservice' ? 'OSRM Highway Data' : 'Haversine Matrix'}
                </span>
              </div>

              {/* Stat Hero: Distance Saved */}
              <div className="hero-stat-card">
                <div className="stat-header">
                  <span className="stat-label">TOTAL DISTANCE SAVED</span>
                  <span className="stat-badge">+{result.savings.percent}% EFFICIENCY</span>
                </div>
                <div className="stat-value-row">
                  <span className="stat-number">{result.savings.distanceKm}</span>
                  <span className="stat-unit">km saved</span>
                </div>
                <div className="stat-progress-track">
                  <div
                    className="stat-progress-bar"
                    style={{ width: `${Math.min(Math.max(result.savings.percent, 5), 100)}%` }}
                  ></div>
                </div>
              </div>

              {/* Side by side comparison stats */}
              <div className="stats-grid">
                <div className="stat-box optimized-box">
                  <span className="box-label">OPTIMIZED ROUTE</span>
                  <div className="box-value-row">
                    <span className="box-number">{result.optimized.totalDistanceKm}</span>
                    <span className="box-unit">km</span>
                  </div>
                  {result.optimized.totalDurationMin !== undefined && (
                    <span className="box-sub">Est. {result.optimized.totalDurationMin} mins</span>
                  )}
                </div>

                <div className="stat-box naive-box">
                  <span className="box-label">UNOPTIMIZED (NAIVE)</span>
                  <div className="box-value-row">
                    <span className="box-number">{result.naive.totalDistanceKm}</span>
                    <span className="box-unit">km</span>
                  </div>
                  {result.naive.totalDurationMin !== undefined && (
                    <span className="box-sub">Est. {result.naive.totalDurationMin} mins</span>
                  )}
                </div>
              </div>

              {/* Waypoint Timeline Sequence */}
              <div className="sequence-section">
                <h3 className="sequence-title">Dispatch Sequence ({result.optimized.stops.length} Stops)</h3>
                <div className="timeline-list">
                  {result.optimized.stops.map((s, idx) => {
                    const isFirst = idx === 0;
                    const isLast = idx === result.optimized.stops.length - 1;
                    return (
                      <div key={s.id || idx} className="timeline-step">
                        <div className="timeline-node-col">
                          <div className={`timeline-node ${isFirst ? 'node-depot' : 'node-stop'}`}>
                            {isFirst ? '★' : idx + 1}
                          </div>
                          {!isLast && <div className="timeline-connector"></div>}
                        </div>
                        <div className="timeline-content">
                          <div className="timeline-step-header">
                            <span className="timeline-name">{s.name}</span>
                            {isFirst && <span className="timeline-badge-depot">DEPOT</span>}
                          </div>
                          {s.fullAddress && (
                            <span className="timeline-address">{s.fullAddress}</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
          )}
        </aside>

        {/* Right Map Canvas */}
        <main className="map-wrapper">
          <div className="map-floating-overlay">
            <div className="map-badge">
              <span className="map-pulse"></span>
              <span>{addresses.length} Stops Plotted {result ? '· Optimized Route Active' : ''}</span>
            </div>
          </div>

          <MapContainer
            center={CHENNAI_CENTER}
            zoom={12}
            scrollWheelZoom={true}
            className="leaflet-map-canvas"
          >
            <TileLayer
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            />
            {addresses.map((a, idx) => (
              <Marker
                key={a._id}
                position={[a.lat, a.lng]}
                icon={createCustomMarker(a.isDepot, idx)}
              >
                <Popup className="custom-leaflet-popup">
                  <div className="popup-card">
                    <span className={`popup-tag ${a.isDepot ? 'popup-tag-depot' : 'popup-tag-stop'}`}>
                      {a.isDepot ? 'ORIGIN DEPOT' : `STOP ${idx + 1}`}
                    </span>
                    <h4 className="popup-title">{a.name}</h4>
                    <p className="popup-address">{a.fullAddress}</p>
                    <div className="popup-coords">
                      <span>LAT: {a.lat}</span>
                      <span>LNG: {a.lng}</span>
                    </div>
                  </div>
                </Popup>
              </Marker>
            ))}

            {/* Glowing polyline background for crisp contrast */}
            {positions.length > 1 && (
              <Polyline
                positions={positions}
                pathOptions={{
                  color: '#1d4ed8',
                  weight: 8,
                  opacity: 0.25,
                  lineCap: 'round',
                  lineJoin: 'round'
                }}
              />
            )}
            {/* Main sharp route line */}
            {positions.length > 1 && (
              <Polyline
                positions={positions}
                pathOptions={{
                  color: '#2563eb',
                  weight: 4,
                  opacity: 0.95,
                  lineCap: 'round',
                  lineJoin: 'round'
                }}
              />
            )}
          </MapContainer>
        </main>
      </div>
    </div>
  );
}

export default App;
