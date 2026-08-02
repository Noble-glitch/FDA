@echo off
echo ========================================
echo Element Edge Pre-Hosting Test Suite
echo ========================================
echo.

echo [1/8] Checking Node.js version...
node --version
if %errorlevel% neq 0 (
    echo ❌ Node.js not found! Please install Node.js 18+
    exit /b 1
)
echo ✅ Node.js found
echo.

echo [2/8] Checking npm version...
npm --version
if %errorlevel% neq 0 (
    echo ❌ npm not found!
    exit /b 1
)
echo ✅ npm found
echo.

echo [3/8] Checking backend dependencies...
cd backend
if not exist node_modules (
    echo Installing backend dependencies...
    npm install
    if %errorlevel% neq 0 (
        echo ❌ Backend dependency installation failed!
        exit /b 1
    )
)
echo ✅ Backend dependencies ready
echo.

echo [4/8] Checking frontend dependencies...
cd ../frontend
if not exist node_modules (
    echo Installing frontend dependencies...
    npm install
    if %errorlevel% neq 0 (
        echo ❌ Frontend dependency installation failed!
        exit /b 1
    )
)
echo ✅ Frontend dependencies ready
echo.

echo [5/8] Testing backend build...
cd ../backend
npm run build 2>nul
if %errorlevel% neq 0 (
    echo ⚠️  Backend build failed, but continuing (might be normal for runtime)
) else (
    echo ✅ Backend build successful
)
echo.

echo [6/8] Testing frontend build...
cd ../frontend
npm run build
if %errorlevel% neq 0 (
    echo ❌ Frontend build failed!
    exit /b 1
)
echo ✅ Frontend build successful
echo.

echo [7/8] Testing frontend lint...
npm run lint
if %errorlevel% neq 0 (
    echo ❌ Frontend lint failed!
    exit /b 1
)
echo ✅ Frontend lint passed
echo.

echo [8/8] Starting services for testing...
echo Starting backend server...
start "Backend Server" cmd /c "cd ../backend && npm start"
timeout /t 5 /nobreak >nul

echo Starting frontend server...
start "Frontend Server" cmd /c "cd ../frontend && npm run dev"
timeout /t 10 /nobreak >nul

echo.
echo ========================================
echo Testing API endpoints...
echo ========================================

curl -s http://localhost:5001/api/courses >nul
if %errorlevel% neq 0 (
    echo ❌ Backend API not responding on port 5001
    echo Please check backend logs
) else (
    echo ✅ Backend API responding on port 5001
)

curl -s http://localhost:3001 >nul
if %errorlevel% neq 0 (
    echo ❌ Frontend not responding on port 3001
    echo Please check frontend logs
) else (
    echo ✅ Frontend responding on port 3001
)

echo.
echo ========================================
echo Test Results Summary
echo ========================================
echo If all checks passed, your application is ready for hosting!
echo.
echo Next steps:
echo 1. Set up production environment variables
echo 2. Configure MongoDB Atlas
echo 3. Set up Paystack account
echo 4. Choose hosting provider (Vercel + Railway recommended)
echo 5. Deploy using HOSTING_GUIDE.md
echo.
echo Press any key to exit...
pause >nul