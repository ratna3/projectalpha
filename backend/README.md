# MinimeAI Backend

Node.js + Express + TypeScript backend for MinimeAI.

## Features

- 🚀 **Express** - Fast web framework
- 🔷 **TypeScript** - Type-safe development
- 🗄️ **PostgreSQL** - Robust relational database
- 🔄 **Prisma** - Next-generation ORM
- ⚡ **Redis** - High-performance caching
- 🔐 **JWT** - Secure authentication
- 🛡️ **Helmet** - Security headers
- ✅ **Validation** - Request validation with express-validator

## Getting Started

```bash
# Install dependencies
npm install

# Setup environment variables
cp ../.env.example .env

# Generate Prisma client
npm run prisma:generate

# Run migrations
npm run prisma:migrate

# Seed database
npm run prisma:seed

# Start development server
npm run dev
```

## Project Structure

```
src/
├── config/              # Configuration files
│   ├── index.ts        # Main config
│   ├── database.ts     # Prisma client
│   └── redis.ts        # Redis client
├── controllers/         # Route controllers
├── middleware/          # Express middleware
├── routes/              # API routes
├── services/            # Business logic
├── types/               # TypeScript types
├── utils/               # Utility functions
└── index.ts             # Entry point

prisma/
├── schema.prisma       # Database schema
├── migrations/         # Database migrations
└── seed.ts             # Seed data
```

## Available Scripts

- `npm run dev` - Start development server with hot reload
- `npm run build` - Build for production
- `npm start` - Start production server
- `npm run lint` - Run ESLint
- `npm run format` - Format code with Prettier
- `npm run prisma:generate` - Generate Prisma client
- `npm run prisma:migrate` - Run database migrations
- `npm run prisma:studio` - Open Prisma Studio
- `npm run prisma:seed` - Seed database

## API Endpoints

### Authentication
```
POST   /api/auth/register    - Register new user
POST   /api/auth/login       - Login user
POST   /api/auth/logout      - Logout user
```

### Projects
```
GET    /api/projects         - List all projects (auth required)
POST   /api/projects         - Create new project (auth required)
GET    /api/projects/:id     - Get project details (auth required)
PUT    /api/projects/:id     - Update project (auth required)
DELETE /api/projects/:id     - Delete project (auth required)
```

### Health
```
GET    /api/health           - Health check
```

## Environment Variables

See `.env.example` for required environment variables.

## Database Schema

- **User** - User accounts
- **Session** - User sessions
- **Project** - User projects
- **File** - Project files
- **Generation** - AI generation history

## Technologies

- Node.js 20
- Express 4.18
- TypeScript 5.3
- PostgreSQL 15
- Prisma 5.7
- Redis 7
- JWT for authentication
- Bcrypt for password hashing
