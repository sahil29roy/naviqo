const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

const app = express();
const PORT = process.env.PORT || 8001;
const JWT_SECRET = process.env.JWT_SECRET || 'naviqo-super-secret-key-12345';

app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

// Pre-seeded users in memory
const users = [];

// Helper to register seed users
const registerSeedUser = (email, password, name, role, details = {}) => {
  const hashedPassword = bcrypt.hashSync(password, 10);
  users.push({
    id: `usr_${Math.random().toString(36).substr(2, 9)}`,
    email,
    password: hashedPassword,
    name,
    role,
    ...details
  });
};

// Seed some starting accounts
registerSeedUser('admin@naviqo.com', 'password123', 'Alex Chen (Admin)', 'admin');
registerSeedUser('driver1@naviqo.com', 'password123', 'Marcus Vance (Driver)', 'driver', {
  driverId: 'DRV-001',
  vehicle: 'Ford Transit EV (Fleet A)',
  status: 'Active'
});
registerSeedUser('driver2@naviqo.com', 'password123', 'Sarah Jenkins (Driver)', 'driver', {
  driverId: 'DRV-002',
  vehicle: 'Rivian EDV 700 (Fleet B)',
  status: 'Active'
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', service: 'Auth Service', timestamp: new Date() });
});

// Register
app.post('/api/auth/register', (req, res) => {
  const { email, password, name, role, ...extra } = req.body;

  if (!email || !password || !name) {
    return res.status(400).json({ error: 'Validation Error', message: 'Email, password, and name are required' });
  }

  if (users.find(u => u.email.toLowerCase() === email.toLowerCase())) {
    return res.status(400).json({ error: 'Conflict Error', message: 'Email is already registered' });
  }

  const userRole = role || 'driver';
  const hashedPassword = bcrypt.hashSync(password, 10);
  const newUser = {
    id: `usr_${Math.random().toString(36).substr(2, 9)}`,
    email: email.toLowerCase(),
    password: hashedPassword,
    name,
    role: userRole,
    ...extra
  };

  users.push(newUser);

  // Generate Token
  const token = jwt.sign(
    { id: newUser.id, email: newUser.email, role: newUser.role },
    JWT_SECRET,
    { expiresIn: '24h' }
  );

  const { password: _, ...userWithoutPassword } = newUser;
  res.status(201).json({
    message: 'User registered successfully',
    token,
    user: userWithoutPassword
  });
});

// Login
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Validation Error', message: 'Email and password are required' });
  }

  const user = users.find(u => u.email.toLowerCase() === email.toLowerCase());
  if (!user) {
    return res.status(401).json({ error: 'Authentication Error', message: 'Invalid credentials' });
  }

  const isPasswordValid = bcrypt.compareSync(password, user.password);
  if (!isPasswordValid) {
    return res.status(401).json({ error: 'Authentication Error', message: 'Invalid credentials' });
  }

  // Generate Token
  const token = jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    JWT_SECRET,
    { expiresIn: '24h' }
  );

  const { password: _, ...userWithoutPassword } = user;
  res.json({
    message: 'Login successful',
    token,
    user: userWithoutPassword
  });
});

// Profile / Validate Token
app.get('/api/auth/profile', (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized', message: 'No token provided' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = users.find(u => u.id === decoded.id);
    if (!user) {
      return res.status(404).json({ error: 'Not Found', message: 'User not found' });
    }

    const { password: _, ...userWithoutPassword } = user;
    res.json({ user: userWithoutPassword });
  } catch (error) {
    res.status(401).json({ error: 'Unauthorized', message: 'Invalid or expired token' });
  }
});

// Get Drivers list (utility for Delivery Service/Client)
app.get('/api/auth/drivers', (req, res) => {
  const driversList = users
    .filter(u => u.role === 'driver')
    .map(({ password, ...rest }) => rest);
  res.json(driversList);
});

app.listen(PORT, () => {
  console.log(`🔑 Auth Service running on port ${PORT}`);
});
