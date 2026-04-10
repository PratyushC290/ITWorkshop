# Zomato Clone — MERN Stack Food Delivery Platform

A production-ready food delivery application built with the MERN stack (MongoDB, Express, React, Node.js) using a monolithic architecture with modular domain-driven design.

## Features

- **4 User Roles**: Customer, Restaurant Owner, Delivery Rider, Admin
- **Real-time Updates**: Live order status tracking via Socket.IO
- **Live Rider Tracking**: GPS-powered live map with Leaflet + OpenStreetMap
- **Payment Integration**: Razorpay checkout with server-side signature verification
- **Background Processing**: RabbitMQ for order notifications and rider assignment
- **Sound Notifications**: Audio alerts for "order received" and "delivery accepted"
- **Admin Dashboard**: Restaurant/rider verification, analytics, user management
- **Docker Ready**: Full Docker Compose setup with MongoDB, RabbitMQ, backend, frontend

## Quick Start

### Prerequisites

- Node.js 22+
- MongoDB (local or Atlas)
- RabbitMQ (local or CloudAMQP)

### 1. Clone & Configure

```bash
# Copy and edit environment files
# Backend: server/.env (see template)
# Frontend: client/.env (see template)
```

### 2. Install Dependencies

```bash
cd server && npm install
cd ../client && npm install
```

### 3. Seed Admin User

```bash
cd server && npm run seed
# Admin: admin@zomato-clone.com / admin123
```

### 4. Start Development

```bash
# Terminal 1 — Backend
cd server && npm run dev

# Terminal 2 — Frontend
cd client && npm run dev
```

### 5. Docker (Alternative)

```bash
docker-compose up --build
```

Then open:

- Frontend: `http://localhost:5173`
- Backend health: `http://localhost:5001/api/health`
- RabbitMQ dashboard: `http://localhost:15672`

The backend container automatically seeds the admin user on startup if it does not already exist:

- Admin email: `admin@zomato-clone.com`
- Admin password: `admin123`

## Project Structure

```
cs2204/
├── client/          # React + Vite Frontend
├── server/          # Express Monolithic Backend
│   ├── src/
│   │   ├── modules/     # Domain modules (auth, restaurant, order, rider, admin, payment)
│   │   ├── realtime/    # Socket.IO handlers
│   │   ├── queue/       # RabbitMQ workers
│   │   └── shared/      # Config, middleware, utilities
├── docker-compose.yml
└── README.md
```

## API Endpoints

| Module     | Method | Endpoint                           | Auth     |
|------------|--------|------------------------------------|----------|
| Auth       | POST   | `/api/auth/register`               | Public   |
| Auth       | POST   | `/api/auth/login`                  | Public   |
| Auth       | GET    | `/api/auth/me`                     | Bearer   |
| Restaurant | GET    | `/api/restaurants`                 | Public   |
| Restaurant | POST   | `/api/restaurants`                 | Owner    |
| Restaurant | GET    | `/api/restaurants/:id/menu`        | Public   |
| Order      | POST   | `/api/orders`                      | Customer |
| Order      | PATCH  | `/api/orders/:id/status`           | Multi    |
| Payment    | POST   | `/api/payments/create-order`       | Customer |
| Payment    | POST   | `/api/payments/verify`             | Customer |
| Rider      | PATCH  | `/api/riders/location`             | Rider    |
| Admin      | GET    | `/api/admin/dashboard`             | Admin    |
| Admin      | PATCH  | `/api/admin/verify/restaurant/:id` | Admin    |

## Tech Stack

**Backend**: Express, Mongoose, Socket.IO, amqplib, Razorpay, JWT, Joi, Cloudinary  
**Frontend**: React 19, Vite, React Router, Axios, Socket.IO Client, React Leaflet, Zustand  
**Infrastructure**: MongoDB, RabbitMQ, Docker, Nginx
