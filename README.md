# CLIO - Personalized AI Conversation System

A full-stack application featuring text and voice conversations with persistent memory and personalization.

## Architecture

### Frontend (Quasar/Vue)

- **Framework**: Quasar v2 with Vue 3 Composition API
- **Features**: PWA, native mobile/desktop deployment
- **Components**: Text chat, voice chat with WebRTC, user profile management
- **Deployment**: Web, iOS, Android, Windows, macOS, Linux

### Backend (Node.js/TypeScript)

- **API Server**: Express with WebSocket support for real-time voice
- **Vector DB**: Qdrant for semantic search and memory storage
- **Database**: Supabase (PostgreSQL) for structured data and auth
- **Integration**: N8N webhooks for conversation processing
- **Voice**: OpenAI Realtime API integration

## Features

### 🎯 Core Functionality

- ✅ Text conversations with context awareness
- 🎤 Real-time voice chat with transcription
- 🧠 Persistent user memory and knowledge extraction
- 📱 Cross-platform deployment (web, mobile, desktop)
- 🔄 N8N workflow integration for automated processing

### 🛡️ Security & Privacy

- 🔐 User authentication and authorization
- 🛠️ Memory consent and user control
- 📝 Audit logs and data export
- 🔒 Encryption at rest and in transit

## Quick Start

### Prerequisites

- Node.js 18+
- Supabase project with database
- Qdrant vector database
- N8N instance (optional)
- OpenAI API key

### Backend Setup

```bash
cd backend
npm install
cp .env.example .env
# Configure your environment variables
npm run dev
```

### Frontend Setup

```bash
cd frontend
npm install
quasar dev
```

## Project Structure

```
CLIO/
├── backend/           # Node.js API server
│   ├── src/
│   │   ├── routes/    # API endpoints
│   │   ├── services/  # Business logic
│   │   ├── websocket/ # Real-time voice handling
│   │   └── utils/     # Utilities
├── frontend/          # Quasar Vue app
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   └── stores/    # Pinia state management
└── docs/              # Documentation and N8N workflows
```

## Development Guidelines

- Use TypeScript for type safety
- Implement proper error handling and logging
- Follow RESTful API design principles
- Ensure secure authentication flows
- Optimize vector search performance
- Test voice features across devices
