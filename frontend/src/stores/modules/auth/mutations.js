// Mutations for direct state changes
export default function useAuthMutations(state) {
  const setUser = (userData) => {
    state.user.value = userData
  }
  
  const setAuthenticationStatus = (isAuthenticated) => {
    state.isAuthenticated.value = isAuthenticated
  }
  
  const setLoading = (loading) => {
    state.loading.value = loading
  }
  
  const setError = (error) => {
    state.error.value = error
  }
  
  const clearError = () => {
    state.error.value = null
  }
  
  const setSessionId = (sessionId) => {
    state.sessionId.value = sessionId
  }
  
  const updateUserPreferences = (preferences) => {
    state.preferences.value = { ...state.preferences.value, ...preferences }
  }
  
  const setUserPreference = (key, value) => {
    state.preferences.value[key] = value
  }
  
  const resetUserPreferences = () => {
    state.preferences.value = {
      voice: 'nova',
      language: 'en',
      theme: 'neon-dark',
      continuousListening: false,
      voiceSensitivity: 50
    }
  }
  
  const setSessionData = (sessionData) => {
    state.sessionData.value = sessionData
  }
  
  const addConversationToHistory = (conversation) => {
    if (!state.sessionData.value.conversationHistory) {
      state.sessionData.value.conversationHistory = []
    }
    state.sessionData.value.conversationHistory.push({
      id: Date.now() + Math.random(),
      timestamp: new Date().toISOString(),
      ...conversation
    })
  }
  
  const addMemoryToSession = (memory) => {
    if (!state.sessionData.value.userMemories) {
      state.sessionData.value.userMemories = []
    }
    state.sessionData.value.userMemories.push({
      id: Date.now() + Math.random(),
      timestamp: new Date().toISOString(),
      ...memory
    })
  }
  
  const updateLastActivity = () => {
    if (state.sessionData.value) {
      state.sessionData.value.lastActivity = new Date().toISOString()
    }
  }
  
  const clearSessionData = () => {
    state.sessionData.value = {
      conversationHistory: [],
      userMemories: [],
      lastActivity: null,
      sessionStartTime: null
    }
  }
  
  const resetAuthState = () => {
    state.user.value = null
    state.isAuthenticated.value = false
    state.loading.value = false
    state.error.value = null
    state.sessionId.value = null
    clearSessionData()
    resetUserPreferences()
  }

  return {
    setUser,
    setAuthenticationStatus,
    setLoading,
    setError,
    clearError,
    setSessionId,
    updateUserPreferences,
    setUserPreference,
    resetUserPreferences,
    setSessionData,
    addConversationToHistory,
    addMemoryToSession,
    updateLastActivity,
    clearSessionData,
    resetAuthState
  }
}