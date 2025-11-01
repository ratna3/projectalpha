# AI Service - Phase 2.1 Implementation

## Overview

The AI Service module integrates Google's Gemini API to power MinimeAI's code generation capabilities. This implementation provides a flexible, extensible architecture that can support multiple AI providers in the future.

## Architecture

### Core Components

1. **Base AI Service** (`base.service.ts`)
   - Abstract class defining the interface for all AI providers
   - Common utilities for prompt sanitization and context building
   - Validation methods for AI responses

2. **Gemini Service** (`gemini.service.ts`)
   - Concrete implementation using Google's Generative AI SDK
   - Handles API calls to Gemini Pro model
   - Implements code generation, chat, and testing methods

3. **Prompt Templates** (`prompts/index.ts`)
   - Centralized prompt engineering for different generation types
   - 6 predefined templates:
     - React Component Generation
     - API Endpoint Generation
     - Database Schema Generation
     - TypeScript Types Generation
     - Full-Stack Feature Generation
     - TailwindCSS Styles Generation

4. **Response Parser** (`response.parser.ts`)
   - Extracts structured code from AI responses
   - Parses JSON and markdown code blocks
   - Extracts dependencies, instructions, and explanations

5. **Context Manager** (`context.manager.ts`)
   - Manages conversation history using Redis
   - Supports iterative refinement of code
   - Implements token limit management
   - 24-hour TTL for conversations

## API Endpoints

All endpoints require authentication via JWT token.

### 1. Generate Code
**POST** `/api/ai/generate`

Generate code based on structured request.

**Request Body:**
```json
{
  "type": "component|api_endpoint|database_schema|typescript_types|styles|full_stack",
  "description": "Detailed description of what to generate",
  "context": {
    "existingFiles": ["src/App.tsx", "src/main.tsx"],
    "dependencies": ["react", "express"],
    "techStack": ["React", "TypeScript", "TailwindCSS"]
  },
  "conversationId": "optional-conversation-id"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "files": [
      {
        "path": "src/components/Button.tsx",
        "content": "// Generated code",
        "language": "typescript",
        "description": "Reusable button component"
      }
    ],
    "dependencies": {
      "npm": ["clsx"],
      "types": ["@types/react"]
    },
    "instructions": [
      "Install dependencies: npm install clsx",
      "Import component in App.tsx"
    ],
    "explanation": "Implementation details..."
  }
}
```

### 2. Chat with AI
**POST** `/api/ai/chat`

Conversational interaction with AI assistant.

**Request Body:**
```json
{
  "message": "How do I create a user authentication system?",
  "conversationId": "optional-existing-id",
  "projectId": "project-id-if-new"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "message": "AI response...",
    "conversationId": "ctx_1234567890_abc123",
    "usage": {
      "promptTokens": 150,
      "completionTokens": 300,
      "totalTokens": 450
    }
  }
}
```

### 3. Create Conversation
**POST** `/api/ai/conversation`

Create a new conversation context.

**Request Body:**
```json
{
  "projectId": "proj_123",
  "metadata": {
    "techStack": ["React", "Express"],
    "generatedFiles": []
  }
}
```

### 4. Get Conversation
**GET** `/api/ai/conversation/:conversationId`

Retrieve conversation history and metadata.

### 5. Delete Conversation
**DELETE** `/api/ai/conversation/:conversationId`

Delete conversation context from Redis.

### 6. Test Connection
**GET** `/api/ai/test`

Test AI service connectivity.

## Environment Configuration

Required environment variables in `backend/.env`:

```env
# AI Provider Configuration
AI_PROVIDER=gemini
GEMINI_API_KEY=your-gemini-api-key-here
AI_MODEL=gemini-pro
```

## Usage Examples

### Example 1: Generate a React Component

```typescript
import axios from 'axios';

const response = await axios.post('/api/ai/generate', {
  type: 'component',
  description: 'Create a responsive navigation bar with logo, menu items, and a theme toggle button. Use TailwindCSS for styling.',
  context: {
    techStack: ['React', 'TypeScript', 'TailwindCSS'],
    existingFiles: ['src/App.tsx']
  }
}, {
  headers: { Authorization: `Bearer ${token}` }
});

console.log(response.data.data.files);
```

### Example 2: Chat Conversation

```typescript
// Start conversation
const chatResponse = await axios.post('/api/ai/chat', {
  message: 'I need to build a user dashboard',
  projectId: 'proj_123'
}, {
  headers: { Authorization: `Bearer ${token}` }
});

const conversationId = chatResponse.data.data.conversationId;

// Continue conversation
await axios.post('/api/ai/chat', {
  message: 'Add a table showing recent activity',
  conversationId
}, {
  headers: { Authorization: `Bearer ${token}` }
});
```

### Example 3: Full-Stack Feature

```typescript
const response = await axios.post('/api/ai/generate', {
  type: 'full_stack',
  description: 'Build a blog post system with CRUD operations, including frontend components, API endpoints, and database schema.',
  context: {
    techStack: ['React', 'Express', 'PostgreSQL', 'Prisma'],
    dependencies: ['react-query', 'zod']
  }
}, {
  headers: { Authorization: `Bearer ${token}` }
});

// Response includes:
// - Frontend components (React + TypeScript + TailwindCSS)
// - Backend API routes (Express + TypeScript)
// - Database schema (Prisma)
// - TypeScript types
// - Installation instructions
```

## Generation Types

### 1. Component Generation
Generates React components with:
- TypeScript type definitions
- TailwindCSS styling
- Proper prop interfaces
- Responsive design
- Accessibility features

### 2. API Endpoint Generation
Creates Express.js endpoints with:
- Route handlers
- Controller logic
- Request validation
- Error handling
- Prisma database queries

### 3. Database Schema Generation
Produces Prisma schemas with:
- Model definitions
- Relationships
- Indexes
- Constraints
- Migration commands

### 4. TypeScript Types Generation
Creates type definitions:
- Interfaces
- Types
- Enums
- Utility types
- JSDoc comments

### 5. Styles Generation
Generates TailwindCSS:
- Utility classes
- Responsive design
- Custom CSS when needed
- Dark mode support

### 6. Full-Stack Feature
Complete implementation including:
- All of the above combined
- Integration instructions
- Dependency management
- Setup steps

## Prompt Engineering

Each generation type uses a carefully crafted prompt template that:

1. **Sets Context**: Defines the AI's role as an expert developer
2. **Provides Requirements**: Passes user's description and context
3. **Gives Instructions**: Specifies best practices and conventions
4. **Defines Output Format**: Requests structured JSON response
5. **Ensures Quality**: Asks for production-ready code

Example prompt structure:
```
You are an expert [domain] developer.
Generate [artifact] based on requirements.

Requirements: {{description}}
Context: {{context}}

Instructions:
- Use best practices
- Follow conventions
- Include proper types
- Add comments

Output Format: JSON with files, dependencies, instructions
```

## Context Management

### Conversation Flow

1. User starts conversation with project ID
2. Context manager creates new conversation in Redis
3. Messages are added to context (user → assistant → user...)
4. Context is maintained for 24 hours
5. Token limits are enforced to prevent overflow

### Token Management

- Maximum 50 messages per conversation
- Automatic trimming when token limit approached
- System messages preserved during trimming
- Estimated 1 token ≈ 4 characters

## Error Handling

The AI service implements comprehensive error handling:

1. **API Errors**: Caught and wrapped with descriptive messages
2. **Validation Errors**: Request validation before AI calls
3. **Parse Errors**: Fallback parsing when JSON extraction fails
4. **Connection Errors**: Graceful handling of network issues
5. **Rate Limiting**: (To be implemented in Phase 2.2)

## Security

1. **API Key Protection**: Stored in environment variables, never committed
2. **Authentication**: All endpoints require valid JWT token
3. **Input Sanitization**: Prompts are sanitized before sending
4. **Output Validation**: AI responses validated before returning

## Future Enhancements

### Phase 2.2: Code Generation Engine
- Add code validation
- Implement syntax checking
- Build dependency resolver
- Add code testing

### Multi-Provider Support
- OpenAI GPT-4 integration
- Anthropic Claude integration
- Provider selection API
- Cost optimization

### Advanced Features
- Streaming responses
- Code refinement iterations
- Context persistence to database
- Usage analytics
- Rate limiting per user

## Testing

### Manual Testing

```bash
# Test AI connection
curl -X GET http://localhost:3000/api/ai/test \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"

# Test code generation
curl -X POST http://localhost:3000/api/ai/generate \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "type": "component",
    "description": "Create a simple button component"
  }'
```

### Integration Tests (TODO)
- Test each generation type
- Validate response structure
- Test context management
- Test error scenarios

## Performance Considerations

1. **Response Time**: Gemini typically responds in 2-10 seconds
2. **Caching**: Responses could be cached for identical requests
3. **Streaming**: Future implementation for better UX
4. **Parallelization**: Multiple generations in parallel

## Troubleshooting

### Common Issues

**Issue**: "Gemini API key is required but not configured"
- **Solution**: Add `GEMINI_API_KEY` to `backend/.env`

**Issue**: "Failed to generate response"
- **Solution**: Check API key validity and network connection

**Issue**: "Conversation not found"
- **Solution**: Conversation expired (24h TTL) or invalid ID

**Issue**: "Failed to parse response"
- **Solution**: AI returned unexpected format, check logs for details

## Resources

- [Google Generative AI Documentation](https://ai.google.dev/docs)
- [Gemini API Reference](https://ai.google.dev/api/rest)
- [Prompt Engineering Guide](https://www.promptingguide.ai/)

---

**Status**: ✅ Phase 2.1 Complete  
**Next Phase**: 2.2 Code Generation Engine (Validation, Testing, Dependency Resolution)
