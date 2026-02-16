@echo off
echo ========================================
echo       OnlyDogs Setup
echo ========================================
echo.

echo Step 1: Checking dependencies...
call npm install
if errorlevel 1 (
    echo Failed to install dependencies
    exit /b 1
)
echo.

echo Step 2: Registering identities...
echo This will register 30 Shutter identities for the dogs.
echo Press Ctrl+C to cancel, or
pause
node scripts/register-all-dogs.js
if errorlevel 1 (
    echo Identity registration failed
    exit /b 1
)
echo.

echo Step 3: Preparing image encryption...
node scripts/prepare-encryption.js
echo.

echo ========================================
echo Setup complete!
echo ========================================
echo.
echo Next steps:
echo 1. Start server: node scripts/proxy-server.js
echo 2. Encrypt images: http://localhost:3001/encrypt-dogs.html
echo 3. Launch app: http://localhost:3001
echo.
pause
