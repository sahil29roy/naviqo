import React, { useState, useEffect } from 'react';

const SERVICES = [
  { id: 'gateway', name: 'API Gateway', url: 'http://localhost:8000/health' },
  { id: 'auth', name: 'Auth Service', url: 'http://localhost:8001/health' },
  { id: 'delivery', name: 'Delivery Service', url: 'http://localhost:8002/health' }
];

export default function ServiceStatus() {
  const [statuses, setStatuses] = useState({
    gateway: { online: false, ping: null },
    auth: { online: false, ping: null },
    delivery: { online: false, ping: null }
  });

  const checkHealth = async () => {
    const nextStatuses = { ...statuses };
    
    await Promise.all(
      SERVICES.map(async (service) => {
        const startTime = Date.now();
        try {
          const res = await fetch(service.url);
          if (res.ok) {
            nextStatuses[service.id] = {
              online: true,
              ping: Date.now() - startTime
            };
          } else {
            nextStatuses[service.id] = { online: false, ping: null };
          }
        } catch (e) {
          nextStatuses[service.id] = { online: false, ping: null };
        }
      })
    );

    setStatuses(nextStatuses);
  };

  useEffect(() => {
    checkHealth();
    const interval = setInterval(checkHealth, 5000); // Check every 5s
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="health-checker-bar">
      <span className="health-label">System Telemetry:</span>
      {SERVICES.map((service) => {
        const info = statuses[service.id];
        return (
          <div key={service.id} className="health-pill" title={info.online ? `Ping: ${info.ping}ms` : 'Service Offline'}>
            <span className={`status-dot ${info.online ? 'online' : 'offline'}`}></span>
            <span style={{ fontWeight: 500 }}>{service.name}</span>
            {info.online && <span style={{ color: 'var(--text-dim)', fontSize: '0.65rem' }}>({info.ping}ms)</span>}
          </div>
        );
      })}
    </div>
  );
}
