import React, { useState, useEffect } from 'react';
import { 
  Package, Truck, CheckCircle2, AlertCircle, Plus, 
  MapPin, User, Compass, Calendar, RefreshCw, LogOut, FileText 
} from 'lucide-react';
import LiveMap from './LiveMap';

export default function Dashboard({ user, token, onLogout }) {
  const [deliveries, setDeliveries] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [selectedDelivery, setSelectedDelivery] = useState(null);
  
  // Form states
  const [recipientName, setRecipientName] = useState('');
  const [destination, setDestination] = useState('');
  const [items, setItems] = useState('');
  const [assignedDriverId, setAssignedDriverId] = useState('');
  
  // Loading states
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Fetch all data
  const fetchData = async () => {
    try {
      // Fetch deliveries
      const delRes = await fetch('http://localhost:8000/api/deliveries');
      if (delRes.ok) {
        const delData = await delRes.json();
        setDeliveries(delData);
        // Sync selected delivery if open
        if (selectedDelivery) {
          const fresh = delData.find(d => d.id === selectedDelivery.id);
          if (fresh) setSelectedDelivery(fresh);
        }
      }

      // Fetch drivers list
      const drvRes = await fetch('http://localhost:8000/api/auth/drivers');
      if (drvRes.ok) {
        const drvData = await drvRes.json();
        setDrivers(drvData);
      }
    } catch (e) {
      console.error('Failed to sync microservice records', e);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 4000); // Poll database every 4s
    return () => clearInterval(interval);
  }, [selectedDelivery]);

  // Create new delivery
  const handleCreateDelivery = async (e) => {
    e.preventDefault();
    if (!recipientName || !destination || !items) {
      setError('Please fill out recipient, destination, and package items.');
      return;
    }

    setError('');
    setSuccess('');
    setLoading(true);

    const driverObj = drivers.find(d => d.driverId === assignedDriverId);

    try {
      const res = await fetch('http://localhost:8000/api/deliveries', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          recipientName,
          destination,
          items,
          assignedDriverId: assignedDriverId || null,
          assignedDriverName: driverObj ? driverObj.name : null
        })
      });

      if (!res.ok) throw new Error('Failed to create order shipment');

      const newOrder = await res.json();
      setDeliveries([newOrder, ...deliveries]);
      setSelectedDelivery(newOrder);

      // Reset form
      setRecipientName('');
      setDestination('');
      setItems('');
      setAssignedDriverId('');
      setSuccess('Shipment created successfully!');
      
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message || 'Microservice connection failed.');
    } finally {
      setLoading(false);
    }
  };

  // Delete/Cancel shipment
  const handleCancelDelivery = async (id) => {
    if (!window.confirm(`Are you sure you want to cancel delivery ${id}?`)) return;
    try {
      const res = await fetch(`http://localhost:8000/api/deliveries/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        setDeliveries(deliveries.filter(d => d.id !== id));
        if (selectedDelivery && selectedDelivery.id === id) {
          setSelectedDelivery(null);
        }
      }
    } catch (e) {
      alert('Failed to connect to Delivery Service');
    }
  };

  // Step driver route simulation
  const handleStepSimulation = async () => {
    if (!selectedDelivery) return;
    const { id, route, routeIndex, status } = selectedDelivery;
    if (!route || route.length === 0) return;

    let nextIndex = routeIndex + 1;
    let nextStatus = 'In Transit';

    if (nextIndex >= route.length) {
      nextIndex = route.length - 1;
      nextStatus = 'Delivered';
    } else if (nextIndex === route.length - 1) {
      nextStatus = 'Out for Delivery';
    }

    const nextCoords = route[nextIndex];

    try {
      const res = await fetch(`http://localhost:8000/api/deliveries/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          status: nextStatus,
          routeIndex: nextIndex,
          coordinates: { x: nextCoords.x, y: nextCoords.y }
        })
      });

      if (res.ok) {
        const updated = await res.json();
        setSelectedDelivery(updated);
        // Replace in list
        setDeliveries(deliveries.map(d => d.id === id ? updated : d));
      }
    } catch (e) {
      console.error('Failed to update simulation', e);
    }
  };

  // Reset simulation back to depot
  const handleResetSimulation = async () => {
    if (!selectedDelivery) return;
    const { id, route } = selectedDelivery;
    if (!route || route.length === 0) return;

    try {
      const res = await fetch(`http://localhost:8000/api/deliveries/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          status: 'In Transit',
          routeIndex: 0,
          coordinates: { x: route[0].x, y: route[0].y }
        })
      });

      if (res.ok) {
        const updated = await res.json();
        setSelectedDelivery(updated);
        setDeliveries(deliveries.map(d => d.id === id ? updated : d));
      }
    } catch (e) {
      console.error('Failed to reset simulation', e);
    }
  };

  // Calculate statistics
  const totalShipments = deliveries.length;
  const inTransitCount = deliveries.filter(d => d.status === 'In Transit' || d.status === 'Out for Delivery').length;
  const deliveredCount = deliveries.filter(d => d.status === 'Delivered').length;
  const pendingCount = deliveries.filter(d => d.status === 'Order Created' || d.status === 'Driver Assigned').length;

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
      {/* Metrics Row */}
      <div className="telemetry-row">
        <div className="glass-panel metric-card">
          <div className="metric-header">
            <span className="metric-title">Total Orders</span>
            <div className="metric-icon-wrapper" style={{ background: 'var(--info-glow)', color: 'var(--info)' }}>
              <Package size={20} />
            </div>
          </div>
          <div className="metric-value">{totalShipments}</div>
          <div className="metric-trend trend-up">All packages registered</div>
        </div>

        <div className="glass-panel metric-card">
          <div className="metric-header">
            <span className="metric-title">In Transit / Active</span>
            <div className="metric-icon-wrapper" style={{ background: 'var(--primary-glow)', color: 'var(--primary)' }}>
              <Truck size={20} />
            </div>
          </div>
          <div className="metric-value">{inTransitCount}</div>
          <div className="metric-trend trend-up">Live telemetry feed active</div>
        </div>

        <div className="glass-panel metric-card">
          <div className="metric-header">
            <span className="metric-title">Delivered Orders</span>
            <div className="metric-icon-wrapper" style={{ background: 'var(--success-glow)', color: 'var(--success)' }}>
              <CheckCircle2 size={20} />
            </div>
          </div>
          <div className="metric-value">{deliveredCount}</div>
          <div className="metric-trend trend-up">{deliveredCount > 0 ? `${Math.round((deliveredCount/totalShipments)*100)}% completion rate` : '0% completion'}</div>
        </div>

        <div className="glass-panel metric-card">
          <div className="metric-header">
            <span className="metric-title">Pending Assignment</span>
            <div className="metric-icon-wrapper" style={{ background: 'var(--warning-glow)', color: 'var(--warning)' }}>
              <AlertCircle size={20} />
            </div>
          </div>
          <div className="metric-value">{pendingCount}</div>
          <div className="metric-trend trend-down">{pendingCount} queued for driver pickup</div>
        </div>
      </div>

      {/* Main Telemetry & Action Panels */}
      <div className="telemetry-dashboard">
        {/* Left Column: Live Map */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <LiveMap 
            deliveries={deliveries} 
            selectedDelivery={selectedDelivery} 
            onSelectDelivery={setSelectedDelivery} 
          />

          {/* Simulation controller */}
          {selectedDelivery && (selectedDelivery.status === 'In Transit' || selectedDelivery.status === 'Out for Delivery' || selectedDelivery.status === 'Driver Assigned' || selectedDelivery.status === 'Delivered') && (
            <div className="glass-panel sim-controls-panel">
              <h4 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--secondary)' }}>
                <Compass size={18} />
                <span>Simulation controls for {selectedDelivery.id}</span>
              </h4>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                Simulate active GPS coordinate shifts and state updates between microservices.
              </p>
              
              <div style={{ marginTop: '0.75rem', fontSize: '0.85rem' }}>
                <strong>Current Status:</strong> <span style={{ color: 'var(--text-main)', marginLeft: '0.5rem' }}>{selectedDelivery.status}</span>
                <br/>
                <strong>Current Coord:</strong> <span style={{ color: 'var(--text-muted)', marginLeft: '0.5rem' }}>X: {Math.round(selectedDelivery.coordinates?.x)}, Y: {Math.round(selectedDelivery.coordinates?.y)}</span>
              </div>

              <div className="sim-actions">
                <button 
                  className="btn btn-primary" 
                  onClick={handleStepSimulation}
                  disabled={selectedDelivery.status === 'Delivered'}
                  style={{ padding: '0.5rem 1rem', fontSize: '0.8rem' }}
                >
                  <RefreshCw size={14} />
                  {selectedDelivery.status === 'Delivered' ? 'Finished Route' : 'Advance 1 Node'}
                </button>
                <button 
                  className="btn btn-secondary" 
                  onClick={handleResetSimulation}
                  style={{ padding: '0.5rem 1rem', fontSize: '0.8rem' }}
                >
                  Reset to Depot
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Dynamic Form / Detail Panel */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Detailed Info Panel */}
          {selectedDelivery ? (
            <div className="glass-panel" style={{ padding: '1.5rem', flex: 1 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <span style={{ fontSize: '0.7rem', color: 'var(--primary)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Shipment Details</span>
                  <h3 style={{ fontSize: '1.5rem', fontFamily: 'var(--font-heading)', margin: '0.1rem 0' }}>{selectedDelivery.id}</h3>
                </div>
                <button className="btn btn-secondary" style={{ padding: '0.3rem 0.6rem', fontSize: '0.75rem' }} onClick={() => setSelectedDelivery(null)}>
                  Close
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '1.25rem', fontSize: '0.85rem', borderTop: '1px solid var(--border-color)', paddingTop: '1rem' }}>
                <div style={{ display: 'flex', gap: '0.75rem' }}>
                  <User size={16} style={{ color: 'var(--text-dim)' }} />
                  <div>
                    <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.75rem' }}>Recipient Name</span>
                    <strong>{selectedDelivery.recipientName}</strong>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '0.75rem' }}>
                  <MapPin size={16} style={{ color: 'var(--text-dim)' }} />
                  <div>
                    <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.75rem' }}>Destination Address</span>
                    <strong>{selectedDelivery.destination}</strong>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '0.75rem' }}>
                  <FileText size={16} style={{ color: 'var(--text-dim)' }} />
                  <div>
                    <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.75rem' }}>Shipment Contents</span>
                    <span>{selectedDelivery.items}</span>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '0.75rem' }}>
                  <Truck size={16} style={{ color: 'var(--text-dim)' }} />
                  <div>
                    <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.75rem' }}>Assigned Operator</span>
                    <span>{selectedDelivery.assignedDriverName || 'Unassigned'}</span>
                  </div>
                </div>
              </div>

              {/* Delivery Event Logs */}
              <div style={{ marginTop: '1.5rem', borderTop: '1px solid var(--border-color)', paddingTop: '1.25rem' }}>
                <h4 style={{ fontSize: '0.9rem', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Calendar size={14} style={{ color: 'var(--primary)' }} />
                  <span>Telemetry Audit Logs</span>
                </h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', maxHeight: '180px', overflowY: 'auto', paddingRight: '4px' }}>
                  {selectedDelivery.logs && selectedDelivery.logs.map((log, idx) => (
                    <div key={idx} style={{ position: 'relative', paddingLeft: '1rem', borderLeft: '1.5px solid var(--primary)', fontSize: '0.75rem' }}>
                      <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--primary)', position: 'absolute', left: '-4px', top: '4px' }}></span>
                      <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)', marginBottom: '0.1rem' }}>
                        <strong>{log.status}</strong>
                        <span>{new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
                      </div>
                      <p style={{ color: 'var(--text-main)' }}>{log.message}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            /* Creation Form */
            <div className="glass-panel" style={{ padding: '1.5rem' }}>
              <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem' }}>
                <Plus size={18} style={{ color: 'var(--primary)' }} />
                <span>Create New Dispatch Shipment</span>
              </h3>

              {error && <div style={{ color: '#ef4444', fontSize: '0.8rem', marginBottom: '1rem' }}>{error}</div>}
              {success && <div style={{ color: '#10b981', fontSize: '0.8rem', marginBottom: '1rem' }}>{success}</div>}

              <form onSubmit={handleCreateDelivery}>
                <div className="form-group">
                  <label className="form-label">Recipient Name</label>
                  <input 
                    type="text" 
                    className="form-input" 
                    placeholder="e.g. John Doe"
                    value={recipientName}
                    onChange={e => setRecipientName(e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Destination Address</label>
                  <input 
                    type="text" 
                    className="form-input" 
                    placeholder="e.g. 742 Evergreen Terrace"
                    value={destination}
                    onChange={e => setDestination(e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Package Item Contents</label>
                  <input 
                    type="text" 
                    className="form-input" 
                    placeholder="e.g. Industrial bearings / electronics"
                    value={items}
                    onChange={e => setItems(e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Assign Driver Operator</label>
                  <select 
                    className="form-select"
                    value={assignedDriverId}
                    onChange={e => setAssignedDriverId(e.target.value)}
                  >
                    <option value="">-- Choose Driver (Queue Pending) --</option>
                    {drivers.map(d => (
                      <option key={d.driverId} value={d.driverId}>
                        {d.name} ({d.vehicle})
                      </option>
                    ))}
                  </select>
                </div>

                <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '1rem' }} disabled={loading}>
                  {loading ? 'Registering Shipment...' : 'Submit Dispatch Order'}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>

      {/* Shipments Data Table */}
      <div className="glass-panel table-panel">
        <div className="table-header-row">
          <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <FileText size={18} style={{ color: 'var(--primary)' }} />
            <span>Active Shipments Ledger</span>
          </h3>
          <button className="btn btn-secondary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }} onClick={fetchData}>
            Sync Records
          </button>
        </div>

        <div className="data-table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Recipient</th>
                <th>Destination</th>
                <th>Items</th>
                <th>Assigned Operator</th>
                <th>Status</th>
                <th>Created</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {deliveries.length === 0 ? (
                <tr>
                  <td colSpan="8" style={{ textAlign: 'center', color: 'var(--text-dim)', padding: '2rem' }}>
                    No delivery records registered. Use the dispatch form above to register shipments.
                  </td>
                </tr>
              ) : (
                deliveries.map((del) => {
                  let badgeClass = 'badge-created';
                  if (del.status === 'Driver Assigned') badgeClass = 'badge-assigned';
                  if (del.status === 'In Transit') badgeClass = 'badge-transit';
                  if (del.status === 'Out for Delivery') badgeClass = 'badge-transit';
                  if (del.status === 'Delivered') badgeClass = 'badge-delivered';

                  const isSelected = selectedDelivery && selectedDelivery.id === del.id;

                  return (
                    <tr 
                      key={del.id} 
                      style={{ 
                        background: isSelected ? 'rgba(99, 102, 241, 0.05)' : 'transparent',
                        borderLeft: isSelected ? '3px solid var(--primary)' : 'none',
                        cursor: 'pointer'
                      }}
                      onClick={() => setSelectedDelivery(del)}
                    >
                      <td style={{ fontWeight: 'bold', color: '#a5b4fc' }}>{del.id}</td>
                      <td>{del.recipientName}</td>
                      <td style={{ maxWidth: '200px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} title={del.destination}>
                        {del.destination}
                      </td>
                      <td style={{ maxWidth: '160px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{del.items}</td>
                      <td>{del.assignedDriverName || <span style={{ color: 'var(--text-dim)' }}>Unassigned</span>}</td>
                      <td>
                        <span className={`badge ${badgeClass}`}>{del.status}</span>
                      </td>
                      <td style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                        {new Date(del.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </td>
                      <td style={{ textAlign: 'right' }} onClick={e => e.stopPropagation()}>
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                          <button 
                            className="btn btn-secondary" 
                            style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}
                            onClick={() => setSelectedDelivery(del)}
                          >
                            Track
                          </button>
                          {user.role === 'admin' && (
                            <button 
                              className="btn btn-danger" 
                              style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}
                              onClick={() => handleCancelDelivery(del.id)}
                            >
                              Cancel
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
