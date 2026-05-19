# Naviqo 🚚

Naviqo is a modern, microservice-based delivery and logistics tracking platform designed for dispatcher telemetry and real-time shipment monitoring.

## 🏗️ Architecture Overview

Naviqo comprises four primary components:

1. **React Client (`client/`)** (Port `5173`)
   - Telemetry dashboard showcasing live delivery metrics, tracking records, and control panels.
   - Vector-animated map simulation indicating driver transit routes.
   - Service health checker.

2. **API Gateway (`gateway/`)** (Port `8000`)
   - Express-based API Gateway.
   - Dynamically proxies `/api/auth` requests to the **Auth Service** and `/api/deliveries` requests to the **Delivery Service**.

3. **Auth Service (`services/auth-service/`)** (Port `8001`)
   - Microservice managing users, logins, registrations, and token issue/validation using JWT.

4. **Delivery Service (`services/delivery-service/`)** (Port `8002`)
   - Microservice managing the state of delivery orders, statuses, logs, routes, and coordinates.

---

## ⚡ Quick Start

### 1. Install Dependencies
You can install dependencies for the root and all sub-services concurrently:
```bash
npm run install:all
```

### 2. Start the Application
To launch the client, gateway, and backend microservices together, run:
```bash
npm start
```

### 3. Test Credentials
- **Dispatcher/Admin Profile**: `admin@naviqo.com` / `password123`
- **Driver Profile**: `driver1@naviqo.com` / `password123`
