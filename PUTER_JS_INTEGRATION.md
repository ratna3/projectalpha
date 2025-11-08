# 🎨 Puter.js Integration - Free Claude AI

## Overview

MinimeAI now uses **Puter.js** to provide **FREE and UNLIMITED** access to Claude AI models, including:
- Claude Sonnet 4.5 (Recommended)
- Claude Opus 4.1
- Claude Haiku 4.5
- Claude Sonnet 4
- Claude Opus 4

**No API keys required!** Puter.js uses a "User-Pays" model where users cover their own AI usage costs, allowing developers to build AI-powered apps without backend infrastructure.

## User Flow

### 1. **Start Building**
User visits the homepage and clicks "🚀 Start Building Now" or navigates to `/editor`.

### 2. **Chat with AI**
- Chat sidebar appears on the left
- User types their app description (e.g., "Make me a React portfolio")
- User can select which Claude model to use via the model selector
- Press Enter or click send button

### 3. **AI Generates Code**
- AI processes the request using the selected Claude model
- Code generation happens in real-time with streaming
- Generated files appear in Monaco Editor

### 4. **Live Preview**
- Right side shows live preview of the React app in an iframe
- Changes update automatically
- Multiple files can be generated (App.tsx, components, etc.)

### 5. **Iterate and Refine**
- User continues chatting: "Do not use purple color"
- AI updates the code based on feedback
- Preview refreshes automatically

## Features

### 💬 Chat Sidebar
- **Location**: Left side of editor
- **Collapsible**: Can be hidden to maximize editor space
- **Model Selection**: Choose from 5 different Claude models
- **Streaming Responses**: Real-time AI generation
- **Chat History**: All messages preserved during session

### 🎛️ Model Selector
Choose the right model for your task:

| Model | Speed | Cost | Best For |
|-------|-------|------|----------|
| **Claude Haiku 4.5** | ⚡ Fastest | 💰 Low | Simple components, quick edits |
| **Claude Sonnet 4** | ⚖️ Balanced | 💵 Medium | General development |
| **Claude Sonnet 4.5** | 🚀 Fast | 💵 Medium | **Recommended for most tasks** |
| **Claude Opus 4** | 💪 Powerful | 💎 Premium | Complex applications |
| **Claude Opus 4.1** | 🔥 Most Powerful | 💎 Premium | Advanced features, large apps |

### 💻 Monaco Editor
- Full VS Code editor experience
- Syntax highlighting
- Multiple file tabs
- TypeScript/TSX support
- Auto-save functionality

### 👁️ Live Preview
- Real-time rendering
- Responsive iframe
- Can be toggled on/off
- Shows React apps immediately

## Technical Implementation

### Files Created/Modified

#### Frontend
```
frontend/
├── index.html                          # Added Puter.js script
├── src/
│   ├── App.tsx                         # Updated routing
│   ├── pages/
│   │   ├── EnhancedEditorPage.tsx     # New unified editor page
│   │   └── HomePage.tsx               # Updated to promote Puter.js
│   ├── components/
│   │   └── Chat/
│   │       ├── ModelSelector.tsx       # New model selection UI
│   │       └── index.ts               # Export ModelSelector
│   └── services/
│       └── puterAI.ts                 # Puter.js service wrapper
```

### How It Works

#### 1. Puter.js Service (`puterAI.ts`)
```typescript
// Check if Puter.js is available
puterAI.isAvailable()

// Generate code
const response = await puterAI.generateCode(
  "Create a todo app",
  "claude-sonnet-4-5"
);

// Stream code generation
for await (const chunk of puterAI.streamCode(prompt, model)) {
  // Handle streaming response
}

// Build prompts with context
const prompt = puterAI.buildFullAppPrompt(
  "Create a portfolio", 
  { noColors: ['purple'] }
);
```

#### 2. Model Selector Component
- Displays all available Claude models
- Shows speed and cost indicators
- Compact mode for toolbars
- Full mode for settings pages
- Highlights recommended model (Sonnet 4.5)

#### 3. Enhanced Editor Page
Combines three key areas:
```
┌─────────────┬──────────────┬──────────────┐
│   Chat      │   Monaco     │    Preview   │
│  Sidebar    │   Editor     │    (iframe)  │
│             │              │              │
│ - Messages  │ - Files      │ - Live       │
│ - Input     │ - Tabs       │ - Responsive │
│ - Model     │ - Code       │ - Errors     │
└─────────────┴──────────────┴──────────────┘
```

## Usage Examples

### Example 1: Simple Todo App
```
User: "Make me a todo app"
AI: Generates App.tsx with todo functionality
Preview: Shows working todo app
```

### Example 2: Portfolio with Preferences
```
User: "Create a portfolio website"
User: "Do not use purple color and no shadcn"
AI: Generates portfolio with specified constraints
Preview: Shows custom-styled portfolio
```

### Example 3: Multi-Component App
```
User: "Build a dashboard with sidebar and charts"
AI: Generates:
  - src/App.tsx (main app)
  - src/components/Sidebar.tsx
  - src/components/Chart.tsx
  - src/components/Dashboard.tsx
Preview: Shows complete dashboard
```

## Configuration

### Default Model
Set in `puterAI.ts`:
```typescript
private defaultModel: ClaudeModel = 'claude-sonnet-4-5';
```

### Prompt Engineering
Customize prompts in `puterAI.ts`:
```typescript
buildFullAppPrompt(description, preferences)
buildReactPrompt(description, additionalContext)
```

### Color Constraints
Prevent specific colors:
```typescript
const prompt = puterAI.buildFullAppPrompt(
  "Create app",
  { noColors: ['purple', 'pink'] }
);
```

### Framework Constraints
Avoid specific frameworks:
```typescript
const prompt = puterAI.buildFullAppPrompt(
  "Create app",
  { framework: 'shadcn' }
);
```

## Advantages Over Gemini API

| Feature | Puter.js (Claude) | Gemini API |
|---------|-------------------|------------|
| **API Key** | ❌ Not Required | ✅ Required |
| **Cost** | 🆓 Free (User-Pays) | 💰 Developer Pays |
| **Usage Limits** | ♾️ Unlimited | ⚠️ Quota Limits |
| **Setup** | 📦 Single script tag | 🔧 Backend + API Config |
| **Models** | 5 Claude Models | Gemini Pro |
| **Privacy** | 🔒 Client-side | 🌐 Server-side |

## Troubleshooting

### Puter.js Not Loading
```typescript
// Check in browser console
if (window.puter?.ai?.chat) {
  console.log('✅ Puter.js loaded');
} else {
  console.error('❌ Puter.js not loaded');
}
```

### Model Not Responding
1. Check browser console for errors
2. Verify Puter.js script loaded in index.html
3. Try refreshing the page
4. Switch to a different Claude model

### Code Not Generating
1. Ensure message is not empty
2. Check if AI is still generating (isGenerating state)
3. Look for errors in chat messages
4. Verify Puter.js availability

## Future Enhancements

- [ ] Save/Load chat history
- [ ] Export generated code as ZIP
- [ ] Deploy directly to Vercel/Netlify
- [ ] Multiple chat sessions
- [ ] Code diff viewer
- [ ] Collaborative editing
- [ ] Custom prompt templates
- [ ] Model performance analytics

## Migration from Gemini

The Puter.js integration **replaces** the Gemini API for frontend code generation. The backend Gemini service is still available for:
- Server-side generation
- API endpoint generation
- Database schema generation

To use the old editor with Gemini, navigate to `/editor-old`.

## Resources

- [Puter.js Documentation](https://js.puter.com)
- [Claude API Documentation](https://www.anthropic.com/claude)
- [Puter User-Pays Model](https://puter.com/blog/user-pays-model)

---

**✨ Built with Puter.js - Free, Unlimited Claude AI**
