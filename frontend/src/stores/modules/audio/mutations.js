// Mutations for direct state changes
export default function useAudioMutations(state) {
  const setMediaStream = (stream) => {
    state.mediaStream.value = stream
  }
  
  const setAudioContext = (context) => {
    state.audioContext.value = context
  }
  
  const setAnalyser = (analyser) => {
    state.analyser.value = analyser
  }
  
  const setContinuousRecorder = (recorder) => {
    state.continuousRecorder.value = recorder
  }
  
  const setMediaRecorder = (recorder) => {
    state.mediaRecorder.value = recorder
  }
  
  const setAudioLevel = (level) => {
    state.audioLevel.value = level
  }
  
  const setCurrentAudioLevel = (level) => {
    state.currentAudioLevel.value = level
  }
  
  const setVoiceSensitivity = (sensitivity) => {
    state.voiceSensitivity.value = Math.max(0, Math.min(100, sensitivity))
  }
  
  const setMinSpeechDuration = (duration) => {
    state.minSpeechDuration.value = Math.max(100, duration)
  }
  
  const setSelectedVoice = (voice) => {
    const validVoices = state.voiceOptions.value.map(v => v.value)
    if (validVoices.includes(voice)) {
      state.selectedVoice.value = voice
    }
  }
  
  const addAudioChunk = (chunk) => {
    state.audioChunks.value.push(chunk)
  }
  
  const clearAudioChunks = () => {
    state.audioChunks.value = []
  }
  
  const setSpeechStartTime = (time) => {
    state.speechStartTime.value = time
  }
  
  const setVoiceActivityTimer = (timer) => {
    if (state.voiceActivityTimer.value) {
      clearTimeout(state.voiceActivityTimer.value)
    }
    state.voiceActivityTimer.value = timer
  }
  
  const setAnimationFrameId = (id) => {
    if (state.animationFrameId.value) {
      cancelAnimationFrame(state.animationFrameId.value)
    }
    state.animationFrameId.value = id
  }
  
  const setRecordingTimer = (timer) => {
    if (state.recordingTimer.value) {
      clearTimeout(state.recordingTimer.value)
    }
    state.recordingTimer.value = timer
  }
  
  const updateVoiceOptions = (options) => {
    if (Array.isArray(options)) {
      state.voiceOptions.value = options
    }
  }
  
  const resetAudioState = () => {
    // Clear timers and frames
    if (state.voiceActivityTimer.value) {
      clearTimeout(state.voiceActivityTimer.value)
      state.voiceActivityTimer.value = null
    }
    
    if (state.recordingTimer.value) {
      clearTimeout(state.recordingTimer.value)
      state.recordingTimer.value = null
    }
    
    if (state.animationFrameId.value) {
      cancelAnimationFrame(state.animationFrameId.value)
      state.animationFrameId.value = null
    }
    
    // Reset state
    state.audioChunks.value = []
    state.audioLevel.value = 0
    state.currentAudioLevel.value = -100
    state.speechStartTime.value = null
    
    // Don't reset user preferences
  }
  
  const resetAllAudioState = () => {
    resetAudioState()
    
    // Also reset preferences
    state.voiceSensitivity.value = 50
    state.minSpeechDuration.value = 1000
    state.selectedVoice.value = 'nova'
  }

  return {
    setMediaStream,
    setAudioContext,
    setAnalyser,
    setContinuousRecorder,
    setMediaRecorder,
    setAudioLevel,
    setCurrentAudioLevel,
    setVoiceSensitivity,
    setMinSpeechDuration,
    setSelectedVoice,
    addAudioChunk,
    clearAudioChunks,
    setSpeechStartTime,
    setVoiceActivityTimer,
    setAnimationFrameId,
    setRecordingTimer,
    updateVoiceOptions,
    resetAudioState,
    resetAllAudioState
  }
}