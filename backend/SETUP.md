# Backend Setup Instructions

## Prerequisites

Before running the backend, you need to have PostgreSQL and Redis running. You have two options:

### Option 1: Using Docker (Recommended)

```bash
# Start PostgreSQL and Redis using Docker Compose
cd projectalpha
docker-compose -f docker/docker-compose.yml up -d postgres redis

# Wait a few seconds for services to start, then verify
docker-compose -f docker/docker-compose.yml ps
```

### Option 2: Manual Installation

#### Install PostgreSQL:
- Download and install PostgreSQL 15+ from https://www.postgresql.org/download/windows/
- Create a database: `minimeai_dev`
- Create a user: `minimeai` with password: `minimeai_dev_password`

#### Install Redis:
- Download and install Redis from https://github.com/microsoftarchive/redis/releases
- Or use Redis on WSL2

## Database Setup

Once PostgreSQL is running:

```bash
cd backend

# Generate Prisma client
npm run prisma:generate

# Run migrations (creates all tables)
npm run prisma:migrate

# Seed the database with sample data
npm run prisma:seed
```

## Start Backend Server

```bash
cd backend
npm run dev
```

The server will be available at http://localhost:3000

## Test the API

### Health Check
```bash
curl http://localhost:3000/api/health
```

### Register User
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"test@example.com\",\"password\":\"password123\",\"name\":\"Test User\"}"
```

### Login
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"demo@minimeai.dev\",\"password\":\"password123\"}"
```

## Database Management

### View data in Prisma Studio
```bash
npm run prisma:studio
```

### Reset database
```bash
npx prisma migrate reset
```

### Create new migration
```bash
npx prisma migrate dev --name migration_name
```

## Troubleshooting

### Can't connect to database
- Make sure PostgreSQL is running: `docker-compose -f docker/docker-compose.yml ps`
- Check connection string in `.env`: `DATABASE_URL`
- Verify database exists: `psql -U minimeai -d minimeai_dev`

### Can't connect to Redis
- Make sure Redis is running: `docker-compose -f docker/docker-compose.yml ps`
- Check connection string in `.env`: `REDIS_URL`
- Test Redis: `redis-cli ping`

### Port already in use
- Change PORT in `.env` file
- Or stop the service using that port

## Docker Commands

```bash
# Start all services
docker-compose -f docker/docker-compose.yml up -d

# Stop all services
docker-compose -f docker/docker-compose.yml down

# View logs
docker-compose -f docker/docker-compose.yml logs -f

# Restart a service
docker-compose -f docker/docker-compose.yml restart postgres
```
