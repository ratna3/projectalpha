@echo off
echo Starting MinimeAI Backend Services...
echo.

REM Check if Docker is running
docker ps >nul 2>&1
if %errorlevel% neq 0 (
    echo ERROR: Docker is not running!
    echo Please start Docker Desktop and try again.
    pause
    exit /b 1
)

REM Start PostgreSQL and Redis
echo Starting PostgreSQL and Redis...
cd /d "%~dp0"
docker-compose -f docker\docker-compose.yml up -d postgres redis

echo.
echo Waiting for services to start...
timeout /t 5 /nobreak >nul

REM Check if services are running
docker-compose -f docker\docker-compose.yml ps

echo.
echo ✅ Services started successfully!
echo.
echo PostgreSQL: localhost:5432
echo Redis: localhost:6379
echo.
echo Next steps:
echo 1. cd backend
echo 2. npm run prisma:migrate
echo 3. npm run prisma:seed
echo 4. npm run dev
echo.
pause
