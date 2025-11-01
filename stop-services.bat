@echo off
echo Stopping MinimeAI Backend Services...
echo.

cd /d "%~dp0"
docker-compose -f docker\docker-compose.yml down

echo.
echo ✅ Services stopped successfully!
echo.
pause
