import { computed } from 'vue'

export default function useMainGetters(state) {
  const connectionStatus = computed(() => {
    if (!state.isConnected.value) return 'disconnected'
    if (state.isProcessing.value) return 'processing'
    if (state.aiSpeaking.value) return 'speaking'
    if (state.isListening.value) return 'listening'
    if (state.continuousListening.value) return 'ready'
    return 'idle'
  })
  
  const canRecord = computed(() => {
    return state.isConnected.value && !state.isProcessing.value && !state.aiSpeaking.value
  })
  
  const isActive = computed(() => {
    return state.isRecording.value || state.isProcessing.value || state.aiSpeaking.value
  })
  
  const allMessages = computed(() => {
    return [...state.voiceMessages.value, ...state.textMessages.value]
      .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp))
  })
  
  const latestMessage = computed(() => {
    const messages = allMessages.value
    return messages.length > 0 ? messages[messages.length - 1] : null
  })
  
  const currentSession = computed(() => {
    return {
      voiceMessages: state.voiceMessages.value.length,
      textMessages: state.textMessages.value.length,
      totalMessages: allMessages.value.length,
      isConnected: state.isConnected.value,
      status: connectionStatus.value
    }
  })
  
  return {
    connectionStatus,
    canRecord,
    isActive,
    allMessages,
    latestMessage,
    currentSession
  }
}