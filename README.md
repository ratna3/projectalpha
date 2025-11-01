# 🎨 MinimeAI - Full-Stack Application Generator

> **"Because who cares about frontend, right?"** - We'll generate it anyway! 🚀

![MinimeAI Banner](https://img.shields.io/badge/MinimeAI-AI%20Powered-blueviolet?style=for-the-badge)
![License](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)
![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue?style=for-the-badge&logo=typescript)
![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react)
![Node.js](https://img.shields.io/badge/Node.js-20-339933?style=for-the-badge&logo=node.js)

---

## 🌟 What is MinimeAI?

**MinimeAI** is an AI-powered platform that generates complete full-stack web applications with just one click. Inspired by Lovable.dev, MinimeAI combines the power of generative AI with modern development tools to create production-ready applications in seconds.

### ✨ Key Features

- 🤖 **AI-Powered Generation**: Chat with AI to build your entire application
- ⚡ **One-Click Creation**: Complete frontend, backend, and database in seconds
- 💻 **Built-in Editor**: Monaco Editor for seamless code editing
- 👁️ **Live Preview**: See your changes in real-time
- 🎨 **Modern Stack**: React 18, TypeScript, TailwindCSS, and more
- 🚀 **Instant Deployment**: Deploy to Vercel, Netlify, or Railway with one click
- 📦 **Export Projects**: Download as ZIP or push to GitHub
- 🔄 **Iterative Development**: Refine and improve with conversational AI

---

## 🏗️ Tech Stack

### Frontend Stack
```
React 18          - Modern React with concurrent features
TypeScript        - Type-safe development
Vite              - Lightning-fast builds and HMR
TailwindCSS       - Utility-first CSS framework
Monaco Editor     - VS Code's powerful editor
React Query       - Intelligent state management
React Router      - Client-side routing
Framer Motion     - Smooth animations
```

### Backend Stack
```
Node.js           - JavaScript runtime
Express           - Web application framework
TypeScript        - Type-safe backend
PostgreSQL        - Relational database
Prisma ORM        - Type-safe database client
Docker            - Containerized code execution
Redis             - High-performance caching
Bull              - Queue management
Socket.io         - Real-time communication
```

### AI & Tools
```
OpenAI GPT-4      - Code generation
LangChain         - AI orchestration
ESLint            - Code linting
Prettier          - Code formatting
Jest/Vitest       - Testing framework
Playwright        - E2E testing
```

---

## 🚀 Quick Start

### Prerequisites

- Node.js 20+
- PostgreSQL 15+
- Redis 7+
- Docker (optional, for code execution)
- OpenAI API Key

### Installation

1. **Clone the repository**
```bash
git clone https://github.com/yourusername/minimeai.git
cd minimeai
```

2. **Install dependencies**
```bash
# Install root dependencies
npm install

# Install frontend dependencies
cd frontend
npm install

# Install backend dependencies
cd ../backend
npm install
```

3. **Setup environment variables**
```bash
# Backend (.env)
DATABASE_URL="postgresql://user:password@localhost:5432/minimeai"
REDIS_URL="redis://localhost:6379"
OPENAI_API_KEY="your-openai-api-key"
JWT_SECRET="your-secret-key"
NODE_ENV="development"
PORT=3000

# Frontend (.env)
VITE_API_URL="http://localhost:3000"
VITE_WS_URL="ws://localhost:3000"
```

4. **Setup database**
```bash
cd backend
npx prisma migrate dev
npx prisma db seed
```

5. **Start development servers**
```bash
# Terminal 1 - Backend
cd backend
npm run dev

# Terminal 2 - Frontend
cd frontend
npm run dev

# Terminal 3 - Redis (if not running as service)
redis-server
```

6. **Open your browser**
```
Frontend: http://localhost:5173
Backend API: http://localhost:3000
```

---

## 📖 How It Works

### 1. **Chat with AI**
Start a conversation describing your application:
```
"Create a todo app with user authentication"
```

### 2. **AI Generates Code**
MinimeAI generates:
- ✅ React components with TypeScript
- ✅ Express API routes
- ✅ Prisma database schema
- ✅ TailwindCSS styling
- ✅ Complete project structure

### 3. **Review & Edit**
- View generated code in Monaco Editor
- Make manual adjustments
- Ask AI to refine specific parts

### 4. **Preview & Test**
- Live preview in browser
- Test functionality instantly
- Iterate until perfect

### 5. **Deploy or Export**
- One-click deployment to Vercel/Netlify
- Export as ZIP
- Push to GitHub repository

---

## 🎯 Project Structure

```
minimeai/
├── frontend/                 # React + Vite frontend
│   ├── src/
│   │   ├── components/      # React components
│   │   ├── hooks/           # Custom React hooks
│   │   ├── services/        # API services
│   │   ├── store/           # State management
│   │   ├── types/           # TypeScript types
│   │   ├── utils/           # Utility functions
│   │   ├── App.tsx          # Main app component
│   │   └── main.tsx         # Entry point
│   ├── public/              # Static assets
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   ├── vite.config.ts
│   └── tailwind.config.js
│
├── backend/                  # Node.js + Express backend
│   ├── src/
│   │   ├── controllers/     # Route controllers
│   │   ├── services/        # Business logic
│   │   │   ├── ai/         # AI service integration
│   │   │   ├── code/       # Code generation
│   │   │   └── docker/     # Code execution
│   │   ├── middleware/      # Express middleware
│   │   ├── routes/          # API routes
│   │   ├── models/          # Data models
│   │   ├── utils/           # Utility functions
│   │   ├── config/          # Configuration
│   │   └── index.ts         # Entry point
│   ├── prisma/
│   │   ├── schema.prisma    # Database schema
│   │   ├── migrations/      # DB migrations
│   │   └── seed.ts          # Seed data
│   ├── package.json
│   └── tsconfig.json
│
├── docker/                   # Docker configurations
│   ├── docker-compose.yml
│   ├── Dockerfile.frontend
│   └── Dockerfile.backend
│
├── docs/                     # Documentation
│   ├── api/                 # API documentation
│   ├── guides/              # User guides
│   └── architecture/        # Architecture docs
│
├── progress.md              # Development progress
├── README.md                # This file
├── package.json             # Root package.json
└── .gitignore
```

---

## 🎨 Features in Detail

### AI-Powered Code Generation

MinimeAI uses advanced AI models to understand your requirements and generate:

- **React Components**: Functional components with TypeScript and hooks
- **API Endpoints**: RESTful APIs with Express and validation
- **Database Schemas**: Optimized Prisma schemas with relations
- **Styling**: TailwindCSS classes with responsive design
- **State Management**: React Query for server state
- **Authentication**: JWT-based auth with bcrypt
- **Error Handling**: Comprehensive error boundaries and try-catch blocks

### Monaco Editor Integration

Full-featured code editor with:
- Syntax highlighting for 50+ languages
- IntelliSense and autocomplete
- Multi-file editing with tabs
- Find and replace
- Keyboard shortcuts (VS Code compatible)
- Code formatting (Prettier)
- Git diff viewer

### Live Preview

Real-time preview with:
- Hot Module Replacement (HMR)
- Responsive design testing
- Console output viewer
- Network request inspector
- Error overlay
- Multi-device preview

### Code Execution Sandbox

Secure code execution using:
- Docker containers for isolation
- Resource limits (CPU, memory, time)
- Network restrictions
- File system sandboxing
- Output streaming
- Error capture

---

## 🔧 Configuration

### Frontend Configuration (vite.config.ts)
```typescript
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:3000',
    },
  },
})
```

### Backend Configuration (config/index.ts)
```typescript
export const config = {
  port: process.env.PORT || 3000,
  database: {
    url: process.env.DATABASE_URL,
  },
  redis: {
    url: process.env.REDIS_URL,
  },
  ai: {
    provider: 'openai',
    apiKey: process.env.OPENAI_API_KEY,
    model: 'gpt-4-turbo-preview',
  },
  docker: {
    enabled: true,
    timeout: 30000,
  },
}
```

---

## 📚 API Documentation

### Authentication Endpoints
```
POST   /api/auth/register    - Register new user
POST   /api/auth/login       - Login user
POST   /api/auth/logout      - Logout user
GET    /api/auth/me          - Get current user
```

### Project Endpoints
```
GET    /api/projects         - List all projects
POST   /api/projects         - Create new project
GET    /api/projects/:id     - Get project details
PUT    /api/projects/:id     - Update project
DELETE /api/projects/:id     - Delete project
POST   /api/projects/:id/export - Export project
```

### Generation Endpoints
```
POST   /api/generate/chat    - Chat with AI
POST   /api/generate/code    - Generate code
POST   /api/generate/component - Generate component
POST   /api/generate/api     - Generate API endpoint
POST   /api/generate/schema  - Generate database schema
```

### Execution Endpoints
```
POST   /api/execute/preview  - Execute code in sandbox
POST   /api/execute/test     - Run tests
GET    /api/execute/status/:id - Get execution status
```

---

## 🧪 Testing

### Run Tests
```bash
# Frontend tests
cd frontend
npm run test              # Unit tests
npm run test:e2e          # E2E tests
npm run test:coverage     # Coverage report

# Backend tests
cd backend
npm run test              # Unit tests
npm run test:integration  # Integration tests
npm run test:coverage     # Coverage report
```

### Test Coverage Goals
- Unit tests: > 80%
- Integration tests: > 70%
- E2E tests: Critical user flows

---

## 🚢 Deployment

### Docker Deployment
```bash
# Build and run with Docker Compose
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

### Manual Deployment

**Frontend (Vercel)**
```bash
cd frontend
npm run build
vercel --prod
```

**Backend (Railway)**
```bash
cd backend
npm run build
railway up
```

---

## 🤝 Contributing

We welcome contributions! Please see our [Contributing Guide](CONTRIBUTING.md) for details.

### Development Process
1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Code Style
- Use TypeScript strict mode
- Follow ESLint rules
- Write meaningful commit messages
- Add tests for new features
- Update documentation

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## 🙏 Acknowledgments

- Inspired by [Lovable.dev](https://lovable.dev)
- Built with [OpenAI GPT-4](https://openai.com)
- UI components from [shadcn/ui](https://ui.shadcn.com)
- Icons from [Lucide](https://lucide.dev)

---

## 🗺️ Roadmap

### v1.0 (MVP) - Q1 2025
- ✅ Basic AI code generation
- ✅ Monaco editor integration
- ✅ Live preview
- ✅ Project management
- ✅ Export functionality

### v1.1 - Q2 2025
- 🔲 Multi-language support (Python, Go, Java)
- 🔲 Design-to-code (Figma integration)
- 🔲 Component marketplace
- 🔲 Team collaboration
- 🔲 Advanced AI features

### v2.0 - Q3 2025
- 🔲 Mobile app generation (React Native)
- 🔲 Desktop app generation (Electron)
- 🔲 Plugin system
- 🔲 Custom AI model training
- 🔲 Enterprise features

---

## 📞 Support

- **Documentation**: [docs.minimeai.dev](https://docs.minimeai.dev)
- **Discord**: [Join our community](https://discord.gg/minimeai)
- **Email**: support@minimeai.dev
- **Twitter**: [@MinimeAI](https://twitter.com/minimeai)

---

## ⭐ Star History

[![Star History Chart](https://api.star-history.com/svg?repos=yourusername/minimeai&type=Date)](https://star-history.com/#yourusername/minimeai&Date)

---

<div align="center">

**Made with ❤️ by developers who care about frontend (sometimes)**

[Website](https://minimeai.dev) • [Documentation](https://docs.minimeai.dev) • [Blog](https://blog.minimeai.dev)

</div>
