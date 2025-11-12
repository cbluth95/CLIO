// Environment Configuration
export const config = {
  API_BASE_URL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api',
  WEBSOCKET_URL: import.meta.env.VITE_WEBSOCKET_URL || 'http://localhost:3000',
  
  // N8N Integration
  N8N_WEBHOOK_URL: import.meta.env.VITE_N8N_WEBHOOK_URL || 'http://localhost:5678/webhook',
  N8N_API_URL: import.meta.env.VITE_N8N_API_URL || 'http://localhost:5678/api/v1',
  
  // Voice Configuration
  VOICE: {
    SAMPLE_RATE: 24000,
    CHANNELS: 1,
    BIT_DEPTH: 16,
    MAX_DURATION: 300, // 5 minutes
    CHUNK_SIZE: 4096,
    DEFAULT_VOICE: 'nova', // Friday-like voice
    SUPPORTED_FORMATS: ['webm', 'mp3', 'wav']
  },
  
  // Chat Configuration
  CHAT: {
    MAX_MESSAGE_LENGTH: 4000,
    TYPING_INDICATOR_DELAY: 1000,
    RECONNECT_ATTEMPTS: 3,
    RECONNECT_DELAY: 2000
  }
}

// Feature Flags
export const features = {
  VOICE_CHAT: true,
  TEXT_CHAT: true,
  MEMORY_EXPORT: false,
  N8N_INTEGRATION: false,  // Disabled for now
  PWA: false,
  MOBILE_APP: false
}

// N8N Workflow Configuration
export const n8nWorkflows = {
  CONVERSATION_PROCESSING: 'conversation-processor',
  MEMORY_EXTRACTION: 'memory-extractor',
  KNOWLEDGE_INDEXING: 'knowledge-indexer',
  USER_MANAGEMENT: 'user-manager',
  VOICE_TRANSCRIPTION: 'voice-transcriber'
}