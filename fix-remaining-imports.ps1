# Fix all remaining import issues

Write-Host "Fixing remaining imports..." -ForegroundColor Green

# Get all JS/JSX files in services/features
$featureFiles = Get-ChildItem "frontend/src/services/features/*.js" -ErrorAction SilentlyContinue

foreach ($file in $featureFiles) {
    $content = Get-Content $file.FullName -Raw
    $changed = $false
    
    # Fix imports from old locations
    if ($content -match "from '\.\./types/") {
        $content = $content -replace "from '\.\./types/", "from '../data/"
        $changed = $true
    }
    
    if ($content -match 'from "\.\./types/') {
        $content = $content -replace 'from "\.\./types/', 'from "../data/'
        $changed = $true
    }
    
    if ($changed) {
        Set-Content $file.FullName -Value $content
        Write-Host "Fixed: $($file.Name)" -ForegroundColor Yellow
    }
}

# Get all JS/JSX files in components
$allComponentFiles = Get-ChildItem "frontend/src/components" -Recurse -Include "*.jsx","*.js" -ErrorAction SilentlyContinue

foreach ($file in $allComponentFiles) {
    $content = Get-Content $file.FullName -Raw
    $changed = $false
    
    # Fix any remaining ../services/ imports
    if ($content -match "from '\.\./services/") {
        $content = $content -replace "from '\.\./services/openChargeMap", "from '../../services/api/openChargeMap"
        $content = $content -replace "from '\.\./services/evDataService", "from '../../services/api/evDataService"
        $content = $content -replace "from '\.\./services/authService", "from '../../services/api/authService"
        $content = $content -replace "from '\.\./services/apiService", "from '../../services/api/apiService"
        $content = $content -replace "from '\.\./services/ocppService", "from '../../services/features/ocppService"
        $content = $content -replace "from '\.\./services/realTimeStatusService", "from '../../services/features/realTimeStatusService"
        $content = $content -replace "from '\.\./services/amenitiesService", "from '../../services/features/amenitiesService"
        $content = $content -replace "from '\.\./services/chargingStandards", "from '../../services/data/chargingStandards"
        $content = $content -replace "from '\.\./services/navigationService", "from '../../services/features/navigationService"
        $content = $content -replace "from '\.\./services/loggerService", "from '../../services/utils/loggerService"
        $changed = $true
    }
    
    if ($changed) {
        Set-Content $file.FullName -Value $content
        Write-Host "Fixed: $($file.Name)" -ForegroundColor Yellow
    }
}

Write-Host "`nAll remaining imports fixed!" -ForegroundColor Green
Write-Host "Now do a hard refresh: Ctrl+Shift+R" -ForegroundColor Cyan
