export default function useAudioActions(state) {
  const requestMicrophoneAccess = async (constraints = {
    audio: {
      echoCancellation: true,
      noiseSuppression: true,
      sampleRate: 44100,
    }
  }) => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia(constraints)
      state.mediaStream.value = stream
      console.log('Microphone access granted')
      return stream
    } catch (error) {
      console.error('Error accessing microphone:', error)
      throw new Error(`Microphone access denied: ${error.message}`)
    }
  }
  
  const createAudioContext = () => {
    if (state.audioContext.value) {
      state.audioContext.value.close()
    }
    
    state.audioContext.value = new (window.AudioContext || window.webkitAudioContext)()
    return state.audioContext.value
  }
  
  const setupAnalyser = (stream) => {
    if (!state.audioContext.value) {
      createAudioContext()
    }
    
    state.analyser.value = state.audioContext.value.createAnalyser()
    const source = state.audioContext.value.createMediaStreamSource(stream)
    
    state.analyser.value.fftSize = 256
    state.analyser.value.smoothingTimeConstant = 0.8
    source.connect(state.analyser.value)
    
    return state.analyser.value
  }
  
  const startAudioAnalysis = (onVoiceDetected, onSilenceDetected) => {
    if (!state.analyser.value) {
      throw new Error('Analyser not set up')
    }
    
    const dataArray = new Uint8Array(state.analyser.value.frequencyBinCount)
    let isCurrentlyRecording = false
    let silenceStart = null

    const analyzeAudio = () => {
      if (!state.analyser.value || !state.audioContext.value) {
        if (state.animationFrameId.value) {
          cancelAnimationFrame(state.animationFrameId.value)
          state.animationFrameId.value = null
        }
        return
      }

      try {
        state.analyser.value.getByteFrequencyData(dataArray)

        let sum = 0
        for (let i = 0; i < dataArray.length; i++) {
          sum += dataArray[i] * dataArray[i]
        }
        const rms = Math.sqrt(sum / dataArray.length)
        const db = 20 * Math.log10(rms / 255)

        state.currentAudioLevel.value = isFinite(db) ? db : -100
        const audioLevelPercentage = Math.max(0, ((state.currentAudioLevel.value + 100) / 100) * 100)
        state.audioLevel.value = audioLevelPercentage

        // Debug audio levels every few seconds
        if (Math.random() < 0.01) { // ~1% chance per frame
          console.log(`Audio Debug: Level=${state.currentAudioLevel.value.toFixed(1)}dB, Percentage=${audioLevelPercentage.toFixed(1)}%, RMS=${rms.toFixed(1)}`)
        }

        const voiceThreshold = -50 + (state.voiceSensitivity.value / 100) * 30
        const voiceDetected = state.currentAudioLevel.value > voiceThreshold

        if (voiceDetected && !isCurrentlyRecording) {
          console.log('Voice detected, level:', state.currentAudioLevel.value)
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

      state.animationFrameId.value = requestAnimationFrame(analyzeAudio)
    }

    state.animationFrameId.value = requestAnimationFrame(analyzeAudio)
    console.log('Audio analysis started')
  }
  
  const stopAudioAnalysis = () => {
    if (state.animationFrameId.value) {
      cancelAnimationFrame(state.animationFrameId.value)
      state.animationFrameId.value = null
      console.log('Audio analysis stopped')
    }
  }
  
  const createRecorder = (stream, options = {}) => {
    try {
      const defaultOptions = {
        mimeType: 'audio/webm;codecs=opus'
      }
      
      const recorder = new MediaRecorder(stream, { ...defaultOptions, ...options })
      state.audioChunks.value = []
      state.speechStartTime.value = Date.now()
      
      return recorder
    } catch (error) {
      console.error('Error creating recorder:', error)
      throw error
    }
  }
  
  const startRecording = (stream, onDataAvailable, onStop, onError) => {
    try {
      if (state.continuousRecorder.value) {
        stopRecording()
      }
      
      state.continuousRecorder.value = createRecorder(stream)
      
      state.continuousRecorder.value.ondataavailable = (event) => {
        if (event.data.size > 0) {
          state.audioChunks.value.push(event.data)
          onDataAvailable?.(event)
        }
      }

      state.continuousRecorder.value.onstop = () => {
        const recordingDuration = Date.now() - state.speechStartTime.value
        console.log('Recording duration:', recordingDuration + 'ms')
        
        if (recordingDuration >= state.minSpeechDuration.value && state.audioChunks.value.length > 0) {
          const audioBlob = new Blob(state.audioChunks.value, { type: 'audio/webm' })
          onStop?.(audioBlob, recordingDuration)
        } else {
          console.log('Recording too short or no data, discarding')
        }
      }

      state.continuousRecorder.value.onerror = (event) => {
        console.error('MediaRecorder error:', event.error)
        onError?.(event.error)
      }

      state.continuousRecorder.value.start(100)
      console.log('Recording started')
      
    } catch (error) {
      console.error('Error starting recording:', error)
      onError?.(error)
    }
  }
  
  const stopRecording = () => {
    if (state.continuousRecorder.value && state.continuousRecorder.value.state === 'recording') {
      try {
        state.continuousRecorder.value.stop()
        console.log('Recording stopped')
      } catch (error) {
        console.error('Error stopping recording:', error)
      }
    }
  }
  
  const resumeAudioContext = async () => {
    if (state.audioContext.value && state.audioContext.value.state === 'suspended') {
      try {
        await state.audioContext.value.resume()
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
    if (state.mediaStream.value) {
      state.mediaStream.value.getTracks().forEach((track) => {
        track.stop()
        console.log('Stopped media track')
      })
      state.mediaStream.value = null
    }
  }
  
  const closeAudioContext = () => {
    if (state.audioContext.value) {
      state.audioContext.value.close()
      state.audioContext.value = null
      console.log('Audio context closed')
    }
  }
  
  const clearTimers = () => {
    if (state.voiceActivityTimer.value) {
      clearTimeout(state.voiceActivityTimer.value)
      state.voiceActivityTimer.value = null
    }
    
    if (state.recordingTimer.value) {
      clearTimeout(state.recordingTimer.value)
      state.recordingTimer.value = null
    }
    
    stopAudioAnalysis()
  }
  
  const updateSettings = (settings) => {
    if (settings.voice !== undefined) {
      state.selectedVoice.value = settings.voice
    }
    if (settings.sensitivity !== undefined) {
      state.voiceSensitivity.value = settings.sensitivity
    }
    if (settings.minDuration !== undefined) {
      state.minSpeechDuration.value = settings.minDuration
    }
  }
  
  const cleanup = () => {
    stopRecording()
    clearTimers()
    stopMediaStream()
    closeAudioContext()
    
    // Reset state
    state.audioChunks.value = []
    state.audioLevel.value = 0
    state.currentAudioLevel.value = -100
    
    console.log('Audio store cleaned up')
  }

  return {
    requestMicrophoneAccess,
    createAudioContext,
    setupAnalyser,
    startAudioAnalysis,
    stopAudioAnalysis,
    createRecorder,
    startRecording,
    stopRecording,
    resumeAudioContext,
    stopMediaStream,
    closeAudioContext,
    clearTimers,
    updateSettings,
    cleanup
  }
}