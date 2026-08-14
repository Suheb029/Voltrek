# Import Path Updates Needed

## Files moved to new locations need updated imports:

### Pages (auth folder):
- Login.jsx
- Register.jsx  
- ForgotPassword.jsx
- ResetPassword.jsx

**Update these imports:**
```javascript
// OLD
import '../styles/Login.css'
import Navbar from '../shared/Navbar'
import logo from '../assets/logo192.png'
import { login } from '../services/authService'

// NEW
import Navbar from '../../components/common/Navbar'
import logo from '../../assets/logo192.png'
import { login } from '../../services/api/authService'
```

### Pages (stations folder):
- FindStations.jsx
- StationDetails.jsx
- MapPage.jsx

**Update these imports:**
```javascript
// OLD
import Navbar from '../shared/Navbar'
import MapView from '../shared/MapView'
import { fetchStations } from '../services/openChargeMap'

// NEW  
import Navbar from '../../components/common/Navbar'
import MapView from '../../components/map/MapView'
import { fetchStations } from '../../services/api/openChargeMap'
```

### Pages (route folder):
- PlanRoute.jsx

**Update these imports:**
```javascript
// OLD
import Navbar from '../shared/Navbar'
import { planRoute } from '../services/routePlanningService'

// NEW
import Navbar from '../../components/common/Navbar'
import { planRoute } from '../../services/features/routePlanningService'
```

### Pages (user folder):
- Profile.jsx
- ProfileTest.jsx

**Update these imports:**
```javascript
// OLD
import Navbar from '../shared/Navbar'
import { getProfile } from '../services/authService'

// NEW
import Navbar from '../../components/common/Navbar'
import { getProfile } from '../../services/api/authService'
```

---

## Component Import Updates:

### Components (station folder):
```javascript
// Services imports
'../services/openChargeMap' → '../../services/api/openChargeMap'
'../services/evDataService' → '../../services/api/evDataService'
```

### Components (map folder):
```javascript
// Services imports  
'../services/openChargeMap' → '../../services/api/openChargeMap'
```

### Components (common folder):
```javascript
// Services imports
'../services/authService' → '../../services/api/authService'
```

---

## Service Import Updates:

### services/api/ folder:
```javascript
// No changes needed - same level
'./apiService' → './apiService'
```

### services/features/ folder:
```javascript
// API imports
'../openChargeMap' → '../api/openChargeMap'
'../evDataService' → '../api/evDataService'
'../authService' → '../api/authService'

// Data imports
'../chargingStandards' → '../data/chargingStandards'

// Utils imports
'../loggerService' → '../utils/loggerService'
```

---

**Main changes:**
1. `../shared/` → `../../components/common/` or `../../components/map/`
2. `../services/XYZ` → `../../services/api/XYZ` or `../../services/features/XYZ`
3. `../styles/` → Remove (CSS inline now)
4. `../assets/` → `../../assets/`
