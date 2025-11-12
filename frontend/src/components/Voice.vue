<template>
  <div class="voice-container">
    <div class="voice-header">
      <h2 class="neon-title">🤖 AI Voice Assistant</h2>
      <div class="header-controls">
        <button @click="mainStore.toggleSettings" class="neon-button settings-button">
          ⚙️ {{ mainStore.showSettings ? 'Hide' : 'Settings' }}
        </button>
        <div class="connection-status neon-status" :class="{ connected: mainStore.isConnected }">
          {{ mainStore.isConnected ? '🟢 Connected' : '🔴 Disconnected' }}
        </div>
      </div>
    </div>

    <div class="voice-content">
      <!-- Voice Settings Panel -->
      <div class="voice-settings neon-panel" v-if="mainStore.showSettings">
        <div class="settings-panel">
          <h4 class="neon-subtitle">🔧 Voice Settings</h4>

          <div class="setting-group">
            <label class="neon-label">AI Voice:</label>
            <select v-model="audioStore.selectedVoice" class="neon-select">
              <option 
                v-for="voice in audioStore.voiceOptions" 
                :key="voice.value" 
                :value="voice.value"
              >
                {{ voice.label }}
              </option>
            </select>
          </div>

          <div class="setting-group">
            <label class="neon-label neon-checkbox">
              <input
                type="checkbox"
                v-model="mainStore.continuousListening"
                @change="handleContinuousListeningToggle"
              />
              <span class="checkmark"></span>
              Continuous Listening Mode
            </label>
            <small class="neon-hint" v-if="mainStore.continuousListening"
              >Always listening for voice commands</small
            >
          </div>

          <div class="setting-group" v-if="mainStore.continuousListening">
            <label class="neon-label">Voice Sensitivity: {{ audioStore.voiceSensitivity }}%</label>
            <input 
              type="range" 
              min="10" 
              max="90" 
              v-model="audioStore.voiceSensitivity" 
              class="neon-slider" 
            />
          </div>

          <div class="setting-group" v-if="mainStore.continuousListening">
            <label class="neon-label">Min Speech Duration: {{ audioStore.minSpeechDuration }}ms</label>
            <input
              type="range"
              min="500"
              max="3000"
              step="100"
              v-model="audioStore.minSpeechDuration"
              class="neon-slider"
            />
          </div>
        </div>
      </div>

      <!-- AI Avatar and Status -->
      <div class="ai-avatar-section">
        <div
          class="ai-avatar"
          :class="{
            speaking: mainStore.aiSpeaking,
            listening: mainStore.isListening,
            processing: mainStore.isProcessing,
            idle: !mainStore.aiSpeaking && !mainStore.isListening && !mainStore.isProcessing,
          }"
        >
          <div class="avatar-core">
            <div class="avatar-pulse"></div>
            <div class="avatar-rings">
              <div class="ring ring-1"></div>
              <div class="ring ring-2"></div>
              <div class="ring ring-3"></div>
            </div>
            🤖
          </div>
        </div>

        <div class="ai-status">
          <div class="status-text neon-text">
            <span v-if="!mainStore.isConnected" class="status-disconnected">❌ Disconnected from server</span>
            <span v-else-if="mainStore.isProcessing" class="status-processing"
              >🧠 Processing your message...</span
            >
            <span v-else-if="mainStore.aiSpeaking" class="status-speaking">🗣️ AI is speaking</span>
            <span v-else-if="mainStore.isListening" class="status-listening">👂 Listening for speech...</span>
            <span v-else-if="mainStore.continuousListening" class="status-ready">🎤 Ready to listen</span>
            <span v-else class="status-idle">💤 Idle - Enable continuous listening</span>
          </div>

          <!-- Audio Level Indicator -->
          <div class="audio-level-container" v-if="mainStore.continuousListening">
            <div class="audio-level-bar">
              <div class="audio-level-fill" :style="{ width: audioStore.audioLevelPercentage + '%' }"></div>
            </div>
            <span class="audio-level-text">{{ Math.round(audioStore.currentAudioLevel) }}dB</span>
          </div>
        </div>

        <!-- Live Transcription -->
        <div class="transcription-section" v-if="mainStore.currentTranscription || mainStore.isListening">
          <div class="transcription-box neon-box">
            <div class="transcription-header">
              <span class="transcription-label">🎙️ Your Speech:</span>
              <span class="transcription-status" v-if="mainStore.isListening">Recording...</span>
            </div>
            <div class="transcription-text">
              {{ mainStore.currentTranscription || (mainStore.isListening ? 'Speak now...' : '') }}
            </div>
          </div>
        </div>

        <!-- AI Response -->
        <div class="response-section" v-if="mainStore.currentAiMessage">
          <div class="response-box neon-box">
            <div class="response-header">
              <span class="response-label">🤖 AI Response:</span>
              <span class="response-status" v-if="mainStore.aiSpeaking">Speaking...</span>
            </div>
            <div class="response-text">
              {{ mainStore.currentAiMessage }}
            </div>
          </div>
        </div>
      </div>

      <!-- Manual Controls -->
      <div class="voice-controls" v-if="!mainStore.continuousListening">
        <button
          @click="toggleManualRecording"
          :disabled="mainStore.isProcessing || !mainStore.isConnected"
          class="record-button neon-button-large"
          :class="{
            recording: mainStore.isRecording,
            processing: mainStore.isProcessing,
          }"
        >
          <div class="button-icon">
            <span v-if="mainStore.isProcessing">⏳</span>
            <span v-else-if="mainStore.isRecording">⏹️</span>
            <span v-else>🎤</span>
          </div>
          <div class="button-text">
            <span v-if="mainStore.isProcessing">Processing...</span>
            <span v-else-if="mainStore.isRecording">Stop Recording</span>
            <span v-else>Start Recording</span>
          </div>
        </button>
      </div>

      <!-- Conversation History -->
      <div class="conversation-history" v-if="mainStore.allMessages.length > 0">
        <h4 class="neon-subtitle">💬 Conversation History</h4>
        <div class="message-list">
          <div
            v-for="message in mainStore.allMessages.slice(-10)"
            :key="message.id"
            class="message-item neon-box"
            :class="{ 'user-message': message.sender === 'user', 'ai-message': message.sender === 'ai' }"
          >
            <div class="message-header">
              <span class="message-sender">{{ message.sender === 'user' ? '👤 You' : '🤖 AI' }}</span>
              <span class="message-time">{{ formatTime(message.timestamp) }}</span>
              <span v-if="message.type === 'voice'" class="message-type">🎙️</span>
            </div>
            <div class="message-content">{{ message.text }}</div>
          </div>
        </div>
        
        <button @click="mainStore.clearMessages" class="neon-button clear-button">
          🗑️ Clear History
        </button>
      </div>
    </div>
  </div>
</template>
          </div>

          <div class="setting-group" v-if="continuousListening">
            <label class="neon-label">Min Speech Duration: {{ minSpeechDuration }}ms</label>
            <input
              type="range"
              min="500"
              max="3000"
              step="100"
              v-model="minSpeechDuration"
              class="neon-slider"
            />
          </div>
        </div>
      </div>

      <!-- AI Avatar and Status -->
      <div class="ai-avatar-section">
        <div
          class="ai-avatar"
          :class="{
            speaking: aiSpeaking,
            listening: isListening,
            processing: isProcessing,
            idle: !aiSpeaking && !isListening && !isProcessing,
          }"
        >
          <div class="avatar-core">
            <div class="avatar-pulse"></div>
            <div class="avatar-rings">
              <div class="ring ring-1"></div>
              <div class="ring ring-2"></div>
              <div class="ring ring-3"></div>
            </div>
            🤖
          </div>
        </div>

        <div class="ai-status">
          <div class="status-text neon-text">
            <span v-if="!isConnected" class="status-disconnected">❌ Disconnected from server</span>
            <span v-else-if="isProcessing" class="status-processing"
              >🧠 Processing your message...</span
            >
            <span v-else-if="aiSpeaking" class="status-speaking">🗣️ AI is speaking</span>
            <span v-else-if="isListening" class="status-listening">👂 Listening for speech...</span>
            <span v-else-if="continuousListening" class="status-ready">🎤 Ready to listen</span>
            <span v-else class="status-idle">💤 Idle - Enable continuous listening</span>
          </div>

          <!-- Audio Level Indicator -->
          <div class="audio-level-container" v-if="continuousListening">
            <div class="audio-level-bar">
              <div class="audio-level-fill" :style="{ width: audioLevel + '%' }"></div>
            </div>
            <span class="audio-level-text">{{ Math.round(currentAudioLevel) }}dB</span>
          </div>
        </div>

        <!-- Live Transcription -->
        <div class="transcription-section" v-if="currentTranscription || isListening">
          <div class="transcription-box neon-box">
            <div class="transcription-header">
              <span class="transcription-label">🎙️ Your Speech:</span>
              <span class="transcription-status" v-if="isListening">Recording...</span>
            </div>
            <div class="transcription-text">
              {{ currentTranscription || (isListening ? 'Speak now...' : '') }}
            </div>
          </div>
        </div>

        <!-- AI Response -->
        <div class="response-section" v-if="currentAiMessage">
          <div class="response-box neon-box">
            <div class="response-header">
              <span class="response-label">🤖 AI Response:</span>
              <span class="response-status" v-if="aiSpeaking">Speaking...</span>
            </div>
            <div class="response-text">
              {{ currentAiMessage }}
            </div>
          </div>
        </div>
      </div>

      <!-- Manual Controls -->
      <div class="voice-controls" v-if="!continuousListening">
        <button
          @click="toggleRecording"
          :disabled="isProcessing || !isConnected"
          class="record-button neon-button-large"
          :class="{
            recording: isRecording,
            processing: isProcessing,
          }"
        >
          <div class="button-icon">
            <span v-if="isProcessing">⏳</span>
            <span v-else-if="isRecording">⏹️</span>
            <span v-else>🎤</span>
          </div>
          <div class="button-text">
            <span v-if="isProcessing">Processing...</span>
            <span v-else-if="isRecording">Stop Recording ({{ recordingDuration }}s)</span>
            <span v-else>Start Recording</span>
          </div>
        </button>
      </div>

      <!-- Conversation History -->
      <div class="conversation-history neon-panel" v-if="voiceMessages.length > 0">
        <div class="history-header" @click="showHistory = !showHistory">
          <span class="neon-text"
            >{{ showHistory ? '▼' : '▶' }} Conversation History ({{ voiceMessages.length }})</span
          >
        </div>
        <div class="history-content" v-if="showHistory">
          <div
            v-for="message in voiceMessages"
            :key="message.id"
            class="history-message neon-message"
            :class="{
              'user-message': message.sender === 'user',
              'ai-message': message.sender === 'ai',
            }"
          >
            <div class="message-header">
              <span class="message-sender">{{
                message.sender === 'user' ? '👤 You' : '🤖 AI'
              }}</span>
              <span class="message-time">{{ formatTime(message.timestamp) }}</span>
            </div>
            <div class="message-content">{{ message.text }}</div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, onMounted, onUnmounted } from 'vue'
import { io } from 'socket.io-client'

export default {
  name: 'Voice',
  setup() {
    const isConnected = ref(false)
    const isRecording = ref(false)
    const isProcessing = ref(false)
    const recordingDuration = ref(0)
    const voiceMessages = ref([])
    const currentTranscription = ref('')
    const currentAiMessage = ref('')
    const aiSpeaking = ref(false)
    const waitingForUser = ref(true)
    const showHistory = ref(false)
    const showSettings = ref(false)

    // Voice settings
    const selectedVoice = ref('nova') // Friday-like voice
    const continuousListening = ref(true) // Enable continuous listening by default
    const voiceSensitivity = ref(40) // Voice detection sensitivity
    const minSpeechDuration = ref(800) // Minimum speech duration in ms

    // Continuous listening state
    const isListening = ref(false)
    const voiceDetected = ref(false)
    const mediaStream = ref(null)
    const continuousRecorder = ref(null)
    const voiceActivityTimer = ref(null)
    const silenceTimer = ref(null)
    const speechStartTime = ref(null)

    // Audio analysis
    const audioLevel = ref(0)
    const currentAudioLevel = ref(-100)
    const audioContext = ref(null)
    const analyser = ref(null)

    const socket = ref(null)
    const mediaRecorder = ref(null)
    const recordingTimer = ref(null)
    const audioChunks = ref([])

    const initializeSocket = () => {
      socket.value = io('http://localhost:3000', {
        autoConnect: true,
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionAttempts: 5,
        timeout: 20000,
        forceNew: false, // Don't create new connection if one exists
        transports: ['websocket', 'polling'], // Fallback to polling if websocket fails
      })

      socket.value.on('connect', () => {
        isConnected.value = true
        console.log('Connected to voice server')
      })

      socket.value.on('disconnect', (reason) => {
        isConnected.value = false
        console.log('Disconnected from voice server, reason:', reason)

        // Don't stop listening if it's just a temporary disconnect
        if (reason === 'io server disconnect' || reason === 'io client disconnect') {
          console.log('Manual disconnect or server initiated disconnect')
        } else {
          console.log('Unexpected disconnect, will attempt to reconnect')
        }
      })

      socket.value.on('reconnect', () => {
        console.log('Reconnected to voice server')
        isConnected.value = true
      })

      socket.value.on('connect_error', (error) => {
        console.error('Connection error:', error)
        isConnected.value = false
      })

      socket.value.on('voiceResponse', (response) => {
        console.log('Received voice response:', response)

        // Reset recording states but keep listening active if continuous mode is on
        isProcessing.value = false
        isRecording.value = false
        // Don't set isListening to false here if we're in continuous mode
        // isListening.value = false

        currentAiMessage.value = response.message

        // Store transcription for display
        if (response.transcription) {
          currentTranscription.value = response.transcription
        }

        // Add to history
        if (currentTranscription.value) {
          voiceMessages.value.push({
            id: Date.now(),
            text: currentTranscription.value,
            sender: 'user',
            timestamp: new Date(),
          })
        }

        voiceMessages.value.push({
          id: Date.now() + 1,
          text: response.message,
          sender: 'ai',
          timestamp: new Date(),
        })

        // Play AI response
        if (response.audioUrl) {
          playAiResponse(response.audioUrl)
        } else {
          // No audio response, resume listening immediately
          resumeListening()
        }
      })
    }

    const playAiResponse = (audioUrl) => {
      aiSpeaking.value = true
      const audio = new Audio(audioUrl)

      audio.onplay = () => {
        console.log('AI audio started playing')
        aiSpeaking.value = true
        // Don't disable listening here, just mark that AI is speaking
        // isListening.value = false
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

    const resumeListening = () => {
      // Clear any existing state and resume listening after a brief delay
      setTimeout(async () => {
        currentTranscription.value = ''
        currentAiMessage.value = ''
        waitingForUser.value = true

        if (
          continuousListening.value &&
          !aiSpeaking.value &&
          !isProcessing.value &&
          mediaStream.value
        ) {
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
          // Restart audio analysis if it's not running
          if (audioContext.value && audioContext.value.state === 'running') {
            console.log('Resumed listening for voice input')
            // The audio analysis should already be running, just ensure isListening is true
          } else {
            console.log('Restarting audio analysis for continuous listening')
            setupContinuousAudioAnalysis(mediaStream.value)
          }
        }
      }, 1000)
    }

    const toggleRecording = () => {
      if (isRecording.value) {
        stopRecording()
      } else {
        startRecording()
      }
    }

    const startRecording = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true })

        mediaRecorder.value = new MediaRecorder(stream)
        audioChunks.value = []

        mediaRecorder.value.ondataavailable = (event) => {
          audioChunks.value.push(event.data)
        }

        mediaRecorder.value.onstop = () => {
          const audioBlob = new Blob(audioChunks.value, { type: 'audio/wav' })
          processVoiceInput(audioBlob)
          stream.getTracks().forEach((track) => track.stop())
        }

        mediaRecorder.value.start()
        isRecording.value = true
        waitingForUser.value = false
        recordingDuration.value = 0
        currentTranscription.value = ''

        recordingTimer.value = setInterval(() => {
          recordingDuration.value++
        }, 1000)
      } catch (error) {
        console.error('Error accessing microphone:', error)
        alert('Could not access microphone. Please check permissions.')
      }
    }

    const stopRecording = () => {
      if (mediaRecorder.value && isRecording.value) {
        mediaRecorder.value.stop()
        isRecording.value = false
        isProcessing.value = true

        if (recordingTimer.value) {
          clearInterval(recordingTimer.value)
        }
      }
    }

    const processVoiceInput = (audioBlob) => {
      console.log('Processing voice input:', audioBlob.size + ' bytes, type:', audioBlob.type)

      if (audioBlob.size === 0) {
        console.warn('Empty audio blob, skipping processing')
        isProcessing.value = false
        resumeListening()
        return
      }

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
    }

    // Continuous listening functions
    const toggleContinuousListening = () => {
      if (continuousListening.value) {
        startContinuousListening()
      } else {
        stopContinuousListening()
      }
    }

    const startContinuousListening = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            sampleRate: 44100,
          },
        })

        mediaStream.value = stream
        isListening.value = true
        setupContinuousAudioAnalysis(stream)
        console.log('Continuous listening started')
      } catch (error) {
        console.error('Error accessing microphone:', error)
        alert('Could not access microphone. Please check permissions.')
        continuousListening.value = false
      }
    }

    const stopContinuousListening = () => {
      console.log('Stopping continuous listening...')
      isListening.value = false

      // Stop any ongoing recording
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
          console.log('Stopped media track')
        })
        mediaStream.value = null
      }

      // Clear timers
      if (voiceActivityTimer.value) {
        clearTimeout(voiceActivityTimer.value)
        voiceActivityTimer.value = null
      }

      // Stop audio analysis
      stopAudioAnalysis()

      // Reset states
      isRecording.value = false
      isProcessing.value = false
      currentTranscription.value = ''

      console.log('Continuous listening stopped')
    }

    const setupContinuousAudioAnalysis = (stream) => {
      try {
        // Clean up any existing audio context first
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
        let animationId = null

        const analyzeAudio = () => {
          // Check if we should continue analyzing
          if (!isListening.value || !analyser.value || !audioContext.value) {
            if (animationId) {
              cancelAnimationFrame(animationId)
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

            // Voice detection logic with improved thresholds
            const threshold = -50 + (voiceSensitivity.value / 100) * 30
            const isVoiceDetected = currentAudioLevel.value > threshold

            if (
              isVoiceDetected &&
              !isCurrentlyRecording &&
              !aiSpeaking.value &&
              !isProcessing.value
            ) {
              // Start recording
              console.log('Voice detected, starting recording...')
              startContinuousRecording(stream)
              isCurrentlyRecording = true
              silenceStart = null
            } else if (!isVoiceDetected && isCurrentlyRecording) {
              // Track silence
              if (!silenceStart) {
                silenceStart = Date.now()
              } else if (Date.now() - silenceStart > 1500) {
                // Stop recording after silence
                console.log('Silence detected, stopping recording...')
                stopContinuousRecording()
                isCurrentlyRecording = false
                silenceStart = null
              }
            } else if (isVoiceDetected && isCurrentlyRecording) {
              // Reset silence timer if voice continues
              silenceStart = null
            }
          } catch (error) {
            console.error('Error in audio analysis:', error)
          }

          // Schedule next analysis
          animationId = requestAnimationFrame(analyzeAudio)
        }

        // Start the analysis loop
        animationId = requestAnimationFrame(analyzeAudio)
        console.log('Audio analysis started')
      } catch (error) {
        console.error('Error setting up audio analysis:', error)
        // Fallback: disable continuous listening on error
        continuousListening.value = false
        isListening.value = false
      }
    }

    const startContinuousRecording = (stream) => {
      // Prevent overlapping recordings
      if (isRecording.value || isProcessing.value || aiSpeaking.value || !stream) {
        console.log('Recording blocked:', {
          isRecording: isRecording.value,
          isProcessing: isProcessing.value,
          aiSpeaking: aiSpeaking.value,
        })
        return
      }

      try {
        // Clean up any existing recorder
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
          console.log('Recording duration:', recordingDuration + 'ms')

          if (recordingDuration >= minSpeechDuration.value && audioChunks.value.length > 0) {
            const audioBlob = new Blob(audioChunks.value, { type: 'audio/webm' })
            console.log('Processing audio blob:', audioBlob.size + ' bytes')
            processVoiceInput(audioBlob)
            isProcessing.value = true
          } else {
            console.log('Recording too short or no data, discarding')
            // Reset state if recording was too short
            isRecording.value = false
          }
        }

        continuousRecorder.value.onerror = (event) => {
          console.error('MediaRecorder error:', event.error)
          isRecording.value = false
        }

        continuousRecorder.value.start(100) // Collect data every 100ms
        isRecording.value = true
        console.log('Voice recording started')
      } catch (error) {
        console.error('Error starting continuous recording:', error)
        isRecording.value = false
      }
    }

    const stopContinuousRecording = () => {
      if (continuousRecorder.value && continuousRecorder.value.state === 'recording') {
        try {
          continuousRecorder.value.stop()
          console.log('Voice recording stopped')
        } catch (error) {
          console.error('Error stopping recording:', error)
        }
      } else {
        // Reset state even if recorder isn't available
        isRecording.value = false
      }
    }

    const stopAudioAnalysis = () => {
      console.log('Stopping audio analysis...')

      // Clear any timers
      if (silenceTimer.value) {
        clearTimeout(silenceTimer.value)
        silenceTimer.value = null
      }
      if (voiceActivityTimer.value) {
        clearTimeout(voiceActivityTimer.value)
        voiceActivityTimer.value = null
      }

      // Close audio context
      if (audioContext.value && audioContext.value.state !== 'closed') {
        try {
          audioContext.value.close()
        } catch (error) {
          console.log('Audio context already closed or closing')
        }
      }

      audioContext.value = null
      analyser.value = null
      currentAudioLevel.value = -100
      audioLevel.value = 0
    }

    const formatTime = (date) => {
      return new Intl.DateTimeFormat('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      }).format(date)
    }

    onMounted(() => {
      initializeSocket()
      // Start continuous listening by default
      if (continuousListening.value) {
        setTimeout(() => {
          startContinuousListening()
        }, 1000) // Wait for socket connection
      }
    })

    onUnmounted(() => {
      if (socket.value) {
        socket.value.disconnect()
      }
      if (recordingTimer.value) {
        clearInterval(recordingTimer.value)
      }
      if (mediaRecorder.value && isRecording.value) {
        mediaRecorder.value.stop()
      }
      stopContinuousListening()
      stopAudioAnalysis()
    })

    return {
      isConnected,
      isRecording,
      isProcessing,
      recordingDuration,
      voiceMessages,
      currentTranscription,
      currentAiMessage,
      aiSpeaking,
      waitingForUser,
      showHistory,
      showSettings,
      selectedVoice,
      continuousListening,
      voiceSensitivity,
      minSpeechDuration,
      isListening,
      audioLevel,
      currentAudioLevel,
      toggleRecording,
      toggleContinuousListening,
      formatTime,
    }
  },
}
</script>

<style scoped>
/* Neon Dark Mode Theme */
.voice-container {
  max-width: 900px;
  margin: 0 auto;
  padding: 2rem;
  min-height: 100vh;
  background: linear-gradient(135deg, #0a0a0a 0%, #1a1a2e 50%, #16213e 100%);
  color: #ffffff;
  font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
}

.voice-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 2rem;
  padding: 1.5rem;
  background: rgba(0, 255, 255, 0.05);
  border: 1px solid rgba(0, 255, 255, 0.3);
  border-radius: 15px;
  backdrop-filter: blur(10px);
}

.neon-title {
  font-size: 2rem;
  font-weight: bold;
  background: linear-gradient(45deg, #00ffff, #0080ff, #8000ff);
  background-clip: text;
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  text-shadow: 0 0 20px rgba(0, 255, 255, 0.5);
  margin: 0;
}

.neon-subtitle {
  font-size: 1.2rem;
  color: #00ffff;
  text-shadow: 0 0 10px rgba(0, 255, 255, 0.5);
  margin-bottom: 1rem;
}

.header-controls {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.neon-button {
  background: rgba(0, 255, 255, 0.1);
  border: 2px solid #00ffff;
  color: #00ffff;
  padding: 0.7rem 1.5rem;
  border-radius: 25px;
  cursor: pointer;
  font-weight: bold;
  transition: all 0.3s ease;
  backdrop-filter: blur(5px);
}

.neon-button:hover {
  background: rgba(0, 255, 255, 0.2);
  box-shadow: 0 0 20px rgba(0, 255, 255, 0.5);
  transform: scale(1.05);
}

.neon-status {
  padding: 0.5rem 1rem;
  border-radius: 20px;
  font-weight: bold;
  transition: all 0.3s ease;
}

.neon-status.connected {
  background: rgba(0, 255, 0, 0.2);
  border: 1px solid #00ff00;
  color: #00ff00;
  box-shadow: 0 0 15px rgba(0, 255, 0, 0.3);
}

.neon-status:not(.connected) {
  background: rgba(255, 0, 0, 0.2);
  border: 1px solid #ff0000;
  color: #ff0000;
  box-shadow: 0 0 15px rgba(255, 0, 0, 0.3);
}

.neon-panel {
  background: rgba(0, 0, 0, 0.4);
  border: 1px solid rgba(0, 255, 255, 0.3);
  border-radius: 15px;
  padding: 1.5rem;
  margin-bottom: 2rem;
  backdrop-filter: blur(15px);
  box-shadow: 0 8px 32px rgba(0, 255, 255, 0.1);
}

.settings-panel {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.setting-group {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.neon-label {
  color: #ffffff;
  font-weight: 500;
  text-shadow: 0 0 5px rgba(255, 255, 255, 0.3);
}

.neon-select {
  background: rgba(0, 0, 0, 0.5);
  border: 2px solid rgba(0, 255, 255, 0.5);
  color: #ffffff;
  padding: 0.7rem;
  border-radius: 10px;
  font-size: 1rem;
  backdrop-filter: blur(5px);
}

.neon-select:focus {
  outline: none;
  border-color: #00ffff;
  box-shadow: 0 0 15px rgba(0, 255, 255, 0.5);
}

.neon-checkbox {
  display: flex;
  align-items: center;
  cursor: pointer;
  position: relative;
  padding-left: 2rem;
}

.neon-checkbox input {
  position: absolute;
  opacity: 0;
  cursor: pointer;
}

.checkmark {
  position: absolute;
  left: 0;
  height: 20px;
  width: 20px;
  background: rgba(0, 0, 0, 0.5);
  border: 2px solid #00ffff;
  border-radius: 4px;
  transition: all 0.3s ease;
}

.neon-checkbox input:checked ~ .checkmark {
  background: #00ffff;
  box-shadow: 0 0 15px rgba(0, 255, 255, 0.5);
}

.checkmark:after {
  content: '';
  position: absolute;
  display: none;
  left: 5px;
  top: 1px;
  width: 6px;
  height: 12px;
  border: solid #000;
  border-width: 0 2px 2px 0;
  transform: rotate(45deg);
}

.neon-checkbox input:checked ~ .checkmark:after {
  display: block;
}

.neon-slider {
  -webkit-appearance: none;
  appearance: none;
  width: 100%;
  height: 8px;
  background: rgba(0, 0, 0, 0.5);
  border-radius: 5px;
  outline: none;
  border: 1px solid rgba(0, 255, 255, 0.3);
}

.neon-slider::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 20px;
  height: 20px;
  background: #00ffff;
  border-radius: 50%;
  cursor: pointer;
  box-shadow: 0 0 15px rgba(0, 255, 255, 0.5);
}

.neon-hint {
  color: #888;
  font-size: 0.9rem;
  font-style: italic;
}

.ai-avatar-section {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2rem;
  padding: 2rem;
}

.ai-avatar {
  position: relative;
  width: 200px;
  height: 200px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s ease;
}

.avatar-core {
  position: relative;
  width: 120px;
  height: 120px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 4rem;
  background: radial-gradient(circle, rgba(0, 255, 255, 0.1) 0%, transparent 70%);
  border-radius: 50%;
  z-index: 10;
}

.avatar-pulse {
  position: absolute;
  width: 100%;
  height: 100%;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(0, 255, 255, 0.3) 0%, transparent 70%);
  animation: pulse 2s ease-in-out infinite;
}

.avatar-rings {
  position: absolute;
  width: 100%;
  height: 100%;
}

.ring {
  position: absolute;
  border-radius: 50%;
  border: 2px solid rgba(0, 255, 255, 0.3);
  animation: rotate 4s linear infinite;
}

.ring-1 {
  width: 100%;
  height: 100%;
  animation-duration: 3s;
}

.ring-2 {
  width: 120%;
  height: 120%;
  top: -10%;
  left: -10%;
  animation-duration: 4s;
  animation-direction: reverse;
}

.ring-3 {
  width: 140%;
  height: 140%;
  top: -20%;
  left: -20%;
  animation-duration: 5s;
}

.ai-avatar.listening .avatar-pulse {
  animation: listening-pulse 1s ease-in-out infinite;
  background: radial-gradient(circle, rgba(0, 255, 0, 0.4) 0%, transparent 70%);
}

.ai-avatar.listening .ring {
  border-color: rgba(0, 255, 0, 0.5);
  animation-duration: 1s;
}

.ai-avatar.speaking .avatar-pulse {
  animation: speaking-pulse 0.5s ease-in-out infinite;
  background: radial-gradient(circle, rgba(255, 0, 255, 0.4) 0%, transparent 70%);
}

.ai-avatar.speaking .ring {
  border-color: rgba(255, 0, 255, 0.5);
}

.ai-avatar.processing .avatar-pulse {
  animation: processing-pulse 1.5s ease-in-out infinite;
  background: radial-gradient(circle, rgba(255, 255, 0, 0.4) 0%, transparent 70%);
}

.ai-avatar.processing .ring {
  border-color: rgba(255, 255, 0, 0.5);
}

.ai-status {
  text-align: center;
  margin: 1rem 0;
}

.neon-text {
  font-size: 1.2rem;
  font-weight: bold;
  text-shadow: 0 0 10px rgba(255, 255, 255, 0.5);
}

.status-listening {
  color: #00ff00;
  text-shadow: 0 0 15px rgba(0, 255, 0, 0.5);
}

.status-speaking {
  color: #ff00ff;
  text-shadow: 0 0 15px rgba(255, 0, 255, 0.5);
}

.status-processing {
  color: #ffff00;
  text-shadow: 0 0 15px rgba(255, 255, 0, 0.5);
}

.status-ready {
  color: #00ffff;
  text-shadow: 0 0 15px rgba(0, 255, 255, 0.5);
}

.audio-level-container {
  display: flex;
  align-items: center;
  gap: 1rem;
  margin-top: 1rem;
  justify-content: center;
}

.audio-level-bar {
  width: 200px;
  height: 10px;
  background: rgba(0, 0, 0, 0.5);
  border: 1px solid rgba(0, 255, 255, 0.3);
  border-radius: 5px;
  overflow: hidden;
}

.audio-level-fill {
  height: 100%;
  background: linear-gradient(90deg, #00ff00, #ffff00, #ff0000);
  transition: width 0.1s ease;
  border-radius: 5px;
  box-shadow: 0 0 10px rgba(0, 255, 0, 0.5);
}

.audio-level-text {
  color: #00ffff;
  font-weight: bold;
  min-width: 60px;
  text-align: center;
}

.neon-box {
  background: rgba(0, 0, 0, 0.3);
  border: 1px solid rgba(0, 255, 255, 0.4);
  border-radius: 12px;
  padding: 1.5rem;
  margin: 1rem 0;
  backdrop-filter: blur(10px);
  box-shadow: 0 4px 20px rgba(0, 255, 255, 0.1);
}

.transcription-section,
.response-section {
  width: 100%;
  max-width: 600px;
}

.transcription-header,
.response-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
}

.transcription-label,
.response-label {
  color: #00ffff;
  font-weight: bold;
  text-shadow: 0 0 10px rgba(0, 255, 255, 0.5);
}

.transcription-status,
.response-status {
  color: #ffff00;
  font-size: 0.9rem;
  animation: blink 1s infinite;
}

.transcription-text,
.response-text {
  color: #ffffff;
  line-height: 1.6;
  font-size: 1.1rem;
}

.neon-button-large {
  background: rgba(0, 255, 255, 0.1);
  border: 3px solid #00ffff;
  color: #00ffff;
  padding: 1.5rem 2rem;
  border-radius: 50px;
  cursor: pointer;
  font-weight: bold;
  font-size: 1.2rem;
  transition: all 0.3s ease;
  backdrop-filter: blur(10px);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  min-width: 200px;
}

.neon-button-large:hover:not(:disabled) {
  background: rgba(0, 255, 255, 0.2);
  box-shadow: 0 0 30px rgba(0, 255, 255, 0.6);
  transform: scale(1.05);
}

.neon-button-large.recording {
  border-color: #ff0000;
  color: #ff0000;
  background: rgba(255, 0, 0, 0.1);
  animation: recording-pulse 1s ease-in-out infinite;
}

.neon-button-large.processing {
  border-color: #ffff00;
  color: #ffff00;
  background: rgba(255, 255, 0, 0.1);
  animation: processing-pulse 1.5s ease-in-out infinite;
}

.button-icon {
  font-size: 2rem;
}

.button-text {
  font-size: 1rem;
}

.neon-message {
  padding: 1rem;
  margin: 0.5rem 0;
  border-radius: 10px;
  backdrop-filter: blur(5px);
}

.neon-message.user-message {
  background: rgba(0, 255, 0, 0.1);
  border-left: 4px solid #00ff00;
  margin-left: 2rem;
}

.neon-message.ai-message {
  background: rgba(0, 255, 255, 0.1);
  border-left: 4px solid #00ffff;
  margin-right: 2rem;
}

.message-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.5rem;
  font-size: 0.9rem;
}

.message-sender {
  font-weight: bold;
}

.message-time {
  color: #888;
}

.history-header {
  cursor: pointer;
  padding: 1rem;
  background: rgba(0, 255, 255, 0.05);
  border-radius: 10px;
  transition: all 0.3s ease;
}

.history-header:hover {
  background: rgba(0, 255, 255, 0.1);
}

@keyframes pulse {
  0% {
    transform: scale(1);
    opacity: 1;
  }
  50% {
    transform: scale(1.1);
    opacity: 0.7;
  }
  100% {
    transform: scale(1);
    opacity: 1;
  }
}

@keyframes rotate {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

@keyframes listening-pulse {
  0% {
    transform: scale(1);
    opacity: 0.6;
  }
  50% {
    transform: scale(1.2);
    opacity: 0.8;
  }
  100% {
    transform: scale(1);
    opacity: 0.6;
  }
}

@keyframes speaking-pulse {
  0% {
    transform: scale(1);
    opacity: 0.8;
  }
  25% {
    transform: scale(1.1);
    opacity: 1;
  }
  50% {
    transform: scale(1.2);
    opacity: 0.9;
  }
  75% {
    transform: scale(1.1);
    opacity: 1;
  }
  100% {
    transform: scale(1);
    opacity: 0.8;
  }
}

@keyframes processing-pulse {
  0% {
    transform: scale(1) rotate(0deg);
    opacity: 0.7;
  }
  50% {
    transform: scale(1.1) rotate(180deg);
    opacity: 1;
  }
  100% {
    transform: scale(1) rotate(360deg);
    opacity: 0.7;
  }
}

@keyframes recording-pulse {
  0% {
    box-shadow: 0 0 20px rgba(255, 0, 0, 0.5);
  }
  50% {
    box-shadow: 0 0 40px rgba(255, 0, 0, 0.8);
  }
  100% {
    box-shadow: 0 0 20px rgba(255, 0, 0, 0.5);
  }
}

@keyframes blink {
  0%,
  50% {
    opacity: 1;
  }
  51%,
  100% {
    opacity: 0.5;
  }
}

@media (max-width: 768px) {
  .voice-container {
    padding: 1rem;
  }

  .voice-header {
    flex-direction: column;
    gap: 1rem;
  }

  .ai-avatar {
    width: 150px;
    height: 150px;
  }

  .avatar-core {
    width: 90px;
    height: 90px;
    font-size: 3rem;
  }

  .neon-button-large {
    min-width: 150px;
    padding: 1rem 1.5rem;
  }

  .audio-level-bar {
    width: 150px;
  }
}
</style>
