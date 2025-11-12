<template>
  <div class="voice-container">
    <div class="voice-header">
      <h2 class="neon-title">🤖 AI Voice Assistant</h2>
      <div class="header-controls">
        <button @click="showSettings = !showSettings" class="neon-button settings-button">
          ⚙️ {{ showSettings ? 'Hide' : 'Settings' }}
        </button>
        <div class="connection-status neon-status" :class="{ connected: isConnected }">
          {{ isConnected ? '🟢 Connected' : '🔴 Disconnected' }}
        </div>
      </div>
    </div>

    <div class="voice-content">
      <!-- Voice Settings Panel -->
      <div class="voice-settings neon-panel" v-if="showSettings">
        <div class="settings-panel">
          <h4 class="neon-subtitle">🔧 Voice Settings</h4>

          <div class="setting-group">
            <label class="neon-label">AI Voice:</label>
            <select v-model="selectedVoice" class="neon-select">
              <option value="nova">Nova (Friday-like, Professional Female)</option>
              <option value="echo">Echo (Deep Male, Authoritative)</option>
              <option value="alloy">Alloy (Neutral, Default)</option>
              <option value="fable">Fable (Warm Female)</option>
              <option value="onyx">Onyx (Male, Authoritative)</option>
              <option value="shimmer">Shimmer (Soft Female)</option>
            </select>
          </div>

          <div class="setting-group">
            <label class="neon-label neon-checkbox">
              <input type="checkbox" v-model="continuousListening" @change="toggleContinuousListening" />
              <span class="checkmark"></span>
              Continuous Listening Mode
            </label>
            <small class="neon-hint" v-if="continuousListening">Always listening for voice commands</small>
          </div>

          <div class="setting-group" v-if="continuousListening">
            <label class="neon-label">Voice Sensitivity: {{ voiceSensitivity }}%</label>
            <input
              type="range"
              min="10"
              max="90"
              v-model="voiceSensitivity"
              class="neon-slider"
            />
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
        <div class="ai-avatar" :class="{ 
          speaking: aiSpeaking, 
          listening: isListening, 
          processing: isProcessing,
          idle: !aiSpeaking && !isListening && !isProcessing 
        }">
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
            <span v-else-if="isProcessing" class="status-processing">🧠 Processing your message...</span>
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
              {{ currentTranscription || (isListening ? "Speak now..." : "") }}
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
            processing: isProcessing 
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
          <span class="neon-text">{{ showHistory ? '▼' : '▶' }} Conversation History ({{ voiceMessages.length }})</span>
        </div>
        <div class="history-content" v-if="showHistory">
          <div 
            v-for="message in voiceMessages"
            :key="message.id"
            class="history-message neon-message"
            :class="{ 'user-message': message.sender === 'user', 'ai-message': message.sender === 'ai' }"
          >
            <div class="message-header">
              <span class="message-sender">{{ message.sender === 'user' ? '👤 You' : '🤖 AI' }}</span>
              <span class="message-time">{{ formatTime(message.timestamp) }}</span>
            </div>
            <div class="message-content">{{ message.text }}</div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

          <div class="setting-group" v-if="autoDetection">
            <label>Silence Duration: {{ silenceDuration }}ms</label>
            <input
              type="range"
              min="500"
              max="3000"
              step="100"
              v-model="silenceDuration"
              @input="updateVoiceSettings"
            />
          </div>

          <div class="audio-level" v-if="isRecording && autoDetection">
            <label>Audio Level:</label>
            <div class="level-meter">
              <div class="level-bar" :style="{ width: audioLevel + '%' }"></div>
            </div>
            <span class="level-value">{{ Math.round(currentAudioLevel) }}dB</span>
          </div>
        </div>
      </div>

      <!-- Main Voice Interface -->
      <div class="voice-interface">
        <div class="ai-status" :class="{ speaking: aiSpeaking, listening: waitingForUser }">
          <div class="ai-avatar">
            <div class="ai-face">🤖</div>
            <div v-if="aiSpeaking" class="speaking-indicator">
              <div class="wave wave-1"></div>
              <div class="wave wave-2"></div>
              <div class="wave wave-3"></div>
            </div>
          </div>
          <div class="ai-status-text">
            <h3>CLIO</h3>
            <p v-if="currentAiMessage" class="current-message">{{ currentAiMessage }}</p>
            <p v-else-if="aiSpeaking" class="status-speaking">Speaking...</p>
            <p v-else-if="isProcessing" class="status-thinking">
              <span class="thinking-dots"> <span>.</span><span>.</span><span>.</span> </span>
              Thinking...
            </p>
            <p v-else-if="isRecording" class="status-listening">Listening...</p>
            <p v-else-if="waitingForUser" class="status-ready">Ready to chat</p>
            <p v-else class="status-idle">Say hello to start chatting</p>
          </div>
        </div>

        <!-- Continuous Listening Controls -->
        <div class="listening-controls">
          <button
            @click="toggleContinuousListening"
            :class="{
              'listening-toggle': true,
              'active': continuousListening,
              'disabled': !isConnected || isProcessing,
            }"
            :disabled="!isConnected || isProcessing"
          >
            <div class="button-content">
              <div class="listening-icon">
                <span v-if="continuousListening && voiceDetected" class="pulse-ring"></span>
                {{ continuousListening ? '🔴' : '⭕' }}
              </div>
              <div class="listening-text">
                {{
                  continuousListening
                    ? voiceDetected
                      ? 'Speaking...'
                      : 'Listening...'
                    : 'Start Listening'
                }}
              </div>
            </div>
          </button>
          
          <!-- Audio Level Indicator -->
          <div class="audio-level-indicator" v-if="continuousListening">
            <div class="level-bars">
              <div 
                v-for="i in 10" 
                :key="i" 
                class="level-bar"
                :class="{ 
                  active: audioLevel > (i * 10), 
                  speaking: voiceDetected && audioLevel > (i * 10) 
                }"
              ></div>
            </div>
            <div class="threshold-line" :style="{ left: ((silenceThreshold + 60) / 50 * 100) + '%' }"></div>
          </div>
        </div>

        <!-- Live Transcription -->
        <div class="live-transcription" v-if="currentTranscription || isRecording">
          <div class="transcription-label">You said:</div>
          <div
            class="transcription-text"
            :class="{ recording: isRecording, processing: isProcessing }"
          >
            {{ currentTranscription || (isRecording ? 'Speak now...' : 'Processing...') }}
          </div>
        </div>
      </div>

      <!-- Conversation History (Minimized) -->
      <div class="conversation-history" v-if="voiceMessages.length > 0">
        <button @click="showHistory = !showHistory" class="history-toggle">
          {{ showHistory ? '▼' : '▶' }} Conversation History ({{ voiceMessages.length }})
        </button>

        <div v-if="showHistory" class="history-messages">
          <div
            v-for="message in voiceMessages"
            :key="message.id"
            class="history-message"
            :class="{ 'user-message': message.sender === 'user' }"
          >
            <div class="message-content">
              <span class="sender">{{ message.sender === 'user' ? 'You' : 'CLIO' }}</span>
              <p>{{ message.text }}</p>
              <span class="time">{{ formatTime(message.timestamp) }}</span>
            </div>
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
      socket.value = io('http://localhost:3000')

      socket.value.on('connect', () => {
        isConnected.value = true
        console.log('Connected to voice server')
      })

      socket.value.on('disconnect', () => {
        isConnected.value = false
        console.log('Disconnected from voice server')
      })

      socket.value.on('voiceResponse', (response) => {
        isProcessing.value = false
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
        }

        // Reset for next interaction
        setTimeout(() => {
          currentTranscription.value = ''
          currentAiMessage.value = ''
          
          // In continuous mode, reset to listening state
          if (continuousListening.value) {
            voiceDetected.value = false
            waitingForUser.value = false
          } else {
            waitingForUser.value = true
          }
        }, 2000)
      })
    }

    const toggleRecording = async () => {
      if (isRecording.value) {
        stopRecording()
      } else {
        await startRecording()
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
          stopAudioAnalysis()
        }

        mediaRecorder.value.start()
        isRecording.value = true
        waitingForUser.value = false
        recordingDuration.value = 0
        currentTranscription.value = ''

        // Start audio analysis for auto-detection
        if (autoDetection.value) {
          startAudioAnalysis(stream)
        }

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

        stopAudioAnalysis()
      }
    }

    const processVoiceInput = (audioBlob) => {
      const reader = new FileReader()
      reader.onload = () => {
        const base64Audio = reader.result.split(',')[1]

        socket.value.emit('voiceMessage', {
          audio: base64Audio,
          userId: 'user-123',
          format: 'wav',
          voice: selectedVoice.value,
        })
      }
      reader.readAsDataURL(audioBlob)
    }

    const playAiResponse = (audioUrl) => {
      aiSpeaking.value = true
      const audio = new Audio(audioUrl)

      audio.onended = () => {
        aiSpeaking.value = false
      }

      audio.onerror = () => {
        aiSpeaking.value = false
        console.error('Error playing AI response audio')
      }

      audio.play().catch((error) => {
        console.error('Error playing audio:', error)
        aiSpeaking.value = false
      })
    }

    const formatTime = (date) => {
      return new Intl.DateTimeFormat('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      }).format(date)
    }

    // Audio level analysis for auto-detection
    const startAudioAnalysis = (stream) => {
      audioContext.value = new (window.AudioContext || window.webkitAudioContext)()
      analyser.value = audioContext.value.createAnalyser()
      const source = audioContext.value.createMediaStreamSource(stream)

      analyser.value.fftSize = 256
      analyser.value.smoothingTimeConstant = 0.8
      source.connect(analyser.value)

      const dataArray = new Uint8Array(analyser.value.frequencyBinCount)

      const updateAudioLevel = () => {
        if (analyser.value && isRecording.value) {
          analyser.value.getByteFrequencyData(dataArray)

          // Calculate RMS (Root Mean Square) for audio level
          let sum = 0
          for (let i = 0; i < dataArray.length; i++) {
            sum += dataArray[i] * dataArray[i]
          }
          const rms = Math.sqrt(sum / dataArray.length)

          // Convert to decibels
          const db = 20 * Math.log10(rms / 255)
          currentAudioLevel.value = isFinite(db) ? db : -100
          audioLevel.value = Math.max(0, ((currentAudioLevel.value + 100) / 100) * 100)

          // Auto-detection logic
          if (autoDetection.value && isRecording.value) {
            if (currentAudioLevel.value < silenceThreshold.value) {
              // Start silence timer if not already running
              if (!silenceTimer.value) {
                silenceTimer.value = setTimeout(() => {
                  if (isRecording.value) {
                    stopRecording()
                  }
                }, silenceDuration.value)
              }
            } else {
              // Clear silence timer if sound detected
              if (silenceTimer.value) {
                clearTimeout(silenceTimer.value)
                silenceTimer.value = null
              }
            }
          }

          requestAnimationFrame(updateAudioLevel)
        }
      }

      updateAudioLevel()
    }

    const stopAudioAnalysis = () => {
      if (silenceTimer.value) {
        clearTimeout(silenceTimer.value)
        silenceTimer.value = null
      }
      if (audioContext.value) {
        audioContext.value.close()
        audioContext.value = null
        analyser.value = null
      }
      currentAudioLevel.value = -100
      audioLevel.value = 0
    }

    // Continuous listening functions
    const toggleContinuousListening = () => {
      if (continuousListening.value) {
        stopContinuousListening()
      } else {
        startContinuousListening()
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
        continuousListening.value = true
        voiceDetected.value = false
        waitingForUser.value = false

        // Set up audio analysis for voice detection
        setupContinuousAudioAnalysis(stream)

        console.log('Continuous listening started')
      } catch (error) {
        console.error('Error accessing microphone:', error)
        alert('Could not access microphone. Please check permissions.')
      }
    }

    const stopContinuousListening = () => {
      continuousListening.value = false
      voiceDetected.value = false
      waitingForUser.value = true

      // Stop any ongoing recording
      if (continuousRecorder.value && isRecording.value) {
        continuousRecorder.value.stop()
      }

      // Stop media stream
      if (mediaStream.value) {
        mediaStream.value.getTracks().forEach((track) => track.stop())
        mediaStream.value = null
      }

      // Clear timers
      if (voiceActivityTimer.value) {
        clearTimeout(voiceActivityTimer.value)
        voiceActivityTimer.value = null
      }

      stopAudioAnalysis()
      isRecording.value = false
      isProcessing.value = false
      currentTranscription.value = ''

      console.log('Continuous listening stopped')
    }

    const setupContinuousAudioAnalysis = (stream) => {
      audioContext.value = new (window.AudioContext || window.webkitAudioContext)()
      const source = audioContext.value.createMediaStreamSource(stream)
      analyser.value = audioContext.value.createAnalyser()

      analyser.value.fftSize = 256
      analyser.value.smoothingTimeConstant = 0.8
      source.connect(analyser.value)

      const dataArray = new Uint8Array(analyser.value.frequencyBinCount)

      const detectVoiceActivity = () => {
        if (!continuousListening.value) return

        analyser.value.getByteFrequencyData(dataArray)

        let sum = 0
        for (let i = 0; i < dataArray.length; i++) {
          sum += dataArray[i] * dataArray[i]
        }
        const rms = Math.sqrt(sum / dataArray.length)
        const db = 20 * Math.log10(rms / 255)
        currentAudioLevel.value = isFinite(db) ? db : -100
        audioLevel.value = Math.max(0, ((currentAudioLevel.value + 100) / 100) * 100)

        const isSpeaking = currentAudioLevel.value > silenceThreshold.value

        // Voice activity detection logic
        if (isSpeaking && !voiceDetected.value && !isRecording.value && !isProcessing.value) {
          // Start recording when voice is detected
          voiceDetected.value = true
          startVoiceRecording()
        } else if (!isSpeaking && voiceDetected.value && isRecording.value) {
          // Start silence timer
          if (!voiceActivityTimer.value) {
            voiceActivityTimer.value = setTimeout(() => {
              if (voiceDetected.value && isRecording.value) {
                stopVoiceRecording()
              }
            }, maxSilenceTime.value)
          }
        } else if (isSpeaking && voiceActivityTimer.value) {
          // Clear silence timer if speaking again
          clearTimeout(voiceActivityTimer.value)
          voiceActivityTimer.value = null
        }

        requestAnimationFrame(detectVoiceActivity)
      }

      detectVoiceActivity()
    }

    const startVoiceRecording = () => {
      if (!mediaStream.value || isRecording.value) return

      try {
        audioChunks.value = []
        continuousRecorder.value = new MediaRecorder(mediaStream.value, {
          mimeType: 'audio/webm;codecs=opus',
        })

        continuousRecorder.value.ondataavailable = (event) => {
          if (event.data.size > 0) {
            audioChunks.value.push(event.data)
          }
        }

        continuousRecorder.value.onstop = () => {
          const audioBlob = new Blob(audioChunks.value, { type: 'audio/webm' })
          
          // Only process if recording was long enough
          const recordingLength = Date.now() - recordingStartTime.value
          if (recordingLength >= minRecordingLength.value) {
            processVoiceInput(audioBlob)
          } else {
            // Reset state for next recording
            voiceDetected.value = false
            isRecording.value = false
            currentTranscription.value = ''
          }
        }

        continuousRecorder.value.start(100) // Collect data every 100ms
        isRecording.value = true
        recordingStartTime.value = Date.now()
        currentTranscription.value = ''

        console.log('Voice recording started')
      } catch (error) {
        console.error('Error starting voice recording:', error)
        voiceDetected.value = false
      }
    }

    const stopVoiceRecording = () => {
      if (continuousRecorder.value && isRecording.value) {
        continuousRecorder.value.stop()
        voiceDetected.value = false
        isRecording.value = false
        isProcessing.value = true

        if (voiceActivityTimer.value) {
          clearTimeout(voiceActivityTimer.value)
          voiceActivityTimer.value = null
        }

        console.log('Voice recording stopped')
      }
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
      
      // Clean up continuous listening
      if (continuousListening.value) {
        stopContinuousListening()
      }
      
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
      autoDetection,
      silenceThreshold,
      silenceDuration,
      audioLevel,
      currentAudioLevel,
      continuousListening,
      voiceDetected,
      toggleRecording,
      toggleContinuousListening,
      formatTime,
    }
  },
}
</script>

<style scoped>
.voice-container {
  max-width: 800px;
  margin: 0 auto;
  padding: 2rem;
  min-height: calc(100vh - 120px);
}

.voice-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 2rem;
  padding: 1rem 1.5rem;
  background: white;
  border-radius: 15px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
}

.voice-header h2 {
  margin: 0;
  color: #333;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.connection-status {
  padding: 0.5rem 1rem;
  border-radius: 20px;
  background: rgba(231, 76, 60, 0.1);
  color: #e74c3c;
  font-size: 0.9rem;
  font-weight: 600;
}

.connection-status.connected {
  background: rgba(46, 204, 113, 0.1);
  color: #2ecc71;
}

.voice-interface {
  background: white;
  border-radius: 25px;
  padding: 2rem;
  box-shadow: 0 8px 30px rgba(0, 0, 0, 0.1);
  text-align: center;
  margin-bottom: 2rem;
}

.ai-status {
  margin-bottom: 3rem;
}

.ai-avatar {
  position: relative;
  display: inline-block;
  margin-bottom: 1rem;
}

.ai-face {
  font-size: 4rem;
  display: block;
  margin-bottom: 0.5rem;
  transition: transform 0.3s ease;
}

.ai-status.speaking .ai-face {
  transform: scale(1.1);
}

.speaking-indicator {
  display: flex;
  justify-content: center;
  gap: 0.3rem;
  position: absolute;
  bottom: -0.5rem;
  left: 50%;
  transform: translateX(-50%);
}

.wave {
  width: 4px;
  height: 20px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 2px;
  animation: wave 1.4s ease-in-out infinite;
}

.wave-1 {
  animation-delay: 0s;
}
.wave-2 {
  animation-delay: 0.2s;
}
.wave-3 {
  animation-delay: 0.4s;
}

@keyframes wave {
  0%,
  100% {
    height: 8px;
  }
  50% {
    height: 20px;
  }
}

.ai-status-text h3 {
  margin: 0 0 0.5rem 0;
  color: #333;
  font-size: 1.5rem;
}

.current-message {
  font-size: 1.1rem;
  color: #333;
  margin: 0;
  padding: 1rem;
  background: #f8f9fa;
  border-radius: 15px;
  line-height: 1.4;
}

.status-speaking {
  color: #667eea;
  font-weight: 600;
  margin: 0;
}

.status-thinking {
  color: #f39c12;
  font-weight: 600;
  margin: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
}

.thinking-dots span {
  animation: thinking 1.4s ease-in-out infinite;
}

.thinking-dots span:nth-child(2) {
  animation-delay: 0.2s;
}
.thinking-dots span:nth-child(3) {
  animation-delay: 0.4s;
}

@keyframes thinking {
  0%,
  60%,
  100% {
    opacity: 0.3;
  }
  30% {
    opacity: 1;
  }
}

.status-listening {
  color: #e74c3c;
  font-weight: 600;
  margin: 0;
}

.status-ready {
  color: #2ecc71;
  font-weight: 600;
  margin: 0;
}

.status-idle {
  color: #666;
  margin: 0;
}

.record-section {
  margin: 2rem 0;
}

.record-button-real {
  width: 120px;
  height: 120px;
  border-radius: 50%;
  border: none;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  cursor: pointer;
  transition: all 0.3s ease;
  position: relative;
  overflow: hidden;
}

.record-button-real:hover:not(.disabled) {
  transform: scale(1.1);
  box-shadow: 0 10px 30px rgba(102, 126, 234, 0.4);
}

.record-button-real.recording {
  background: linear-gradient(135deg, #e74c3c 0%, #c0392b 100%);
}

.record-button-real.processing {
  background: linear-gradient(135deg, #f39c12 0%, #e67e22 100%);
  animation: pulse 1.5s infinite;
}

.record-button-real.disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.pulse-ring {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 100%;
  height: 100%;
  border: 3px solid rgba(255, 255, 255, 0.6);
  border-radius: 50%;
  animation: pulse-ring 1.5s infinite;
}

@keyframes pulse-ring {
  0% {
    transform: translate(-50%, -50%) scale(1);
    opacity: 1;
  }
  100% {
    transform: translate(-50%, -50%) scale(1.5);
    opacity: 0;
  }
}

.button-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
}

.record-icon-real {
  font-size: 2rem;
  margin-bottom: 0.5rem;
  position: relative;
}

.record-text-real {
  font-size: 0.8rem;
  font-weight: 600;
  text-align: center;
  line-height: 1.2;
}

.live-transcription {
  margin-top: 2rem;
  padding: 1.5rem;
  background: #f8f9fa;
  border-radius: 15px;
  text-align: left;
}

.transcription-label {
  font-size: 0.9rem;
  color: #666;
  font-weight: 600;
  margin-bottom: 0.5rem;
}

.transcription-text {
  font-size: 1.1rem;
  color: #333;
  min-height: 1.5rem;
  line-height: 1.4;
}

.transcription-text.recording {
  color: #e74c3c;
  font-style: italic;
}

.transcription-text.processing {
  color: #f39c12;
  font-style: italic;
}

.conversation-history {
  background: white;
  border-radius: 15px;
  padding: 1rem;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.1);
}

.history-toggle {
  width: 100%;
  padding: 1rem;
  background: none;
  border: none;
  color: #667eea;
  font-weight: 600;
  cursor: pointer;
  text-align: left;
  border-radius: 10px;
  transition: background-color 0.3s ease;
}

.history-toggle:hover {
  background: #f8f9fa;
}

.history-messages {
  max-height: 300px;
  overflow-y: auto;
  padding-top: 1rem;
}

.history-message {
  margin-bottom: 1rem;
  display: flex;
}

.history-message.user-message {
  justify-content: flex-end;
}

.history-message .message-content {
  max-width: 70%;
  padding: 0.8rem 1rem;
  border-radius: 15px;
  background: #f8f9fa;
}

.history-message.user-message .message-content {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
}

.history-message .sender {
  font-size: 0.8rem;
  font-weight: 600;
  opacity: 0.8;
}

.history-message p {
  margin: 0.3rem 0;
  line-height: 1.3;
}

.history-message .time {
  font-size: 0.7rem;
  opacity: 0.6;
}

@keyframes pulse {
  0%,
  100% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.05);
  }
}

@media (max-width: 768px) {
  .voice-container {
    padding: 1rem;
  }

  .voice-interface {
    padding: 1.5rem;
  }

  .record-button-real {
    width: 100px;
    height: 100px;
  }
}

/* Continuous Listening Styles */
.listening-controls {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1.5rem;
  margin-bottom: 2rem;
}

.listening-toggle {
  width: 120px;
  height: 120px;
  border-radius: 50%;
  border: none;
  background: linear-gradient(135deg, #3498db 0%, #2980b9 100%);
  color: white;
  cursor: pointer;
  position: relative;
  transition: all 0.3s ease;
  box-shadow: 0 4px 15px rgba(52, 152, 219, 0.3);
}

.listening-toggle:hover:not(.disabled) {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(52, 152, 219, 0.4);
}

.listening-toggle.active {
  background: linear-gradient(135deg, #e74c3c 0%, #c0392b 100%);
  box-shadow: 0 4px 15px rgba(231, 76, 60, 0.3);
  animation: pulse 2s infinite;
}

.listening-toggle.disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.listening-icon {
  font-size: 2.5rem;
  margin-bottom: 0.5rem;
  position: relative;
}

.listening-text {
  font-size: 0.9rem;
  font-weight: 600;
  text-align: center;
  line-height: 1.2;
}

.audio-level-indicator {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  width: 200px;
  position: relative;
}

.level-bars {
  display: flex;
  justify-content: center;
  align-items: end;
  gap: 2px;
  height: 30px;
  width: 100%;
  padding: 0 10px;
  position: relative;
}

.level-bar {
  flex: 1;
  background: rgba(189, 195, 199, 0.3);
  border-radius: 2px 2px 0 0;
  height: 5px;
  transition: all 0.1s ease;
}

.level-bar.active {
  background: linear-gradient(to top, #2ecc71, #27ae60);
  height: 15px;
}

.level-bar.speaking {
  background: linear-gradient(to top, #e74c3c, #c0392b);
  height: 25px;
  animation: voice-activity 0.3s ease-in-out infinite alternate;
}

.threshold-line {
  position: absolute;
  top: 0;
  height: 100%;
  width: 2px;
  background: #f39c12;
  border-radius: 1px;
  transition: left 0.3s ease;
}

.threshold-line::after {
  content: 'Threshold';
  position: absolute;
  top: -20px;
  left: -25px;
  font-size: 0.7rem;
  color: #f39c12;
  font-weight: 600;
}

@keyframes voice-activity {
  0% { transform: scaleY(1); }
  100% { transform: scaleY(1.2); }
}

@media (max-width: 768px) {
  .listening-toggle {
    width: 100px;
    height: 100px;
  }
  
  .listening-icon {
    font-size: 2rem;
  }
  
  .audio-level-indicator {
    width: 150px;
  }
}
</style>
