# 🎨 MinimeAI - AI-Powered Full-Stack Application Generator

> **Transform your ideas into production-ready applications in seconds** 🚀

![MinimeAI Banner](https://img.shields.io/badge/MinimeAI-AI%20Powered-blueviolet?style=for-the-badge)
![License](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)
![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue?style=for-the-badge&logo=typescript)
![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react)
![Node.js](https://img.shields.io/badge/Node.js-20-339933?style=for-the-badge&logo=node.js)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15-336791?style=for-the-badge&logo=postgresql)
![Docker](https://img.shields.io/badge/Docker-Ready-2496ED?style=for-the-badge&logo=docker)
![Puter.js](https://img.shields.io/badge/Puter.js-Free%20Claude%20AI-FF6B6B?style=for-the-badge)

[![Tests](https://github.com/ratna3/projectalpha/workflows/CI/badge.svg)](https://github.com/ratna3/projectalpha/actions)
[![Code Coverage](https://codecov.io/gh/ratna3/projectalpha/branch/main/graph/badge.svg)](https://codecov.io/gh/ratna3/projectalpha)
[![Security](https://snyk.io/test/github/ratna3/projectalpha/badge.svg)](https://snyk.io/test/github/ratna3/projectalpha)

---

## 🌟 What is MinimeAI?

**MinimeAI** is an AI-powered platform that generates complete full-stack web applications through natural conversation. Simply describe what you want to build, and MinimeAI creates production-ready code with full frontend, backend, database schema, and deployment configuration - all in seconds.

Inspired by Lovable.dev and powered by advanced AI models (**Puter.js + Claude**, Google Gemini, OpenAI, or **Local LLMs**), MinimeAI combines the intelligence of large language models with modern development tools to revolutionize how applications are built.

**🆕 Now with FREE unlimited Claude AI via Puter.js!** No API keys required - choose from Claude Sonnet 4.5, Opus 4.1, Haiku 4.5, and more models, all completely free!

**🔓 Also supports local LLM models!** Run MinimeAI with your own uncensored models like Qwen, LLaMA, Mistral, and more using LM Studio or Ollama.

### ✨ Key Features

- 🤖 **AI-Powered Generation**: Chat with AI to build your entire application
- 🎯 **Multiple AI Providers**: **Puter.js (FREE Claude)**, Google Gemini, OpenAI, or **Local LLMs**
- 🆓 **Free Unlimited Claude**: Access Claude Sonnet 4.5, Opus 4.1, Haiku 4.5 - No API keys!
- 🔓 **Uncensored Models**: Support for Qwen, LLaMA, Mistral, and other open-source models
- ⚡ **One-Click Creation**: Complete frontend, backend, and database in seconds
- 💻 **Built-in Editor**: Monaco Editor for seamless code editing
- 👁️ **Live Preview**: See your changes in real-time
- 🎨 **Modern Stack**: React 18, TypeScript, TailwindCSS, and more
- 🚀 **Instant Deployment**: Deploy to Vercel, Netlify, or Railway with one click
- 📦 **Export Projects**: Download as ZIP or push to GitHub
- 🔄 **Iterative Development**: Refine and improve with conversational AI
- 🔒 **Privacy-First**: Run completely offline with local LLMs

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

## 🏆 Achievements

MinimeAI has been built through a comprehensive, phased development approach:

### Phase 7.3: Launch Preparation ✅
- 📚 **Comprehensive Documentation**: 
  - Complete setup guide (INSTRUCTIONS_FOR_HUMAN.md - 848 lines)
  - Beta testing guide (BETA_TESTING_GUIDE.md - 237 lines)
  - Production checklist (PRODUCTION_CHECKLIST.md - 296 lines, 88 checkpoints)
  
- 🤖 **Local LLM Integration**:
  - Support for LM Studio and Ollama
  - Qwen 2.5 Coder 14B integration
  - OpenAI-compatible API implementation
  - LocalLLMService with 219 lines of code
  
- 🚀 **Deployment Automation**:
  - Production deployment script (beta-setup.sh - 331 lines)
  - Automated rollback procedures (rollback.sh - 190 lines)
  - Zero-downtime deployment strategy (deploy-production.sh - 338 lines)
  
- 🐛 **Bug Fixes & Optimizations**:
  - Web-vitals v4 migration (FID → INP)
  - Tailwind CSS error resolution
  - Import path corrections
  - Security hardening (comprehensive .gitignore)

### Phase 7.2: DevOps Infrastructure ✅
- 🐳 **Docker Integration**: Multi-stage builds, development/production configs
- 🔄 **CI/CD Pipeline**: GitHub Actions with automated testing and deployment
- 📊 **Monitoring**: Sentry error tracking, LogRocket session replay
- 🔒 **Security**: Rate limiting, CORS, helmet protection, input validation
- 🌍 **Environment Management**: Dev/staging/production configurations

### Phase 7.1: Documentation ✅
- 📖 **API Documentation**: Complete REST API reference
- 👨‍💻 **Developer Guide**: Contribution guidelines and code standards
- 👥 **User Guide**: End-user documentation with tutorials
- 🚀 **Deployment Guide**: Step-by-step deployment instructions
- 📈 **Beta Testing Guide**: Comprehensive testing program

### Earlier Phases (1.0 - 6.2) ✅
- ✅ Core architecture and database design
- ✅ AI service integration (Gemini, OpenAI)
- ✅ Real-time collaboration features
- ✅ Project management system
- ✅ Code editor integration (Monaco)
- ✅ Authentication & authorization
- ✅ Template system
- ✅ Performance optimization
- ✅ Testing infrastructure (unit, integration, E2E)
- ✅ Security hardening

**Total Lines of Code Written**: ~50,000+ lines across 200+ files

**Technologies Mastered**: React 18, TypeScript, Node.js, Express, PostgreSQL, Prisma, Docker, Redis, WebSockets, AI Integration, DevOps

---

## 👨‍💻 Author

**Ratna Kirti**

- 📧 **Email**: [ratnakirtiscr@gmail.com](mailto:ratnakirtiscr@gmail.com)
- 💬 **Discord**: [Join MinimeAI Community](https://discord.gg/6nkRSETm)
- 🐙 **GitHub**: [@ratna3](https://github.com/ratna3)
- 🐦 **X (Twitter)**: [@RatnaKirti1](https://x.com/RatnaKirti1)

---

## 📞 Community & Support

- 💬 **Discord Server**: [Join us!](https://discord.gg/6nkRSETm) - Get help, share projects, and connect with other developers
- 📧 **Email Support**: [ratnakirtiscr@gmail.com](mailto:ratnakirtiscr@gmail.com)
- 🐙 **GitHub Issues**: [Report bugs or request features](https://github.com/ratna3/projectalpha/issues)
- 🐦 **Follow on X**: [@RatnaKirti1](https://x.com/RatnaKirti1) - Get updates and news

### Contributing

We welcome contributions! Please see our [Contributing Guidelines](CONTRIBUTING.md) for details.

---

## ⭐ Show Your Support

If you find MinimeAI useful, please consider:
- ⭐ **Starring this repository**
- 🐦 **Sharing on social media**
- 💬 **Joining our Discord community**
- 🐛 **Reporting bugs or suggesting features**

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

<div align="center">

**Made with ❤️ and AI by Ratna Kirti**

*Transforming ideas into reality, one conversation at a time* ✨

[Discord](https://discord.gg/6nkRSETm) • [GitHub](https://github.com/ratna3) • [X (Twitter)](https://x.com/RatnaKirti1)

---

**MinimeAI v1.0** - AI-Powered Full-Stack Generation 🚀

</div>
