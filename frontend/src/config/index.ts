// Environment Configuration
export const config = {
  API_BASE_URL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api',
  WEBSOCKET_URL: import.meta.env.VITE_WEBSOCKET_URL || 'http://localhost:3000',
  SUPABASE_URL: import.meta.env.VITE_SUPABASE_URL || '',
  SUPABASE_ANON_KEY: import.meta.env.VITE_SUPABASE_ANON_KEY || '',
  
  // Voice Configuration
  VOICE: {
    SAMPLE_RATE: 24000,
    CHANNELS: 1,
    BIT_DEPTH: 16,
    MAX_DURATION: 300, // 5 minutes
    CHUNK_SIZE: 4096,
    DEFAULT_VOICE: 'alloy',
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
  MEMORY_EXPORT: true,
  N8N_INTEGRATION: true,
  PWA: true,
  MOBILE_APP: true
}