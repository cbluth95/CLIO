// Mutations for direct state changes
// Note: In Pinia with Composition API, mutations are typically handled directly
// through reactive refs, but this file provides structured mutation functions
// for more complex state updates that need validation or side effects

export default function useMainMutations(state) {
  const setConnectionState = (isConnected, error = null) => {
    state.isConnected.value = isConnected
    state.connectionError.value = error
  }
  
  const setRecordingState = (isRecording) => {
    state.isRecording.value = isRecording
  }
  
  const setListeningState = (isListening) => {
    state.isListening.value = isListening
  }
  
  const setProcessingState = (isProcessing) => {
    state.isProcessing.value = isProcessing
  }
  
  const setAiSpeakingState = (aiSpeaking) => {
    state.aiSpeaking.value = aiSpeaking
  }
  
  const setContinuousListening = (enabled) => {
    state.continuousListening.value = enabled
  }
  
  const setCurrentTranscription = (transcription) => {
    state.currentTranscription.value = transcription
  }
  
  const setCurrentAiMessage = (message) => {
    state.currentAiMessage.value = message
  }
  
  const setWaitingForUser = (waiting) => {
    state.waitingForUser.value = waiting
  }
  
  const setShowSettings = (show) => {
    state.showSettings.value = show
  }
  
  const addVoiceMessage = (message) => {
    const messageWithMeta = {
      id: Date.now() + Math.random(),
      timestamp: new Date(),
      ...message
    }
    state.voiceMessages.value.push(messageWithMeta)
  }
  
  const addTextMessage = (message) => {
    const messageWithMeta = {
      id: Date.now() + Math.random(),
      timestamp: new Date(),
      ...message
    }
    state.textMessages.value.push(messageWithMeta)
  }
  
  const clearAllMessages = () => {
    state.voiceMessages.value = []
    state.textMessages.value = []
  }
  
  const removeMessage = (messageId, messageType) => {
    if (messageType === 'voice') {
      const index = state.voiceMessages.value.findIndex(msg => msg.id === messageId)
      if (index !== -1) {
        state.voiceMessages.value.splice(index, 1)
      }
    } else {
      const index = state.textMessages.value.findIndex(msg => msg.id === messageId)
      if (index !== -1) {
        state.textMessages.value.splice(index, 1)
      }
    }
  }
  
  const updateMessage = (messageId, messageType, updates) => {
    const messages = messageType === 'voice' ? state.voiceMessages.value : state.textMessages.value
    const index = messages.findIndex(msg => msg.id === messageId)
    if (index !== -1) {
      Object.assign(messages[index], updates)
    }
  }
  
  const resetAllStates = () => {
    state.isRecording.value = false
    state.isListening.value = false
    state.isProcessing.value = false
    state.aiSpeaking.value = false
    state.waitingForUser.value = true
    state.currentTranscription.value = ''
    state.currentAiMessage.value = ''
    state.showSettings.value = false
  }

  return {
    setConnectionState,
    setRecordingState,
    setListeningState,
    setProcessingState,
    setAiSpeakingState,
    setContinuousListening,
    setCurrentTranscription,
    setCurrentAiMessage,
    setWaitingForUser,
    setShowSettings,
    addVoiceMessage,
    addTextMessage,
    clearAllMessages,
    removeMessage,
    updateMessage,
    resetAllStates
  }
}