const express = require('express');
const cors = require('cors');
const morgan = require('morgan');

const app = express();
const PORT = process.env.PORT || 8002;

app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

// Pre-seeded deliveries in memory
let deliveries = [
  {
    id: 'DEL-8092',
    recipientName: 'Sarah Connor',
    destination: '425 Pine Street, Cyberdyne Sector',
    status: 'In Transit',
    items: 'GPU clusters & Cooling Fans',
    assignedDriverId: 'DRV-001',
    assignedDriverName: 'Marcus Vance (Driver)',
    coordinates: { x: 35, y: 48 }, // Percentage coordinates for easy SVG plotting
    route: [
      { name: 'Depot Alpha', x: 10, y: 15 },
      { name: 'Highway Intersection 4', x: 25, y: 30 },
      { name: 'Pine Street Stop 1', x: 35, y: 48 },
      { name: 'Sarah Connor Residence', x: 50, y: 65 }
    ],
    routeIndex: 2,
    createdAt: new Date(Date.now() - 3600000).toISOString(),
    logs: [
      { timestamp: new Date(Date.now() - 3600000).toISOString(), status: 'Order Created', message: 'Order generated in system.' },
      { timestamp: new Date(Date.now() - 3000000).toISOString(), status: 'Driver Assigned', message: 'Assigned to driver Marcus Vance.' },
      { timestamp: new Date(Date.now() - 2000000).toISOString(), status: 'In Transit', message: 'Driver departed from Depot Alpha.' }
    ]
  },
  {
    id: 'DEL-4011',
    recipientName: 'Bruce Wayne',
    destination: 'Wayne Manor, Crestview Ridge',
    status: 'Order Created',
    items: 'High-tensile Carbon Fiber (Shielding)',
    assignedDriverId: 'DRV-002',
    assignedDriverName: 'Sarah Jenkins (Driver)',
    coordinates: { x: 15, y: 80 },
    route: [
      { name: 'Depot Beta', x: 15, y: 80 },
      { name: 'Crestview Tollway', x: 45, y: 70 },
      { name: 'Wayne Manor Gates', x: 80, y: 85 }
    ],
    routeIndex: 0,
    createdAt: new Date().toISOString(),
    logs: [
      { timestamp: new Date().toISOString(), status: 'Order Created', message: 'Order generated in system.' },
      { timestamp: new Date(Date.now() - 50000).toISOString(), status: 'Driver Assigned', message: 'Assigned to driver Sarah Jenkins.' }
    ]
  },
  {
    id: 'DEL-1029',
    recipientName: 'Peter Parker',
    destination: '20 Ingram Street, Queens Heights',
    status: 'Delivered',
    items: 'Organic Webbing Compounds & camera lenses',
    assignedDriverId: 'DRV-001',
    assignedDriverName: 'Marcus Vance (Driver)',
    coordinates: { x: 90, y: 90 },
    route: [
      { name: 'Depot Alpha', x: 10, y: 15 },
      { name: 'Queens Midtown Tunnel', x: 60, y: 55 },
      { name: '20 Ingram Street', x: 90, y: 90 }
    ],
    routeIndex: 2,
    createdAt: new Date(Date.now() - 7200000).toISOString(),
    logs: [
      { timestamp: new Date(Date.now() - 7200000).toISOString(), status: 'Order Created', message: 'Order generated in system.' },
      { timestamp: new Date(Date.now() - 6500000).toISOString(), status: 'Driver Assigned', message: 'Assigned to driver Marcus Vance.' },
      { timestamp: new Date(Date.now() - 5500000).toISOString(), status: 'In Transit', message: 'Driver departed from Depot Alpha.' },
      { timestamp: new Date(Date.now() - 4000000).toISOString(), status: 'Out for Delivery', message: 'Driver arrived in Queens Heights area.' },
      { timestamp: new Date(Date.now() - 3500000).toISOString(), status: 'Delivered', message: 'Package handed directly to resident.' }
    ]
  }
];

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', service: 'Delivery Service', timestamp: new Date() });
});

// GET all deliveries (supports filtering by driverId or status)
app.get('/api/deliveries', (req, res) => {
  const { driverId, status } = req.query;
  let filtered = [...deliveries];

  if (driverId) {
    filtered = filtered.filter(d => d.assignedDriverId === driverId);
  }
  if (status) {
    filtered = filtered.filter(d => d.status.toLowerCase() === status.toLowerCase());
  }

  res.json(filtered);
});

// GET single delivery
app.get('/api/deliveries/:id', (req, res) => {
  const delivery = deliveries.find(d => d.id === req.params.id);
  if (!delivery) {
    return res.status(404).json({ error: 'Not Found', message: 'Delivery package not found' });
  }
  res.json(delivery);
});

// POST create delivery
app.post('/api/deliveries', (req, res) => {
  const { recipientName, destination, items, assignedDriverId, assignedDriverName } = req.body;

  if (!recipientName || !destination || !items) {
    return res.status(400).json({ error: 'Validation Error', message: 'Recipient name, destination, and items are required' });
  }

  // Generate coordinates randomly or based on dummy locations
  const startX = Math.floor(Math.random() * 30) + 10;
  const startY = Math.floor(Math.random() * 30) + 10;
  const endX = Math.floor(Math.random() * 60) + 30;
  const endY = Math.floor(Math.random() * 60) + 30;

  const newDelivery = {
    id: `DEL-${Math.floor(1000 + Math.random() * 9000)}`,
    recipientName,
    destination,
    status: assignedDriverId ? 'Driver Assigned' : 'Order Created',
    items,
    assignedDriverId: assignedDriverId || null,
    assignedDriverName: assignedDriverName || null,
    coordinates: { x: startX, y: startY },
    route: [
      { name: 'Depot Hub', x: startX, y: startY },
      { name: 'Transit Center', x: Math.floor((startX + endX) / 2), y: Math.floor((startY + endY) / 2) },
      { name: destination, x: endX, y: endY }
    ],
    routeIndex: 0,
    createdAt: new Date().toISOString(),
    logs: [
      { timestamp: new Date().toISOString(), status: 'Order Created', message: 'Order generated in system.' }
    ]
  };

  if (assignedDriverId) {
    newDelivery.logs.push({
      timestamp: new Date().toISOString(),
      status: 'Driver Assigned',
      message: `Assigned to driver ${assignedDriverName || assignedDriverId}.`
    });
  }

  deliveries.unshift(newDelivery); // Add to beginning of array
  res.status(201).json(newDelivery);
});

// PUT update delivery (status, coordinates, assignment, routing index)
app.put('/api/deliveries/:id', (req, res) => {
  const deliveryIndex = deliveries.findIndex(d => d.id === req.params.id);
  if (deliveryIndex === -1) {
    return res.status(404).json({ error: 'Not Found', message: 'Delivery package not found' });
  }

  const current = deliveries[deliveryIndex];
  const { status, coordinates, assignedDriverId, assignedDriverName, routeIndex } = req.body;

  const updated = { ...current };

  if (status && status !== current.status) {
    updated.status = status;
    updated.logs.push({
      timestamp: new Date().toISOString(),
      status,
      message: `Shipment status updated to: ${status}`
    });
  }

  if (coordinates) {
    updated.coordinates = coordinates;
  }

  if (routeIndex !== undefined) {
    updated.routeIndex = routeIndex;
    // Auto-update coordinates to match path step if coordinates weren't passed
    if (!coordinates && updated.route && updated.route[routeIndex]) {
      updated.coordinates = {
        x: updated.route[routeIndex].x,
        y: updated.route[routeIndex].y
      };
    }
  }

  if (assignedDriverId !== undefined) {
    updated.assignedDriverId = assignedDriverId;
    updated.assignedDriverName = assignedDriverName || null;
    updated.status = assignedDriverId ? 'Driver Assigned' : 'Order Created';
    updated.logs.push({
      timestamp: new Date().toISOString(),
      status: updated.status,
      message: assignedDriverId 
        ? `Reassigned to driver ${assignedDriverName || assignedDriverId}.`
        : `Removed driver assignment.`
    });
  }

  deliveries[deliveryIndex] = updated;
  res.json(updated);
});

// DELETE delete/cancel delivery
app.delete('/api/deliveries/:id', (req, res) => {
  const deliveryIndex = deliveries.findIndex(d => d.id === req.params.id);
  if (deliveryIndex === -1) {
    return res.status(404).json({ error: 'Not Found', message: 'Delivery package not found' });
  }

  deliveries.splice(deliveryIndex, 1);
  res.json({ message: `Delivery package ${req.params.id} successfully cancelled and removed` });
});

app.listen(PORT, () => {
  console.log(`📦 Delivery Service running on port ${PORT}`);
});
