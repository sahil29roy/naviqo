import React from 'react';
import { MapPin, Navigation } from 'lucide-react';

export default function LiveMap({ deliveries, selectedDelivery, onSelectDelivery }) {
  // Pre-drawn city structures
  const staticDepots = [
    { name: 'Depot Alpha (North)', x: 10, y: 15 },
    { name: 'Depot Beta (South)', x: 15, y: 80 },
    { name: 'Depot Gamma (East)', x: 80, y: 30 }
  ];

  const cityRoads = [
    // Vertical Highways
    { x1: 15, y1: 5, x2: 15, y2: 95 },
    { x1: 50, y1: 5, x2: 50, y2: 95 },
    { x1: 80, y1: 5, x2: 80, y2: 95 },
    // Horizontal Highways
    { x1: 5, y1: 20, x2: 95, y2: 20 },
    { x1: 5, y1: 55, x2: 95, y2: 55 },
    { x1: 5, y1: 80, x2: 95, y2: 80 },
    // Diagonals / Connectors
    { x1: 15, y1: 20, x2: 50, y2: 55 },
    { x1: 50, y1: 55, x2: 80, y2: 80 }
  ];

  return (
    <div className="glass-panel map-container">
      <div className="map-header">
        <h3 style={{ display: 'flex', alignContent: 'center', gap: '0.5rem' }}>
          <Navigation size={18} style={{ color: 'var(--secondary)' }} />
          <span>Real-Time Fleet Grid</span>
        </h3>
        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
          Active Vectors: {deliveries.filter(d => d.status === 'In Transit').length} tracking
        </span>
      </div>

      <div className="map-body">
        <div className="map-grid-overlay"></div>

        <svg viewBox="0 0 100 100" className="map-svg">
          {/* Draw City Roads */}
          {cityRoads.map((road, idx) => (
            <line
              key={`road-${idx}`}
              x1={road.x1}
              y1={road.y1}
              x2={road.x2}
              y2={road.y2}
              stroke="rgba(255, 255, 255, 0.05)"
              strokeWidth="1.5"
              strokeDasharray="2,2"
            />
          ))}

          {/* Draw Route Paths for Shipments in Transit */}
          {deliveries
            .filter(d => d.status === 'In Transit' || d.status === 'Out for Delivery')
            .map((del) => {
              const isSelected = selectedDelivery && selectedDelivery.id === del.id;
              if (!del.route || del.route.length < 2) return null;

              // Build path string
              const pathString = del.route
                .map((point, idx) => `${idx === 0 ? 'M' : 'L'} ${point.x} ${point.y}`)
                .join(' ');

              return (
                <path
                  key={`path-${del.id}`}
                  d={pathString}
                  fill="none"
                  stroke={isSelected ? 'var(--primary)' : 'rgba(99, 102, 241, 0.2)'}
                  strokeWidth={isSelected ? '1' : '0.6'}
                  strokeDasharray={isSelected ? 'none' : '1, 1'}
                  style={{ transition: 'all 0.5s ease' }}
                />
              );
            })}

          {/* Draw static depots */}
          {staticDepots.map((depot, idx) => (
            <g key={`depot-${idx}`}>
              <circle cx={depot.x} cy={depot.y} r="2.5" fill="#1e293b" stroke="var(--secondary)" strokeWidth="0.8" />
              <circle cx={depot.x} cy={depot.y} r="0.8" fill="var(--secondary)" />
              <text x={depot.x + 3} y={depot.y + 1} fill="var(--text-dim)" fontSize="2" fontWeight="600">
                {depot.name.split(' ')[0]}
              </text>
            </g>
          ))}

          {/* Draw Delivery Targets */}
          {deliveries.map((del) => {
            if (del.status === 'Delivered' || del.status === 'Cancelled') return null;
            
            const isSelected = selectedDelivery && selectedDelivery.id === del.id;
            const destNode = del.route ? del.route[del.route.length - 1] : null;
            if (!destNode) return null;

            return (
              <g key={`dest-${del.id}`} style={{ cursor: 'pointer' }} onClick={() => onSelectDelivery(del)}>
                <circle
                  cx={destNode.x}
                  cy={destNode.y}
                  r={isSelected ? '3.5' : '2'}
                  fill="none"
                  stroke={isSelected ? 'var(--secondary)' : 'rgba(6, 182, 212, 0.4)'}
                  strokeWidth="0.5"
                  className={isSelected ? 'pulse-effect' : ''}
                />
                <circle cx={destNode.x} cy={destNode.y} r="1" fill="var(--secondary)" />
              </g>
            );
          })}

          {/* Active Fleet Markers (Moving Vehicles) */}
          {deliveries
            .filter(d => d.status === 'In Transit' || d.status === 'Out for Delivery' || d.status === 'Driver Assigned')
            .map((del) => {
              const isSelected = selectedDelivery && selectedDelivery.id === del.id;
              const coords = del.coordinates || { x: 50, y: 50 };

              return (
                <g
                  key={`truck-${del.id}`}
                  style={{ cursor: 'pointer', transition: 'transform 1s cubic-bezier(0.25, 0.8, 0.25, 1)' }}
                  onClick={() => onSelectDelivery(del)}
                >
                  {/* Glowing aura */}
                  <circle
                    cx={coords.x}
                    cy={coords.y}
                    r={isSelected ? '4' : '2.5'}
                    fill={isSelected ? 'var(--primary-glow)' : 'rgba(99, 102, 241, 0.1)'}
                  />
                  {/* Vehicle dot */}
                  <circle
                    cx={coords.x}
                    cy={coords.y}
                    r={isSelected ? '1.8' : '1.2'}
                    fill={del.status === 'Out for Delivery' ? 'var(--secondary)' : 'var(--primary)'}
                    stroke="white"
                    strokeWidth="0.3"
                  />
                  {/* Tag label */}
                  {isSelected && (
                    <g transform={`translate(${coords.x + 3}, ${coords.y - 3})`}>
                      <rect x="0" y="0" width="16" height="6" rx="1" fill="#0f172a" stroke="rgba(255,255,255,0.2)" strokeWidth="0.3" />
                      <text x="8" y="4" fill="white" fontSize="2.2" textAnchor="middle" fontWeight="bold">
                        {del.id}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}
        </svg>

        {/* Legend */}
        <div style={{
          position: 'absolute',
          bottom: '12px',
          left: '12px',
          background: 'rgba(15, 23, 42, 0.8)',
          border: '1px solid var(--border-color)',
          borderRadius: '4px',
          padding: '0.4rem 0.6rem',
          display: 'flex',
          gap: '1rem',
          fontSize: '0.65rem',
          color: 'var(--text-muted)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--secondary)' }}></span>
            <span>Depot / Target</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--primary)' }}></span>
            <span>In Transit</span>
          </div>
        </div>
      </div>
    </div>
  );
}
