import { computed } from 'vue'

export default function useAuthGetters(state) {
  const currentUser = computed(() => state.user.value)
  
  const userPreferences = computed(() => state.preferences.value)
  
  const isLoggedIn = computed(() => state.isAuthenticated.value && !!state.user.value)
  
  const isGuest = computed(() => {
    return state.user.value?.type === 'guest'
  })
  
  const hasActiveSession = computed(() => {
    return !!state.sessionId.value && !!state.user.value
  })
  
  const sessionInfo = computed(() => {
    if (!state.sessionData.value || !state.user.value) return null
    
    return {
      id: state.sessionId.value,
      user: state.user.value,
      startTime: state.sessionData.value.sessionStartTime,
      lastActivity: state.sessionData.value.lastActivity,
      conversationCount: state.sessionData.value.conversationHistory.length,
      memoryCount: state.sessionData.value.userMemories.length
    }
  })
  
  const userDisplayName = computed(() => {
    if (!state.user.value) return 'Anonymous'
    return state.user.value.name || state.user.value.email || 'User'
  })
  
  const userInitials = computed(() => {
    if (!state.user.value || !state.user.value.name) return 'GU'
    
    const names = state.user.value.name.split(' ')
    if (names.length === 1) {
      return names[0].substring(0, 2).toUpperCase()
    }
    return (names[0][0] + names[names.length - 1][0]).toUpperCase()
  })
  
  const isLoading = computed(() => state.loading.value)
  
  const authError = computed(() => state.error.value)

  return {
    currentUser,
    userPreferences,
    isLoggedIn,
    isGuest,
    hasActiveSession,
    sessionInfo,
    userDisplayName,
    userInitials,
    isLoading,
    authError
  }
}