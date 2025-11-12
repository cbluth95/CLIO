import { useAudioStore } from '../audio'
import { io } from 'socket.io-client'

export default function useMainActions(state) {
  const initializeSocket = async () => {
    try {
      if (state.socket.value?.connected) {
        console.log('Socket already connected')
        return
      }
      
      state.socket.value = io('http://localhost:3000', {
        autoConnect: true,
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionAttempts: 5,
        timeout: 20000,
        forceNew: false,
        transports: ['websocket', 'polling']
      })

      state.socket.value.on('connect', () => {
        state.isConnected.value = true
        state.connectionError.value = null
        console.log('Connected to voice server')
      })

      state.socket.value.on('disconnect', (reason) => {
        state.isConnected.value = false
        console.log('Disconnected from voice server, reason:', reason)
        
        if (reason !== 'io server disconnect' && reason !== 'io client disconnect') {
          console.log('Unexpected disconnect, will attempt to reconnect')
        }
      })

      state.socket.value.on('reconnect', () => {
        console.log('Reconnected to voice server')
        state.isConnected.value = true
        state.connectionError.value = null
      })

      state.socket.value.on('connect_error', (error) => {
        console.error('Connection error:', error)
        state.isConnected.value = false
        state.connectionError.value = error.message
      })

      state.socket.value.on('voiceResponse', handleVoiceResponse)
      state.socket.value.on('aiResponse', handleTextResponse)
      
    } catch (error) {
      console.error('Error initializing socket:', error)
      state.connectionError.value = error.message
    }
  }
  
  const disconnectSocket = () => {
    if (state.socket.value) {
      state.socket.value.disconnect()
      state.socket.value = null
      state.isConnected.value = false
    }
  }

  const handleVoiceResponse = (response) => {
    console.log('Received voice response:', response)

    // Reset states
    state.isProcessing.value = false
    state.isRecording.value = false

    state.currentAiMessage.value = response.message

    // Store transcription
    if (response.transcription) {
      state.currentTranscription.value = response.transcription
    }

    // Add to history
    if (state.currentTranscription.value) {
      addMessage({
        text: state.currentTranscription.value,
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
      state.voiceMessages.value.push(message)
    } else {
      state.textMessages.value.push(message)
    }
  }
  
  const sendVoiceMessage = async (audioBlob) => {
    if (!state.isConnected.value || state.isProcessing.value || state.aiSpeaking.value) {
      console.log('Cannot send voice message:', { 
        isConnected: state.isConnected.value, 
        isProcessing: state.isProcessing.value 
      })
      return
    }
    
    try {
      state.isProcessing.value = true
      
      const reader = new FileReader()
      
      reader.onload = () => {
        const audioStore = useAudioStore()
        const base64Audio = reader.result.split(',')[1]
        console.log('Sending audio to server, base64 length:', base64Audio.length)

        state.socket.value.emit('voiceMessage', {
          audio: base64Audio,
          userId: 'user-123',
          format: audioBlob.type.includes('webm') ? 'webm' : 'wav',
          voice: audioStore.selectedVoice,
        })
      }

      reader.onerror = (error) => {
        console.error('FileReader error:', error)
        state.isProcessing.value = false
        resumeListening()
      }

      reader.readAsDataURL(audioBlob)
      
    } catch (error) {
      console.error('Error sending voice message:', error)
      state.isProcessing.value = false
      resumeListening()
    }
  }
  
  const sendTextMessage = async (message) => {
    if (!state.isConnected.value) {
      console.log('Cannot send message: not connected')
      return
    }
    
    try {
      addMessage({
        text: message,
        sender: 'user',
        type: 'text'
      })
      
      const allMessages = [...state.voiceMessages.value, ...state.textMessages.value]
        .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp))
      
      state.socket.value.emit('userMessage', {
        message,
        userId: 'user-123',
        context: allMessages.slice(-10) // Last 10 messages for context
      })
      
    } catch (error) {
      console.error('Error sending text message:', error)
    }
  }
  
  const playAiResponse = (audioUrl) => {
    state.aiSpeaking.value = true
    const audio = new Audio(audioUrl)

    audio.onplay = () => {
      console.log('AI audio started playing')
      state.aiSpeaking.value = true
    }

    audio.onended = () => {
      console.log('AI audio finished playing')
      state.aiSpeaking.value = false
      resumeListening()
    }

    audio.onerror = () => {
      console.error('Error playing AI response audio')
      state.aiSpeaking.value = false
      resumeListening()
    }

    audio.play().catch((error) => {
      console.error('Audio play failed:', error)
      state.aiSpeaking.value = false
      resumeListening()
    })
  }
  
  const resumeListening = async () => {
    setTimeout(async () => {
      state.currentTranscription.value = ''
      state.currentAiMessage.value = ''
      state.waitingForUser.value = true

      if (state.continuousListening.value && !state.aiSpeaking.value && !state.isProcessing.value) {
        const audioStore = useAudioStore()
        
        // Make sure audio context is not suspended
        const resumed = await audioStore.resumeAudioContext()
        
        if (resumed && audioStore.hasMediaAccess) {
          state.isListening.value = true
          console.log('Resumed listening for voice input')
        } else {
          console.log('Restarting continuous listening')
          await startContinuousListening()
        }
      }
    }, 1000)
  }
  
  const startContinuousListening = async () => {
    try {
      const audioStore = useAudioStore()
      
      // Request microphone access
      const stream = await audioStore.requestMicrophoneAccess()
      
      // Create audio context and analyser
      audioStore.createAudioContext()
      audioStore.setupAnalyser(stream)
      
      // Start audio analysis with voice detection callbacks
      audioStore.startAudioAnalysis(
        // onVoiceDetected
        () => {
          if (!state.isRecording.value && !state.aiSpeaking.value && !state.isProcessing.value) {
            console.log('Voice detected, starting recording...')
            startRecording(stream)
          }
        },
        // onSilenceDetected  
        () => {
          if (state.isRecording.value) {
            console.log('Silence detected, stopping recording...')
            stopRecording()
          }
        }
      )
      
      state.isListening.value = true
      console.log('Continuous listening started')
      
    } catch (error) {
      console.error('Error starting continuous listening:', error)
      state.continuousListening.value = false
      throw error
    }
  }
  
  const stopContinuousListening = () => {
    console.log('Stopping continuous listening...')
    
    const audioStore = useAudioStore()
    audioStore.cleanup()
    
    state.isListening.value = false
    state.isRecording.value = false
    state.isProcessing.value = false
    state.currentTranscription.value = ''

    console.log('Continuous listening stopped')
  }
  
  const startRecording = (stream) => {
    if (state.isRecording.value || state.isProcessing.value || state.aiSpeaking.value) {
      return
    }

    const audioStore = useAudioStore()
    
    audioStore.startRecording(
      stream,
      null, // onDataAvailable
      (audioBlob, duration) => {
        console.log(`Recording completed: ${duration}ms, ${audioBlob.size} bytes`)
        sendVoiceMessage(audioBlob)
        state.isRecording.value = false
      },
      (error) => {
        console.error('Recording error:', error)
        state.isRecording.value = false
      }
    )
    
    state.isRecording.value = true
  }
  
  const stopRecording = () => {
    const audioStore = useAudioStore()
    audioStore.stopRecording()
  }
  
  const toggleContinuousListening = async () => {
    if (state.continuousListening.value) {
      await startContinuousListening()
    } else {
      stopContinuousListening()
    }
  }
  
  const clearMessages = () => {
    state.voiceMessages.value = []
    state.textMessages.value = []
  }
  
  const toggleSettings = () => {
    state.showSettings.value = !state.showSettings.value
  }
  
  // Cleanup function
  const cleanup = () => {
    stopContinuousListening()
    disconnectSocket()
  }

  return {
    initializeSocket,
    disconnectSocket,
    handleVoiceResponse,
    handleTextResponse,
    addMessage,
    sendVoiceMessage,
    sendTextMessage,
    playAiResponse,
    resumeListening,
    startContinuousListening,
    stopContinuousListening,
    startRecording,
    stopRecording,
    toggleContinuousListening,
    clearMessages,
    toggleSettings,
    cleanup
  }
}