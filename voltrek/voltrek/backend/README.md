# Voltrek Backend API

Backend API server for the Voltrek EV Charging Station application.

## Features

- **User Authentication** - JWT-based authentication with bcrypt password hashing
- **Station Management** - CRUD operations for charging stations
- **Location Services** - Find nearby stations using geographic calculations
- **Connector Tracking** - Individual connector status and types
- **Full-text Search** - Search stations by name, location, etc.
- **MySQL Database** - Robust data persistence with connection pooling

## Quick Start

### Prerequisites
- Node.js 16+
- MySQL 8.0+

### Installation

1. **Install dependencies:**
```bash
npm install
```

2. **Configure environment:**
```bash
# Edit .env with your database credentials
```

3. **Setup database:**
```bash
# Login to MySQL and create database
mysql -u root -p
CREATE DATABASE voltrek_db;
```

4. **Start server:**
```bash
# Development mode
npm run dev

# Production mode
npm start
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/profile` - Get user profile (protected)
- `PUT /api/auth/profile` - Update user profile (protected)

### Stations
- `GET /api/stations/nearby?latitude=X&longitude=Y&radius=Z` - Get nearby stations
- `GET /api/stations/:id` - Get station by ID
- `GET /api/stations/search/:term` - Search stations
- `PATCH /api/stations/:id/status` - Update station status
- `POST /api/stations` - Create/update station

### Health Check
- `GET /api/health` - Server and database status

## Database Schema

The application automatically creates these tables:

1. **users** - User accounts and profiles
2. **stations** - Charging station information  
3. **connectors** - Individual charging connectors per station

## Environment Variables

```env
# Database
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=voltrek_db
DB_PORT=3306

# Authentication
JWT_SECRET=your-secret-key

# Server
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:3000
```

## Project Structure

```
backend/
├── config/
│   └── database.js          # Database connection and utilities
├── models/
│   ├── User.js             # User model and database operations
│   ├── Station.js          # Station model and database operations
│   └── Connector.js        # Connector model and database operations
├── routes/
│   ├── auth.js             # Authentication routes
│   └── stations.js         # Station management routes
├── scripts/
│   └── createDatabase.sql  # Database setup script
├── server.js               # Main application entry point
├── package.json
└── README.md
```