import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { io } from 'socket.io-client'

export const useMainStore = defineStore('main', () => {
  // ===== STATE =====
  
  // Connection state
  const socket = ref(null)
  const isConnected = ref(false)
  const connectionError = ref(null)
  
  // Voice settings
  const continuousListening = ref(false)
  const selectedVoice = ref('nova')
  const voiceSensitivity = ref(50)
  const minSpeechDuration = ref(1000)
  
  // Recording state
  const isRecording = ref(false)
  const isListening = ref(false)
  const isProcessing = ref(false)
  const aiSpeaking = ref(false)
  const waitingForUser = ref(true)
  
  // Audio state
  const audioLevel = ref(0)
  const currentAudioLevel = ref(-100)
  const mediaStream = ref(null)
  const audioContext = ref(null)
  const analyser = ref(null)
  const continuousRecorder = ref(null)
  const voiceActivityTimer = ref(null)
  const speechStartTime = ref(null)
  const audioChunks = ref([])
  const animationFrameId = ref(null)
  
  // UI state
  const currentTranscription = ref('')
  const currentAiMessage = ref('')
  const showSettings = ref(false)
  
  // Messages history
  const voiceMessages = ref([])
  const textMessages = ref([])
  
  // ===== GETTERS =====
  
  const connectionStatus = computed(() => {
    if (!isConnected.value) return 'disconnected'
    if (isProcessing.value) return 'processing'
    if (aiSpeaking.value) return 'speaking'
    if (isListening.value) return 'listening'
    if (continuousListening.value) return 'ready'
    return 'idle'
  })
  
  const canRecord = computed(() => {
    return isConnected.value && !isProcessing.value && !aiSpeaking.value
  })
  
  const isActive = computed(() => {
    return isRecording.value || isProcessing.value || aiSpeaking.value
  })
  
  const allMessages = computed(() => {
    return [...voiceMessages.value, ...textMessages.value].sort((a, b) => 
      new Date(a.timestamp) - new Date(b.timestamp)
    )
  })
  
  // ===== ACTIONS =====
  
  const initializeSocket = async () => {
    try {
      if (socket.value?.connected) {
        console.log('Socket already connected')
        return
      }
      
      socket.value = io('http://localhost:3000', {
        autoConnect: true,
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionAttempts: 5,
        timeout: 20000,
        forceNew: false,
        transports: ['websocket', 'polling']
      })

      socket.value.on('connect', () => {
        isConnected.value = true
        connectionError.value = null
        console.log('Connected to voice server')
      })

      socket.value.on('disconnect', (reason) => {
        isConnected.value = false
        console.log('Disconnected from voice server, reason:', reason)
        
        if (reason !== 'io server disconnect' && reason !== 'io client disconnect') {
          console.log('Unexpected disconnect, will attempt to reconnect')
        }
      })

      socket.value.on('reconnect', () => {
        console.log('Reconnected to voice server')
        isConnected.value = true
        connectionError.value = null
      })

      socket.value.on('connect_error', (error) => {
        console.error('Connection error:', error)
        isConnected.value = false
        connectionError.value = error.message
      })

      socket.value.on('voiceResponse', handleVoiceResponse)
      socket.value.on('aiResponse', handleTextResponse)
      
    } catch (error) {
      console.error('Error initializing socket:', error)
      connectionError.value = error.message
    }
  }
  
  const disconnectSocket = () => {
    if (socket.value) {
      socket.value.disconnect()
      socket.value = null
      isConnected.value = false
    }
  }
  
  const handleVoiceResponse = (response) => {
    console.log('Received voice response:', response)

    // Reset states
    isProcessing.value = false
    isRecording.value = false

    currentAiMessage.value = response.message

    // Store transcription
    if (response.transcription) {
      currentTranscription.value = response.transcription
    }

    // Add to history
    if (currentTranscription.value) {
      addMessage({
        text: currentTranscription.value,
        sender: 'user',
        type: 'voice',
        transcription: true
      })
    }

    addMessage({
      text: response.message,
      sender: 'ai',
      type: 'voice',
      audioUrl: response.audioUrl
    })

    // Play AI response
    if (response.audioUrl) {
      playAiResponse(response.audioUrl)
    } else {
      resumeListening()
    }
  }
  
  const handleTextResponse = (response) => {
    console.log('Received text response:', response)
    
    addMessage({
      text: response.message,
      sender: 'ai',
      type: 'text'
    })
  }
  
  const addMessage = (messageData) => {
    const message = {
      id: Date.now() + Math.random(),
      timestamp: new Date(),
      ...messageData
    }
    
    if (messageData.type === 'voice') {
      voiceMessages.value.push(message)
    } else {
      textMessages.value.push(message)
    }
  }
  
  const sendVoiceMessage = async (audioBlob) => {
    if (!canRecord.value) {
      console.log('Cannot send voice message:', { isConnected: isConnected.value, isProcessing: isProcessing.value })
      return
    }
    
    try {
      isProcessing.value = true
      
      const reader = new FileReader()
      
      reader.onload = () => {
        const base64Audio = reader.result.split(',')[1]
        console.log('Sending audio to server, base64 length:', base64Audio.length)

        socket.value.emit('voiceMessage', {
          audio: base64Audio,
          userId: 'user-123',
          format: audioBlob.type.includes('webm') ? 'webm' : 'wav',
          voice: selectedVoice.value,
        })
      }

      reader.onerror = (error) => {
        console.error('FileReader error:', error)
        isProcessing.value = false
        resumeListening()
      }

      reader.readAsDataURL(audioBlob)
      
    } catch (error) {
      console.error('Error sending voice message:', error)
      isProcessing.value = false
      resumeListening()
    }
  }
  
  const sendTextMessage = async (message) => {
    if (!isConnected.value) {
      console.log('Cannot send message: not connected')
      return
    }
    
    try {
      addMessage({
        text: message,
        sender: 'user',
        type: 'text'
      })
      
      socket.value.emit('userMessage', {
        message,
        userId: 'user-123',
        context: allMessages.value.slice(-10) // Last 10 messages for context
      })
      
    } catch (error) {
      console.error('Error sending text message:', error)
    }
  }
  
  const playAiResponse = (audioUrl) => {
    aiSpeaking.value = true
    const audio = new Audio(audioUrl)

    audio.onplay = () => {
      console.log('AI audio started playing')
      aiSpeaking.value = true
    }

    audio.onended = () => {
      console.log('AI audio finished playing')
      aiSpeaking.value = false
      resumeListening()
    }

    audio.onerror = () => {
      console.error('Error playing AI response audio')
      aiSpeaking.value = false
      resumeListening()
    }

    audio.play().catch((error) => {
      console.error('Audio play failed:', error)
      aiSpeaking.value = false
      resumeListening()
    })
  }
  
  const resumeListening = async () => {
    setTimeout(async () => {
      currentTranscription.value = ''
      currentAiMessage.value = ''
      waitingForUser.value = true

      if (continuousListening.value && !aiSpeaking.value && !isProcessing.value && mediaStream.value) {
        // Make sure audio context is not suspended
        if (audioContext.value && audioContext.value.state === 'suspended') {
          try {
            await audioContext.value.resume()
            console.log('Audio context resumed')
          } catch (error) {
            console.error('Error resuming audio context:', error)
          }
        }

        isListening.value = true
        
        if (audioContext.value && audioContext.value.state === 'running') {
          console.log('Resumed listening for voice input')
        } else {
          console.log('Restarting audio analysis for continuous listening')
          await startContinuousListening()
        }
      }
    }, 1000)
  }
  
  const startContinuousListening = async () => {
    try {
      if (mediaStream.value) {
        stopContinuousListening()
      }
      
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          sampleRate: 44100,
        },
      })

      mediaStream.value = stream
      isListening.value = true
      await setupAudioAnalysis(stream)
      console.log('Continuous listening started')
      
    } catch (error) {
      console.error('Error accessing microphone:', error)
      continuousListening.value = false
      throw error
    }
  }
  
  const stopContinuousListening = () => {
    console.log('Stopping continuous listening...')
    isListening.value = false

    // Stop recording
    if (continuousRecorder.value) {
      try {
        if (continuousRecorder.value.state === 'recording') {
          continuousRecorder.value.stop()
        }
      } catch (error) {
        console.log('Error stopping continuous recorder:', error)
      }
      continuousRecorder.value = null
    }

    // Stop media stream
    if (mediaStream.value) {
      mediaStream.value.getTracks().forEach((track) => {
        track.stop()
      })
      mediaStream.value = null
    }

    // Clear timers and animation frames
    if (voiceActivityTimer.value) {
      clearTimeout(voiceActivityTimer.value)
      voiceActivityTimer.value = null
    }
    
    if (animationFrameId.value) {
      cancelAnimationFrame(animationFrameId.value)
      animationFrameId.value = null
    }

    // Close audio context
    if (audioContext.value) {
      audioContext.value.close()
      audioContext.value = null
    }

    // Reset states
    isRecording.value = false
    isProcessing.value = false
    currentTranscription.value = ''

    console.log('Continuous listening stopped')
  }
  
  const setupAudioAnalysis = async (stream) => {
    try {
      // Clean up existing context
      if (audioContext.value) {
        audioContext.value.close()
        audioContext.value = null
      }

      audioContext.value = new (window.AudioContext || window.webkitAudioContext)()
      analyser.value = audioContext.value.createAnalyser()
      const source = audioContext.value.createMediaStreamSource(stream)

      analyser.value.fftSize = 256
      analyser.value.smoothingTimeConstant = 0.8
      source.connect(analyser.value)

      const dataArray = new Uint8Array(analyser.value.frequencyBinCount)
      let isCurrentlyRecording = false
      let silenceStart = null

      const analyzeAudio = () => {
        if (!isListening.value || !analyser.value || !audioContext.value) {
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
          audioLevel.value = Math.max(0, ((currentAudioLevel.value + 100) / 100) * 100)

          const threshold = -50 + (voiceSensitivity.value / 100) * 30
          const isVoiceDetected = currentAudioLevel.value > threshold

          if (isVoiceDetected && !isCurrentlyRecording && !aiSpeaking.value && !isProcessing.value) {
            console.log('Voice detected, starting recording...')
            startRecording(stream)
            isCurrentlyRecording = true
            silenceStart = null
          } else if (!isVoiceDetected && isCurrentlyRecording) {
            if (!silenceStart) {
              silenceStart = Date.now()
            } else if (Date.now() - silenceStart > 1500) {
              console.log('Silence detected, stopping recording...')
              stopRecording()
              isCurrentlyRecording = false
              silenceStart = null
            }
          } else if (isVoiceDetected && isCurrentlyRecording) {
            silenceStart = null
          }
        } catch (error) {
          console.error('Error in audio analysis:', error)
        }

        animationFrameId.value = requestAnimationFrame(analyzeAudio)
      }

      animationFrameId.value = requestAnimationFrame(analyzeAudio)
      console.log('Audio analysis started')
      
    } catch (error) {
      console.error('Error setting up audio analysis:', error)
      continuousListening.value = false
      isListening.value = false
      throw error
    }
  }
  
  const startRecording = (stream) => {
    if (isRecording.value || isProcessing.value || aiSpeaking.value || !stream) {
      return
    }

    try {
      if (continuousRecorder.value) {
        try {
          continuousRecorder.value.stop()
        } catch (e) {
          console.log('Previous recorder already stopped')
        }
        continuousRecorder.value = null
      }

      continuousRecorder.value = new MediaRecorder(stream, {
        mimeType: 'audio/webm;codecs=opus',
      })
      audioChunks.value = []
      speechStartTime.value = Date.now()

      continuousRecorder.value.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunks.value.push(event.data)
        }
      }

      continuousRecorder.value.onstop = () => {
        const recordingDuration = Date.now() - speechStartTime.value

        if (recordingDuration >= minSpeechDuration.value && audioChunks.value.length > 0) {
          const audioBlob = new Blob(audioChunks.value, { type: 'audio/webm' })
          console.log('Processing audio blob:', audioBlob.size + ' bytes')
          sendVoiceMessage(audioBlob)
        } else {
          console.log('Recording too short or no data, discarding')
          isRecording.value = false
        }
      }

      continuousRecorder.value.onerror = (event) => {
        console.error('MediaRecorder error:', event.error)
        isRecording.value = false
      }

      continuousRecorder.value.start(100)
      isRecording.value = true
      
    } catch (error) {
      console.error('Error starting recording:', error)
      isRecording.value = false
    }
  }
  
  const stopRecording = () => {
    if (continuousRecorder.value && continuousRecorder.value.state === 'recording') {
      try {
        continuousRecorder.value.stop()
      } catch (error) {
        console.error('Error stopping recording:', error)
      }
    }
  }
  
  const toggleContinuousListening = async () => {
    if (continuousListening.value) {
      await startContinuousListening()
    } else {
      stopContinuousListening()
    }
  }
  
  const updateVoiceSettings = (settings) => {
    if (settings.voice !== undefined) selectedVoice.value = settings.voice
    if (settings.sensitivity !== undefined) voiceSensitivity.value = settings.sensitivity
    if (settings.minDuration !== undefined) minSpeechDuration.value = settings.minDuration
  }
  
  const clearMessages = () => {
    voiceMessages.value = []
    textMessages.value = []
  }
  
  const toggleSettings = () => {
    showSettings.value = !showSettings.value
  }
  
  // Cleanup function
  const cleanup = () => {
    stopContinuousListening()
    disconnectSocket()
  }

  return {
    // State
    isConnected,
    connectionError,
    continuousListening,
    selectedVoice,
    voiceSensitivity,
    minSpeechDuration,
    isRecording,
    isListening,
    isProcessing,
    aiSpeaking,
    waitingForUser,
    audioLevel,
    currentAudioLevel,
    currentTranscription,
    currentAiMessage,
    showSettings,
    voiceMessages,
    textMessages,
    
    // Getters
    connectionStatus,
    canRecord,
    isActive,
    allMessages,
    
    // Actions
    initializeSocket,
    disconnectSocket,
    sendVoiceMessage,
    sendTextMessage,
    startContinuousListening,
    stopContinuousListening,
    toggleContinuousListening,
    updateVoiceSettings,
    clearMessages,
    toggleSettings,
    cleanup
  }
})