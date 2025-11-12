import { ref } from 'vue'

export default function useAuthState() {
  // User state
  const user = ref(null)
  const isAuthenticated = ref(false)
  const loading = ref(false)
  const error = ref(null)
  const sessionId = ref(null)
  
  // User preferences
  const preferences = ref({
    voice: 'nova',
    language: 'en',
    theme: 'neon-dark',
    continuousListening: false,
    voiceSensitivity: 50
  })
  
  // Session state
  const sessionData = ref({
    conversationHistory: [],
    userMemories: [],
    lastActivity: null,
    sessionStartTime: null
  })

  return {
    user,
    isAuthenticated,
    loading,
    error,
    sessionId,
    preferences,
    sessionData
  }
}