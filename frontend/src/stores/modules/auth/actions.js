import { config, n8nWorkflows, features } from '../../../config'

export default function useAuthActions(state) {
  const generateSessionId = () => {
    return `session_${Date.now()}_${Math.random().toString(36).substring(2)}`
  }

  const createGuestSession = async () => {
    try {
      state.loading.value = true
      state.error.value = null
      
      const guestId = generateSessionId()
      state.sessionId.value = guestId
      
      state.user.value = {
        id: guestId,
        type: 'guest',
        name: 'Guest User',
        email: null,
        avatar: null,
        createdAt: new Date().toISOString()
      }
      
      state.isAuthenticated.value = true
      
      // Initialize session data
      state.sessionData.value = {
        conversationHistory: [],
        userMemories: [],
        lastActivity: new Date().toISOString(),
        sessionStartTime: new Date().toISOString()
      }
      
      // Send session info to N8N for tracking (only if enabled)
      if (features.N8N_INTEGRATION) {
        await sendToN8N(n8nWorkflows.USER_MANAGEMENT, {
          action: 'create_guest_session',
          sessionId: guestId,
          timestamp: new Date().toISOString(),
          userAgent: navigator.userAgent
        })
      }
      
      console.log('Guest session created:', guestId)
      return state.user.value
      
    } catch (err) {
      state.error.value = err.message
      console.error('Error creating guest session:', err)
      throw err
    } finally {
      state.loading.value = false
    }
  }

  const updatePreferences = async (newPreferences) => {
    try {
      state.preferences.value = { ...state.preferences.value, ...newPreferences }
      
      // Send preferences to N8N for persistence (only if enabled)
      if (features.N8N_INTEGRATION && state.user.value) {
        await sendToN8N(n8nWorkflows.USER_MANAGEMENT, {
          action: 'update_preferences',
          userId: state.user.value.id,
          preferences: state.preferences.value,
          timestamp: new Date().toISOString()
        })
      }
      
      console.log('Preferences updated:', state.preferences.value)
    } catch (err) {
      state.error.value = err.message
      console.error('Error updating preferences:', err)
      throw err
    }
  }

  const logout = async () => {
    try {
      if (features.N8N_INTEGRATION && state.user.value) {
        await sendToN8N(n8nWorkflows.USER_MANAGEMENT, {
          action: 'end_session',
          sessionId: state.sessionId.value,
          userId: state.user.value.id,
          timestamp: new Date().toISOString()
        })
      }
      
      state.user.value = null
      state.isAuthenticated.value = false
      state.sessionId.value = null
      state.error.value = null
      state.sessionData.value = {
        conversationHistory: [],
        userMemories: [],
        lastActivity: null,
        sessionStartTime: null
      }
      
      console.log('User logged out')
    } catch (err) {
      console.error('Error during logout:', err)
    }
  }

  const sendToN8N = async (workflow, data) => {
    // Skip if N8N integration is disabled
    if (!features.N8N_INTEGRATION) {
      console.log('N8N integration disabled, skipping webhook call:', workflow, data)
      return { success: true, skipped: true }
    }
    
    try {
      const response = await fetch(`${config.N8N_WEBHOOK_URL}/${workflow}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data)
      })
      
      if (!response.ok) {
        throw new Error(`N8N request failed: ${response.status}`)
      }
      
      return await response.json()
    } catch (err) {
      console.error('N8N request error:', err)
      // Don't throw error for N8N failures, just log them
      return { success: false, error: err.message }
    }
  }

  const initializeSession = async () => {
    try {
      // For now, just create a guest session
      // Later this can be extended to check for existing sessions
      if (!state.isAuthenticated.value) {
        await createGuestSession()
      }
    } catch (err) {
      console.error('Error initializing session:', err)
    }
  }

  const exportUserData = async () => {
    try {
      if (!state.user.value) {
        throw new Error('No user session active')
      }
      
      // If N8N integration is disabled, return local session data
      if (!features.N8N_INTEGRATION) {
        return {
          success: true,
          data: {
            user: state.user.value,
            session: state.sessionData.value,
            preferences: state.preferences.value,
            exportTime: new Date().toISOString()
          }
        }
      }
      
      const response = await sendToN8N(n8nWorkflows.MEMORY_EXTRACTION, {
        action: 'export_user_data',
        userId: state.user.value.id,
        sessionId: state.sessionId.value,
        timestamp: new Date().toISOString()
      })
      
      return response
    } catch (err) {
      state.error.value = err.message
      console.error('Error exporting user data:', err)
      throw err
    }
  }

  const updateSessionActivity = (activityData) => {
    if (state.sessionData.value) {
      state.sessionData.value.lastActivity = new Date().toISOString()
      
      // Add to conversation history if it's a conversation activity
      if (activityData.type === 'conversation') {
        state.sessionData.value.conversationHistory.push({
          id: Date.now() + Math.random(),
          timestamp: new Date().toISOString(),
          ...activityData
        })
      }
      
      // Add to user memories if it's a memory activity
      if (activityData.type === 'memory') {
        state.sessionData.value.userMemories.push({
          id: Date.now() + Math.random(),
          timestamp: new Date().toISOString(),
          ...activityData
        })
      }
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

  return {
    generateSessionId,
    createGuestSession,
    updatePreferences,
    logout,
    sendToN8N,
    initializeSession,
    exportUserData,
    updateSessionActivity,
    clearSessionData
  }
}