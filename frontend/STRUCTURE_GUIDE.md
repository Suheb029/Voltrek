# Frontend Structure Guide

## 📁 New Organized Structure

```
frontend/src/
│
├── 📄 App.jsx                    # Main app component
├── 📄 main.jsx                   # React entry point
├── 📄 index.css                  # Global styles
├── 📄 leafletIconsFix.js         # Leaflet icons fix
│
├── 📂 pages/                     # FULL PAGES
│   │
│   ├── 🔐 auth/                  # Authentication Pages
│   │   ├── Login.jsx            # Login page
│   │   ├── Register.jsx         # Registration page
│   │   ├── ForgotPassword.jsx   # Forgot password
│   │   └── ResetPassword.jsx    # Reset password
│   │
│   ├── ⚡ stations/              # Station Pages
│   │   ├── FindStations.jsx     # Search & filter stations
│   │   ├── StationDetails.jsx   # Detailed station view
│   │   └── MapPage.jsx          # Map view of stations
│   │
│   ├── 🗺️ route/                 # Route Planning
│   │   └── PlanRoute.jsx        # Route planning with charging stops
│   │
│   ├── 👤 user/                  # User Pages
│   │   ├── Profile.jsx          # User profile
│   │   └── ProfileTest.jsx      # Profile testing
│   │
│   └── 🧪 testing/               # Testing Pages
│       └── TestStandards.jsx    # Standards testing
│
├── 📂 components/                # REUSABLE COMPONENTS
│   │
│   ├── ⚡ station/               # Station Components
│   │   ├── StationFilter.jsx           # Filter stations
│   │   ├── StationFilterPanel.jsx      # Filter panel
│   │   ├── StationDetailsModal.jsx     # Details modal
│   │   └── StationGrowthStats.jsx      # Growth statistics
│   │
│   ├── 🏪 amenities/             # Amenities Components
│   │   ├── AmenitiesDisplay.jsx        # Display nearby amenities
│   │   └── VehicleCompatibility.jsx    # Vehicle compatibility check
│   │
│   ├── 📊 status/                # Status Display Components
│   │   ├── RealTimeStatusDisplay.jsx   # Real-time status
│   │   ├── OCPPStatusDisplay.jsx       # OCPP protocol status
│   │   └── IECStandardsDisplay.jsx     # IEC standards info
│   │
│   ├── 🗺️ map/                   # Map Components
│   │   ├── MapView.jsx                 # Main map view
│   │   └── MapHero.jsx                 # Map hero section
│   │
│   └── 🔧 common/                # Common Components
│       ├── Navbar.jsx                  # Navigation bar
│       ├── StatsCard.jsx               # Statistics card
│       ├── APITester.jsx               # API testing tool
│       └── SimpleStandardsTest.jsx     # Standards test
│
├── 📂 services/                  # BUSINESS LOGIC & APIs
│   │
│   ├── 🌐 api/                   # API Services
│   │   ├── authService.js              # Authentication API
│   │   ├── apiService.js               # Generic API calls
│   │   ├── openChargeMap.js            # Open Charge Map API
│   │   └── evDataService.js            # EV data API
│   │
│   ├── ⚙️ features/              # Feature Services
│   │   ├── amenitiesService.js         # Amenities logic
│   │   ├── realAmenitiesService.js     # Real amenities data
│   │   ├── routePlanningService.js     # Route planning logic
│   │   ├── navigationService.js        # Navigation logic
│   │   ├── ocppService.js              # OCPP service
│   │   └── realTimeStatusService.js    # Real-time status
│   │
│   ├── 📊 data/                  # Data Services
│   │   ├── chargingStandards.js        # Charging standards data
│   │   └── amenities.js                # Amenities types
│   │
│   └── 🔧 utils/                 # Utility Services
│       ├── loggerService.js            # Logging utility
│       └── apiVerification.js          # API verification
│
├── 📂 config/                    # CONFIGURATION
│   └── theme.js                        # MUI theme configuration
│
└── 📂 assets/                    # STATIC FILES
    └── logo192.png                     # Images & assets
```

---

## 🎯 Folder Purpose

### 📂 pages/
**Full page components** - Har folder ek specific feature ke liye
- `auth/` - Login, Register, Password reset
- `stations/` - Station search, details, map
- `route/` - Route planning
- `user/` - User profile
- `testing/` - Testing pages

### 📂 components/
**Reusable components** - Chhote components jo multiple jagah use hote hain
- `station/` - Station related UI components
- `amenities/` - Amenities display components
- `status/` - Status display components
- `map/` - Map related components
- `common/` - Common UI components (Navbar, Cards, etc.)

### 📂 services/
**Business logic & API calls** - Backend se baat karne ke liye
- `api/` - Direct API calls (fetch, axios)
- `features/` - Feature-specific logic
- `data/` - Static data & constants
- `utils/` - Helper functions

### 📂 config/
**Configuration files** - App settings
- `theme.js` - Material-UI theme

---

## 🔍 How to Find Files

### Want to edit Login page?
```
pages/auth/Login.jsx
```

### Want to edit Station Filter?
```
components/station/StationFilter.jsx
```

### Want to edit API calls?
```
services/api/openChargeMap.js
```

### Want to edit Route Planning logic?
```
services/features/routePlanningService.js
```

---

## 📝 Import Examples

### Old Way (Before):
```javascript
import Login from './pages/Login';
import Navbar from './shared/Navbar';
import { planRoute } from './services/routePlanningService';
```

### New Way (After):
```javascript
import Login from './pages/auth/Login';
import Navbar from './components/common/Navbar';
import { planRoute } from './services/features/routePlanningService';
```

---

## ✅ Benefits

1. **Easy to Find** - Har file ka clear location
2. **Better Organization** - Related files ek saath
3. **Scalable** - Naye features add karna easy
4. **Clean** - No confusion about file purpose
5. **Professional** - Industry standard structure

---

## 🎨 CSS Strategy

**All CSS is now inline using Material-UI's `sx` prop**

### Example:
```javascript
<Box sx={{ 
  padding: 2, 
  backgroundColor: '#f5f5f5',
  borderRadius: 2 
}}>
  Content here
</Box>
```

**No separate CSS files needed!**

---

## 🚀 Quick Reference

| Need | Location |
|------|----------|
| Login page | `pages/auth/Login.jsx` |
| Station search | `pages/stations/FindStations.jsx` |
| Map view | `pages/stations/MapPage.jsx` |
| Route planning | `pages/route/PlanRoute.jsx` |
| User profile | `pages/user/Profile.jsx` |
| Navbar | `components/common/Navbar.jsx` |
| Station filter | `components/station/StationFilter.jsx` |
| API calls | `services/api/` |
| Business logic | `services/features/` |
| Theme config | `config/theme.js` |

---

**Last Updated:** March 2026  
**Status:** ✅ Restructured & Organized
