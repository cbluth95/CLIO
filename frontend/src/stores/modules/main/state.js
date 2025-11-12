import { ref } from 'vue'

export default function useMainState() {
  // Connection state
  const socket = ref(null)
  const isConnected = ref(false)
  const connectionError = ref(null)
  
  // Voice settings
  const continuousListening = ref(false)
  
  // Recording state
  const isRecording = ref(false)
  const isListening = ref(false)
  const isProcessing = ref(false)
  const aiSpeaking = ref(false)
  const waitingForUser = ref(true)
  
  // UI state
  const currentTranscription = ref('')
  const currentAiMessage = ref('')
  const showSettings = ref(false)
  
  // Messages history
  const voiceMessages = ref([])
  const textMessages = ref([])
  
  return {
    // Connection
    socket,
    isConnected,
    connectionError,
    
    // Voice settings
    continuousListening,
    
    // Recording state
    isRecording,
    isListening,
    isProcessing,
    aiSpeaking,
    waitingForUser,
    
    // UI state
    currentTranscription,
    currentAiMessage,
    showSettings,
    
    // Messages
    voiceMessages,
    textMessages
  }
}