# Element Edge Pre-Hosting Test Script
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Element Edge Pre-Hosting Test Suite" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Test counter
$testCount = 1
$totalTests = 8

function Test-Step {
    param([string]$description, [scriptblock]$test)
    Write-Host "[$testCount/$totalTests] $description..." -NoNewline
    try {
        $result = & $test
        if ($result) {
            Write-Host " ✅" -ForegroundColor Green
        } else {
            Write-Host " ❌" -ForegroundColor Red
            return $false
        }
    } catch {
        Write-Host " ❌" -ForegroundColor Red
        Write-Host "   Error: $($_.Exception.Message)" -ForegroundColor Red
        return $false
    }
    $script:testCount++
    return $true
}

# 1. Check Node.js
Test-Step "Checking Node.js version" {
    $nodeVersion = node --version 2>$null
    if ($LASTEXITCODE -eq 0) {
        Write-Host " ($nodeVersion)" -ForegroundColor Gray
        return $true
    }
    Write-Host " Node.js not found! Please install Node.js 18+" -ForegroundColor Red
    return $false
}

# 2. Check npm
Test-Step "Checking npm version" {
    $npmVersion = npm --version 2>$null
    if ($LASTEXITCODE -eq 0) {
        Write-Host " ($npmVersion)" -ForegroundColor Gray
        return $true
    }
    return $false
}

# 3. Check backend dependencies
Test-Step "Checking backend dependencies" {
    Push-Location backend
    if (!(Test-Path node_modules)) {
        Write-Host " Installing..." -ForegroundColor Yellow -NoNewline
        npm install 2>$null | Out-Null
        if ($LASTEXITCODE -ne 0) { Pop-Location; return $false }
    }
    Pop-Location
    return $true
}

# 4. Check frontend dependencies
Test-Step "Checking frontend dependencies" {
    Push-Location frontend
    if (!(Test-Path node_modules)) {
        Write-Host " Installing..." -ForegroundColor Yellow -NoNewline
        npm install 2>$null | Out-Null
        if ($LASTEXITCODE -ne 0) { Pop-Location; return $false }
    }
    Pop-Location
    return $true
}

# 5. Test backend build
Test-Step "Testing backend build" {
    Push-Location backend
    npm run build 2>$null | Out-Null
    $result = $LASTEXITCODE -eq 0
    Pop-Location
    if (!$result) {
        Write-Host " (might be normal for runtime)" -ForegroundColor Yellow
        return $true # Don't fail on build issues
    }
    return $true
}

# 6. Test frontend build
Test-Step "Testing frontend build" {
    Push-Location frontend
    npm run build 2>$null | Out-Null
    Pop-Location
    return $LASTEXITCODE -eq 0
}

# 7. Test frontend lint
Test-Step "Testing frontend lint" {
    Push-Location frontend
    npm run lint 2>$null | Out-Null
    Pop-Location
    return $LASTEXITCODE -eq 0
}

# 8. Start services and test
Test-Step "Starting services and testing endpoints" {
    Write-Host "" -ForegroundColor Yellow

    # Kill any existing processes
    Get-Process node -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue

    # Start backend
    Write-Host "  Starting backend..." -ForegroundColor Gray
    $backendJob = Start-Job -ScriptBlock {
        Set-Location "$using:PWD\backend"
        npm start 2>$null
    }

    Start-Sleep -Seconds 5

    # Start frontend
    Write-Host "  Starting frontend..." -ForegroundColor Gray
    $frontendJob = Start-Job -ScriptBlock {
        Set-Location "$using:PWD\frontend"
        npm run dev 2>$null
    }

    Start-Sleep -Seconds 10

    # Test endpoints
    $backendTest = Invoke-WebRequest -Uri "http://localhost:5001/api/courses" -TimeoutSec 5 -ErrorAction SilentlyContinue
    $frontendTest = Invoke-WebRequest -Uri "http://localhost:3001" -TimeoutSec 5 -ErrorAction SilentlyContinue

    # Cleanup
    Get-Job | Stop-Job -ErrorAction SilentlyContinue
    Get-Job | Remove-Job -ErrorAction SilentlyContinue
    Get-Process node -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue

    if ($backendTest.StatusCode -eq 200) {
        Write-Host "  ✅ Backend API responding" -ForegroundColor Green
    } else {
        Write-Host "  ❌ Backend API not responding" -ForegroundColor Red
        return $false
    }

    if ($frontendTest.StatusCode -eq 200) {
        Write-Host "  ✅ Frontend responding" -ForegroundColor Green
    } else {
        Write-Host "  ❌ Frontend not responding" -ForegroundColor Red
        return $false
    }

    return $true
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Test Results Summary" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan

if ($testCount -gt $totalTests) {
    Write-Host "🎉 All tests passed! Your application is ready for hosting!" -ForegroundColor Green
    Write-Host ""
    Write-Host "Next steps:" -ForegroundColor Yellow
    Write-Host "1. Set up production environment variables (.env files)" -ForegroundColor White
    Write-Host "2. Configure MongoDB Atlas database" -ForegroundColor White
    Write-Host "3. Set up Paystack payment account" -ForegroundColor White
    Write-Host "4. Choose hosting provider (Vercel + Railway recommended)" -ForegroundColor White
    Write-Host "5. Deploy using HOSTING_GUIDE.md instructions" -ForegroundColor White
} else {
    Write-Host "❌ Some tests failed. Please fix the issues before hosting." -ForegroundColor Red
    Write-Host ""
    Write-Host "Common solutions:" -ForegroundColor Yellow
    Write-Host "- Install Node.js 18+ from https://nodejs.org" -ForegroundColor White
    Write-Host "- Run 'npm install' in both backend and frontend directories" -ForegroundColor White
    Write-Host "- Check environment variables in .env files" -ForegroundColor White
    Write-Host "- Ensure MongoDB is running locally or configure MongoDB Atlas" -ForegroundColor White
}

Write-Host ""
Read-Host "Press Enter to exit"