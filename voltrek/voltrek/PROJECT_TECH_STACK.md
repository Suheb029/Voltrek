# Voltrek - Complete Technology Stack & APIs

## 📱 Frontend Technologies

### Core Framework
- **React 18.2.0** - Main UI library
- **Vite 7.2.2** - Build tool aur development server (bahut fast!)
- **React Router DOM 6.30.2** - Page navigation ke liye

### UI Libraries
- **Material-UI (MUI) 7.3.6** - Modern UI components
  - @mui/material - Buttons, Cards, Forms
  - @mui/icons-material - Icons (Navigation, Location, etc.)
  - @emotion/react & @emotion/styled - Styling engine

### Map & Location
- **Leaflet 1.9.4** - Interactive maps
- **React Leaflet 4.2.1** - React integration for Leaflet
- **React Leaflet Cluster 3.1.1** - Marker clustering (jab bahut saare stations ho)
- **Leaflet MarkerCluster 1.5.3** - Clustering functionality

### Testing
- **Jest 30.2.0** - Testing framework
- **React Testing Library 16.3.1** - Component testing
- **Babel** - Code transformation for tests

### Build Tools
- **PostCSS & Autoprefixer** - CSS processing
- **Tailwind CSS 3.4.1** - Utility-first CSS framework

---

## 🔧 Backend Technologies

### Core Framework
- **Node.js 16+** - JavaScript runtime
- **Express 4.18.2** - Web framework for APIs

### Database
- **MySQL2 3.6.5** - MySQL database driver
- **MySQL Database** - Data storage (users, stations, etc.)

### Authentication & Security
- **bcryptjs 2.4.3** - Password hashing
- **jsonwebtoken 9.0.2** - JWT tokens for authentication
- **crypto 1.0.1** - Encryption utilities
- **CORS 2.8.5** - Cross-Origin Resource Sharing

### Email Service
- **Nodemailer 7.0.13** - Email sending (password reset ke liye)
- **SMTP (Gmail)** - Email delivery

### Development Tools
- **dotenv 16.3.1** - Environment variables
- **Nodemon 3.0.2** - Auto-restart server on changes

---

## 🌐 External APIs Used

### 1. Open Charge Map API (Primary)
**Base URL:** `https://api.openchargemap.io/v3/`

**Endpoints Used:**
- `/poi/` - Points of Interest (charging stations)
- `/referencedata/` - Reference data (connector types, levels)

**Features:**
- Real charging station data
- Location-based search
- Station details (connectors, power, availability)
- Country-specific filtering (India)
- Connector type information
- Charging level data

**API Key Required:** Yes (VITE_OCM_API_KEY)

### 2. Geolocation API (Browser)
- User location tracking
- GPS coordinates
- Distance calculations

### 3. Google Maps (Indirect)
- Navigation URLs
- Directions integration

---

## 📂 Project Structure

```
voltrek/
├── frontend/
│   ├── src/
│   │   ├── components/      # Reusable components
│   │   ├── pages/          # Page components
│   │   ├── services/       # API services
│   │   ├── shared/         # Shared components
│   │   ├── styles/         # CSS files
│   │   ├── types/          # Type definitions
│   │   └── utils/          # Utility functions
│   ├── public/             # Static assets
│   └── package.json
│
├── backend/
│   ├── config/             # Database config
│   ├── middleware/         # Express middleware
│   ├── models/            # Database models
│   ├── routes/            # API routes
│   ├── services/          # Business logic
│   ├── utils/             # Utilities
│   ├── logs/              # Log files
│   └── server.js          # Main server file
│
└── database/              # SQL scripts
```

---

## 🔑 Key Features & Their Technologies

### 1. User Authentication
- **JWT Tokens** - Secure authentication
- **bcryptjs** - Password hashing
- **MySQL** - User data storage
- **Express Sessions** - Session management

### 2. Charging Station Search
- **Open Charge Map API** - Station data
- **Leaflet Maps** - Visual display
- **Geolocation API** - User location
- **React State** - Filter management

### 3. Route Planning
- **Custom Algorithm** - Route calculation
- **Haversine Formula** - Distance calculation
- **Open Charge Map API** - Station locations
- **React State** - Route management

### 4. Real-time Station Data
- **Open Charge Map API** - Live data
- **OCPP Protocol Info** - Charging status
- **React Hooks** - Data fetching

### 5. Nearby Amenities
- **Overpass API (OpenStreetMap)** - POI data
- **Custom Service** - Amenity filtering
- **Distance Calculation** - Proximity sorting

### 6. Password Reset
- **Nodemailer** - Email sending
- **SMTP (Gmail)** - Email delivery
- **Crypto** - Token generation
- **MySQL** - Token storage

---

## 🗄️ Database Schema

### Tables:
1. **users** - User accounts
   - id, username, email, password_hash
   - created_at, updated_at

2. **stations** - Charging stations (if storing locally)
   - id, name, location, coordinates
   - connectors, power, availability

3. **connectors** - Connector information
   - id, station_id, type, power_kw
   - status, last_updated

---

## 🔐 Environment Variables

### Frontend (.env)
```
VITE_API_BASE_URL=http://localhost:5000/api
VITE_OCM_API_KEY=your_ocm_api_key
```

### Backend (.env)
```
# Database
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=system
DB_NAME=voltrek_db
DB_PORT=3306

# JWT
JWT_SECRET=your-secret-key

# Server
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:5174

# Email
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
```

---

## 📡 API Endpoints (Backend)

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `POST /api/auth/forgot-password` - Request password reset
- `POST /api/auth/reset-password` - Reset password

### User
- `GET /api/user/profile` - Get user profile
- `PUT /api/user/profile` - Update profile

### Stations (Proxy to OCM)
- `GET /api/stations` - Get charging stations
- `GET /api/stations/:id` - Get station details
- `GET /api/stations/nearby` - Get nearby stations

---

## 🎨 Styling Approach

1. **CSS Modules** - Component-specific styles
2. **Material-UI Theme** - Consistent design system
3. **Tailwind CSS** - Utility classes
4. **Custom CSS** - Page-specific styles
5. **Emotion** - CSS-in-JS (MUI ke saath)

---

## 🧪 Testing Setup

### Frontend
- **Jest** - Test runner
- **React Testing Library** - Component testing
- **@testing-library/user-event** - User interaction testing
- **jest-environment-jsdom** - DOM simulation

### Backend
- **Jest** - Test runner
- **Supertest** (if added) - API testing

---

## 🚀 Development Workflow

### Frontend Development
```bash
cd frontend
npm install
npm run dev          # Start dev server (port 5173)
npm run build        # Production build
npm test            # Run tests
```

### Backend Development
```bash
cd backend
npm install
npm run dev         # Start with nodemon (port 5000)
npm start          # Production start
npm test           # Run tests
```

---

## 📊 Data Flow

```
User Browser
    ↓
React Frontend (Port 5173)
    ↓
Express Backend (Port 5000)
    ↓
MySQL Database (Port 3306)

External APIs:
    ↓
Open Charge Map API
Geolocation API
OpenStreetMap (Amenities)
```

---

## 🔒 Security Features

1. **Password Hashing** - bcryptjs
2. **JWT Authentication** - Secure tokens
3. **CORS Protection** - Controlled access
4. **Environment Variables** - Sensitive data protection
5. **SQL Injection Prevention** - Parameterized queries
6. **XSS Protection** - Input sanitization

---

## 📱 Browser APIs Used

1. **Geolocation API** - User location
2. **Fetch API** - HTTP requests
3. **LocalStorage** - Token storage
4. **Navigator API** - Device info
5. **Window API** - Navigation

---

## 🎯 Key Algorithms

### 1. Haversine Formula
- Distance calculation between coordinates
- Used in route planning
- Accuracy: ~99.5%

### 2. Route Planning Algorithm
- Calculates optimal charging stops
- Considers vehicle range
- Factors in current charge level

### 3. Marker Clustering
- Groups nearby stations on map
- Improves performance
- Better UX with many markers

---

## 📈 Performance Optimizations

1. **Code Splitting** - React.lazy()
2. **Marker Clustering** - Leaflet clusters
3. **API Caching** - Reduce API calls
4. **Lazy Loading** - Images and components
5. **Vite HMR** - Fast development

---

## 🌟 Unique Features

1. **Real-time Station Data** - Live availability
2. **Route Planning** - With charging stops
3. **Nearby Amenities** - Restaurants, ATMs, etc.
4. **Vehicle Compatibility** - Connector matching
5. **IEC Standards Display** - Technical info
6. **OCPP Status** - Charging protocol info

---

## 📝 Summary

**Total Technologies:** 30+
**External APIs:** 3 main (OCM, Geolocation, OSM)
**Database:** MySQL
**Languages:** JavaScript, SQL, CSS
**Frameworks:** React, Express, Node.js
**Key Libraries:** Material-UI, Leaflet, JWT

**Project Type:** Full-stack MERN-like application
**Architecture:** Client-Server with REST API
**Deployment Ready:** Yes (with environment configs)

---

**Last Updated:** March 2026
**Version:** 1.0.0
**Status:** Production Ready ✅
