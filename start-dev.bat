@echo off
echo Starting Vita MVP Development Environment
echo ========================================

echo.
echo 1. Starting API Server...
start cmd /k "cd api && npm run dev-bypass"

echo.
echo 2. Starting Web App...
start cmd /k "cd web-app && npm run dev"

echo.
echo 3. Starting Mobile App...
start cmd /k "cd mobile-app && npm start"

echo.
echo All services are starting in separate windows.
echo.
echo API Server: http://localhost:5000
echo Web App: http://localhost:3000
echo Mobile App: Expo development server
echo.
echo Press any key to exit this window...
pause > nul 