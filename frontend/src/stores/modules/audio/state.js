import { ref } from 'vue'

export default function useAudioState() {
  // Audio contexts and streams
  const mediaStream = ref(null)
  const audioContext = ref(null)
  const analyser = ref(null)
  const continuousRecorder = ref(null)
  const mediaRecorder = ref(null)
  
  // Recording state
  const audioChunks = ref([])
  const speechStartTime = ref(null)
  const voiceActivityTimer = ref(null)
  const animationFrameId = ref(null)
  const recordingTimer = ref(null)
  
  // Audio levels
  const audioLevel = ref(0)
  const currentAudioLevel = ref(-100)
  const voiceSensitivity = ref(50)
  const minSpeechDuration = ref(1000)
  
  // Audio settings
  const selectedVoice = ref('nova')
  const voiceOptions = ref([
    { value: 'alloy', label: 'Alloy (Neutral)' },
    { value: 'echo', label: 'Echo (Deep)' },
    { value: 'fable', label: 'Fable (Expressive)' },
    { value: 'onyx', label: 'Onyx (Deep)' },
    { value: 'nova', label: 'Nova (Friday-like)' },
    { value: 'shimmer', label: 'Shimmer (Bright)' }
  ])

  return {
    // Audio contexts
    mediaStream,
    audioContext,
    analyser,
    continuousRecorder,
    mediaRecorder,
    
    // Recording state
    audioChunks,
    speechStartTime,
    voiceActivityTimer,
    animationFrameId,
    recordingTimer,
    
    // Audio levels
    audioLevel,
    currentAudioLevel,
    voiceSensitivity,
    minSpeechDuration,
    
    // Settings
    selectedVoice,
    voiceOptions
  }
}