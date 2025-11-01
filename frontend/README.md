# MinimeAI Frontend

React 18 + TypeScript + Vite frontend for MinimeAI.

## Features

- ⚡ **Vite** - Lightning fast builds and HMR
- ⚛️ **React 18** - Latest React with concurrent features
- 🔷 **TypeScript** - Type-safe development
- 🎨 **TailwindCSS** - Utility-first styling
- 🖊️ **Monaco Editor** - VS Code's editor integration
- 🔄 **React Query** - Powerful state management
- 🚦 **React Router** - Client-side routing
- 🌓 **Dark Mode** - Built-in theme switching

## Getting Started

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

## Project Structure

```
src/
├── components/
│   ├── layout/          # Layout components (Header, Sidebar, etc.)
│   └── providers/       # Context providers (Theme, etc.)
├── pages/               # Page components
├── hooks/               # Custom React hooks
├── lib/                 # Utility libraries
├── types/               # TypeScript type definitions
├── styles/              # Global styles
├── App.tsx              # Main app component
└── main.tsx             # Entry point
```

## Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint
- `npm run format` - Format code with Prettier
- `npm run test` - Run tests

## Technologies

- React 18.2
- TypeScript 5.3
- Vite 5.0
- TailwindCSS 3.4
- Monaco Editor 0.45
- React Query 5.14
- React Router 6.21
