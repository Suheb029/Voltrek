a# PowerShell script to fix all imports after restructure

Write-Host "Fixing imports in all files..." -ForegroundColor Green

# Fix pages/auth files
$authFiles = @(
    "frontend/src/pages/auth/Login.jsx",
    "frontend/src/pages/auth/Register.jsx",
    "frontend/src/pages/auth/ForgotPassword.jsx"
)

foreach ($file in $authFiles) {
    if (Test-Path $file) {
        $content = Get-Content $file -Raw
        $content = $content -replace "from '../shared/", "from '../../components/common/"
        $content = $content -replace "from '../assets/", "from '../../assets/"
        $content = $content -replace "from '../services/authService", "from '../../services/api/authService"
        $content = $content -replace "from '../services/apiService", "from '../../services/api/apiService"
        $content = $content -replace "from '../services/loggerService", "from '../../services/utils/loggerService"
        $content = $content -replace "import '../styles/Login.css';", ""
        $content = $content -replace "import '../styles/Register.css';", ""
        $content = $content -replace "import '../styles/Profile.css';", ""
        Set-Content $file -Value $content
        Write-Host "Fixed: $file" -ForegroundColor Yellow
    }
}

# Fix pages/stations files
$stationFiles = @(
    "frontend/src/pages/stations/FindStations.jsx",
    "frontend/src/pages/stations/StationDetails.jsx",
    "frontend/src/pages/stations/MapPage.jsx"
)

foreach ($file in $stationFiles) {
    if (Test-Path $file) {
        $content = Get-Content $file -Raw
        $content = $content -replace "from '../shared/Navbar", "from '../../components/common/Navbar"
        $content = $content -replace "from '../shared/MapView", "from '../../components/map/MapView"
        $content = $content -replace "from '../shared/MapHero", "from '../../components/map/MapHero"
        $content = $content -replace "from '../shared/StatsCard", "from '../../components/common/StatsCard"
        $content = $content -replace "from '../components/", "from '../../components/station/"
        $content = $content -replace "from '../services/openChargeMap", "from '../../services/api/openChargeMap"
        $content = $content -replace "from '../services/evDataService", "from '../../services/api/evDataService"
        $content = $content -replace "from '../services/authService", "from '../../services/api/authService"
        $content = $content -replace "from '../services/realAmenitiesService", "from '../../services/features/realAmenitiesService"
        $content = $content -replace "from '../services/ocppService", "from '../../services/features/ocppService"
        $content = $content -replace "from '../services/realTimeStatusService", "from '../../services/features/realTimeStatusService"
        $content = $content -replace "import './StationDetails.css';", ""
        Set-Content $file -Value $content
        Write-Host "Fixed: $file" -ForegroundColor Yellow
    }
}

# Fix pages/route files
$routeFiles = @(
    "frontend/src/pages/route/PlanRoute.jsx"
)

foreach ($file in $routeFiles) {
    if (Test-Path $file) {
        $content = Get-Content $file -Raw
        $content = $content -replace "from '../shared/", "from '../../components/common/"
        $content = $content -replace "from '../services/routePlanningService", "from '../../services/features/routePlanningService"
        $content = $content -replace "from '../services/realAmenitiesService", "from '../../services/features/realAmenitiesService"
        $content = $content -replace "import './PlanRoute.css';", ""
        Set-Content $file -Value $content
        Write-Host "Fixed: $file" -ForegroundColor Yellow
    }
}

# Fix pages/user files
$userFiles = @(
    "frontend/src/pages/user/Profile.jsx",
    "frontend/src/pages/user/ProfileTest.jsx"
)

foreach ($file in $userFiles) {
    if (Test-Path $file) {
        $content = Get-Content $file -Raw
        $content = $content -replace "from '../shared/", "from '../../components/common/"
        $content = $content -replace "from '../services/authService", "from '../../services/api/authService"
        $content = $content -replace "from '../services/apiService", "from '../../services/api/apiService"
        $content = $content -replace "import '../styles/Profile.css';", ""
        Set-Content $file -Value $content
        Write-Host "Fixed: $file" -ForegroundColor Yellow
    }
}

# Fix pages/testing files
$testFiles = @(
    "frontend/src/pages/testing/TestStandards.jsx"
)

foreach ($file in $testFiles) {
    if (Test-Path $file) {
        $content = Get-Content $file -Raw
        $content = $content -replace "from '../shared/", "from '../../components/common/"
        $content = $content -replace "from '../components/", "from '../../components/status/"
        $content = $content -replace "from '../services/chargingStandards", "from '../../services/data/chargingStandards"
        Set-Content $file -Value $content
        Write-Host "Fixed: $file" -ForegroundColor Yellow
    }
}

# Fix components/station files
$compStationFiles = Get-ChildItem "frontend/src/components/station/*.jsx" -ErrorAction SilentlyContinue

foreach ($file in $compStationFiles) {
    $content = Get-Content $file.FullName -Raw
    $content = $content -replace "from '../services/openChargeMap", "from '../../services/api/openChargeMap"
    $content = $content -replace "from '../services/evDataService", "from '../../services/api/evDataService"
    $content = $content -replace "import './.*\.css';", ""
    Set-Content $file.FullName -Value $content
    Write-Host "Fixed: $($file.Name)" -ForegroundColor Yellow
}

# Fix components/map files
$compMapFiles = Get-ChildItem "frontend/src/components/map/*.jsx" -ErrorAction SilentlyContinue

foreach ($file in $compMapFiles) {
    $content = Get-Content $file.FullName -Raw
    $content = $content -replace "from '../services/openChargeMap", "from '../../services/api/openChargeMap"
    $content = $content -replace "import './.*\.css';", ""
    Set-Content $file.FullName -Value $content
    Write-Host "Fixed: $($file.Name)" -ForegroundColor Yellow
}

# Fix components/amenities files
$compAmenFiles = Get-ChildItem "frontend/src/components/amenities/*.jsx" -ErrorAction SilentlyContinue

foreach ($file in $compAmenFiles) {
    $content = Get-Content $file.FullName -Raw
    $content = $content -replace "from '../services/amenitiesService", "from '../../services/features/amenitiesService"
    $content = $content -replace "from '../types/amenities", "from '../../services/data/amenities"
    $content = $content -replace "import './.*\.css';", ""
    Set-Content $file.FullName -Value $content
    Write-Host "Fixed: $($file.Name)" -ForegroundColor Yellow
}

# Fix components/status files
$compStatusFiles = Get-ChildItem "frontend/src/components/status/*.jsx" -ErrorAction SilentlyContinue

foreach ($file in $compStatusFiles) {
    $content = Get-Content $file.FullName -Raw
    $content = $content -replace "from '../services/ocppService", "from '../../services/features/ocppService"
    $content = $content -replace "from '../services/chargingStandards", "from '../../services/data/chargingStandards"
    $content = $content -replace "import './.*\.css';", ""
    Set-Content $file.FullName -Value $content
    Write-Host "Fixed: $($file.Name)" -ForegroundColor Yellow
}

# Fix components/common files
$compCommonFiles = Get-ChildItem "frontend/src/components/common/*.jsx" -ErrorAction SilentlyContinue

foreach ($file in $compCommonFiles) {
    $content = Get-Content $file.FullName -Raw
    $content = $content -replace "from '../services/authService", "from '../../services/api/authService"
    $content = $content -replace "from '../services/apiService", "from '../../services/api/apiService"
    $content = $content -replace "from '../utils/apiVerification", "from '../../services/utils/apiVerification"
    $content = $content -replace "import './.*\.css';", ""
    Set-Content $file.FullName -Value $content
    Write-Host "Fixed: $($file.Name)" -ForegroundColor Yellow
}

# Fix services/features files
$servFeatureFiles = Get-ChildItem "frontend/src/services/features/*.js" -ErrorAction SilentlyContinue

foreach ($file in $servFeatureFiles) {
    $content = Get-Content $file.FullName -Raw
    $content = $content -replace "from '../openChargeMap", "from '../api/openChargeMap"
    $content = $content -replace "from '../evDataService", "from '../api/evDataService"
    $content = $content -replace "from '../chargingStandards", "from '../data/chargingStandards"
    $content = $content -replace "from '../loggerService", "from '../utils/loggerService"
    Set-Content $file.FullName -Value $content
    Write-Host "Fixed: $($file.Name)" -ForegroundColor Yellow
}

Write-Host "`nAll imports fixed successfully!" -ForegroundColor Green
Write-Host "Now refresh your browser (Ctrl+R)" -ForegroundColor Cyan
