import { computed } from 'vue'

export default function useAudioGetters(state) {
  const isAudioContextActive = computed(() => {
    return state.audioContext.value && state.audioContext.value.state === 'running'
  })
  
  const hasMediaAccess = computed(() => {
    return !!state.mediaStream.value
  })
  
  const audioLevelPercentage = computed(() => {
    return Math.max(0, ((state.currentAudioLevel.value + 100) / 100) * 100)
  })
  
  const voiceThreshold = computed(() => {
    return -50 + (state.voiceSensitivity.value / 100) * 30
  })
  
  const isVoiceDetected = computed(() => {
    return state.currentAudioLevel.value > voiceThreshold.value
  })
  
  const isRecording = computed(() => {
    return state.continuousRecorder.value && 
           state.continuousRecorder.value.state === 'recording'
  })
  
  const audioContextState = computed(() => {
    if (!state.audioContext.value) return 'none'
    return state.audioContext.value.state
  })
  
  const currentVoiceSettings = computed(() => {
    return {
      voice: state.selectedVoice.value,
      sensitivity: state.voiceSensitivity.value,
      minDuration: state.minSpeechDuration.value,
      threshold: voiceThreshold.value
    }
  })
  
  const mediaStreamStatus = computed(() => {
    if (!state.mediaStream.value) return 'none'
    
    const audioTracks = state.mediaStream.value.getAudioTracks()
    if (audioTracks.length === 0) return 'no-audio'
    
    const activeTrack = audioTracks[0]
    return {
      enabled: activeTrack.enabled,
      readyState: activeTrack.readyState,
      label: activeTrack.label,
      settings: activeTrack.getSettings()
    }
  })

  return {
    isAudioContextActive,
    hasMediaAccess,
    audioLevelPercentage,
    voiceThreshold,
    isVoiceDetected,
    isRecording,
    audioContextState,
    currentVoiceSettings,
    mediaStreamStatus
  }
}