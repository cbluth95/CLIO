import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export const useAudioStore = defineStore('audio', () => {
  // ===== STATE =====
  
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
  
  // ===== GETTERS =====
  
  const isAudioContextActive = computed(() => {
    return audioContext.value && audioContext.value.state === 'running'
  })
  
  const hasMediaAccess = computed(() => {
    return !!mediaStream.value
  })
  
  const audioLevelPercentage = computed(() => {
    return Math.max(0, ((currentAudioLevel.value + 100) / 100) * 100)
  })
  
  const voiceThreshold = computed(() => {
    return -50 + (voiceSensitivity.value / 100) * 30
  })
  
  const isVoiceDetected = computed(() => {
    return currentAudioLevel.value > voiceThreshold.value
  })
  
  // ===== ACTIONS =====
  
  const requestMicrophoneAccess = async (constraints = {
    audio: {
      echoCancellation: true,
      noiseSuppression: true,
      sampleRate: 44100,
    }
  }) => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia(constraints)
      mediaStream.value = stream
      console.log('Microphone access granted')
      return stream
    } catch (error) {
      console.error('Error accessing microphone:', error)
      throw new Error(`Microphone access denied: ${error.message}`)
    }
  }
  
  const createAudioContext = () => {
    if (audioContext.value) {
      audioContext.value.close()
    }
    
    audioContext.value = new (window.AudioContext || window.webkitAudioContext)()
    return audioContext.value
  }
  
  const setupAnalyser = (stream) => {
    if (!audioContext.value) {
      createAudioContext()
    }
    
    analyser.value = audioContext.value.createAnalyser()
    const source = audioContext.value.createMediaStreamSource(stream)
    
    analyser.value.fftSize = 256
    analyser.value.smoothingTimeConstant = 0.8
    source.connect(analyser.value)
    
    return analyser.value
  }
  
  const startAudioAnalysis = (onVoiceDetected, onSilenceDetected) => {
    if (!analyser.value) {
      throw new Error('Analyser not set up')
    }
    
    const dataArray = new Uint8Array(analyser.value.frequencyBinCount)
    let isCurrentlyRecording = false
    let silenceStart = null

    const analyzeAudio = () => {
      if (!analyser.value || !audioContext.value) {
        if (animationFrameId.value) {
          cancelAnimationFrame(animationFrameId.value)
          animationFrameId.value = null
        }
        return
      }

      try {
        analyser.value.getByteFrequencyData(dataArray)

        let sum = 0
        for (let i = 0; i < dataArray.length; i++) {
          sum += dataArray[i] * dataArray[i]
        }
        const rms = Math.sqrt(sum / dataArray.length)
        const db = 20 * Math.log10(rms / 255)

        currentAudioLevel.value = isFinite(db) ? db : -100
        audioLevel.value = audioLevelPercentage.value

        const voiceDetected = isVoiceDetected.value

        if (voiceDetected && !isCurrentlyRecording) {
          console.log('Voice detected, level:', currentAudioLevel.value)
          onVoiceDetected?.()
          isCurrentlyRecording = true
          silenceStart = null
        } else if (!voiceDetected && isCurrentlyRecording) {
          if (!silenceStart) {
            silenceStart = Date.now()
          } else if (Date.now() - silenceStart > 1500) {
            console.log('Silence detected')
            onSilenceDetected?.()
            isCurrentlyRecording = false
            silenceStart = null
          }
        } else if (voiceDetected && isCurrentlyRecording) {
          silenceStart = null
        }
      } catch (error) {
        console.error('Error in audio analysis:', error)
      }

      animationFrameId.value = requestAnimationFrame(analyzeAudio)
    }

    animationFrameId.value = requestAnimationFrame(analyzeAudio)
    console.log('Audio analysis started')
  }
  
  const stopAudioAnalysis = () => {
    if (animationFrameId.value) {
      cancelAnimationFrame(animationFrameId.value)
      animationFrameId.value = null
      console.log('Audio analysis stopped')
    }
  }
  
  const createRecorder = (stream, options = {}) => {
    try {
      const defaultOptions = {
        mimeType: 'audio/webm;codecs=opus'
      }
      
      const recorder = new MediaRecorder(stream, { ...defaultOptions, ...options })
      audioChunks.value = []
      speechStartTime.value = Date.now()
      
      return recorder
    } catch (error) {
      console.error('Error creating recorder:', error)
      throw error
    }
  }
  
  const startRecording = (stream, onDataAvailable, onStop, onError) => {
    try {
      if (continuousRecorder.value) {
        stopRecording()
      }
      
      continuousRecorder.value = createRecorder(stream)
      
      continuousRecorder.value.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunks.value.push(event.data)
          onDataAvailable?.(event)
        }
      }

      continuousRecorder.value.onstop = () => {
        const recordingDuration = Date.now() - speechStartTime.value
        console.log('Recording duration:', recordingDuration + 'ms')
        
        if (recordingDuration >= minSpeechDuration.value && audioChunks.value.length > 0) {
          const audioBlob = new Blob(audioChunks.value, { type: 'audio/webm' })
          onStop?.(audioBlob, recordingDuration)
        } else {
          console.log('Recording too short or no data, discarding')
        }
      }

      continuousRecorder.value.onerror = (event) => {
        console.error('MediaRecorder error:', event.error)
        onError?.(event.error)
      }

      continuousRecorder.value.start(100)
      console.log('Recording started')
      
    } catch (error) {
      console.error('Error starting recording:', error)
      onError?.(error)
    }
  }
  
  const stopRecording = () => {
    if (continuousRecorder.value && continuousRecorder.value.state === 'recording') {
      try {
        continuousRecorder.value.stop()
        console.log('Recording stopped')
      } catch (error) {
        console.error('Error stopping recording:', error)
      }
    }
  }
  
  const resumeAudioContext = async () => {
    if (audioContext.value && audioContext.value.state === 'suspended') {
      try {
        await audioContext.value.resume()
        console.log('Audio context resumed')
        return true
      } catch (error) {
        console.error('Error resuming audio context:', error)
        return false
      }
    }
    return true
  }
  
  const stopMediaStream = () => {
    if (mediaStream.value) {
      mediaStream.value.getTracks().forEach((track) => {
        track.stop()
        console.log('Stopped media track')
      })
      mediaStream.value = null
    }
  }
  
  const closeAudioContext = () => {
    if (audioContext.value) {
      audioContext.value.close()
      audioContext.value = null
      console.log('Audio context closed')
    }
  }
  
  const clearTimers = () => {
    if (voiceActivityTimer.value) {
      clearTimeout(voiceActivityTimer.value)
      voiceActivityTimer.value = null
    }
    
    if (recordingTimer.value) {
      clearTimeout(recordingTimer.value)
      recordingTimer.value = null
    }
    
    stopAudioAnalysis()
  }
  
  const updateSettings = (settings) => {
    if (settings.voice !== undefined) {
      selectedVoice.value = settings.voice
    }
    if (settings.sensitivity !== undefined) {
      voiceSensitivity.value = settings.sensitivity
    }
    if (settings.minDuration !== undefined) {
      minSpeechDuration.value = settings.minDuration
    }
  }
  
  const cleanup = () => {
    stopRecording()
    clearTimers()
    stopMediaStream()
    closeAudioContext()
    
    // Reset state
    audioChunks.value = []
    audioLevel.value = 0
    currentAudioLevel.value = -100
    
    console.log('Audio store cleaned up')
  }

  return {
    // State
    mediaStream,
    audioLevel,
    currentAudioLevel,
    voiceSensitivity,
    minSpeechDuration,
    selectedVoice,
    voiceOptions,
    
    // Getters
    isAudioContextActive,
    hasMediaAccess,
    audioLevelPercentage,
    voiceThreshold,
    isVoiceDetected,
    
    // Actions
    requestMicrophoneAccess,
    createAudioContext,
    setupAnalyser,
    startAudioAnalysis,
    stopAudioAnalysis,
    startRecording,
    stopRecording,
    resumeAudioContext,
    stopMediaStream,
    closeAudioContext,
    clearTimers,
    updateSettings,
    cleanup
  }
})