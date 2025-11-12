<template>
  <div class="voice-container">
    <div class="voice-header">
      <h2>🎤 Real-time Voice Chat</h2>
      <div class="connection-status" :class="{ connected: isConnected }">
        {{ isConnected ? 'Connected' : 'Disconnected' }}
      </div>
    </div>

    <div class="voice-content">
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

        <!-- Record Button -->
        <div class="record-section">
          <button
            @click="toggleRecording"
            :class="{
              'record-button-real': true,
              recording: isRecording,
              processing: isProcessing,
              disabled: !isConnected || isProcessing,
            }"
            :disabled="!isConnected || isProcessing"
          >
            <div class="button-content">
              <div class="record-icon-real">
                <span v-if="isRecording" class="pulse-ring"></span>
                {{ isProcessing ? '⏳' : isRecording ? '⏹️' : '🎤' }}
              </div>
              <div class="record-text-real">
                {{
                  isProcessing
                    ? 'Processing...'
                    : isRecording
                    ? `Recording... ${recordingDuration}s`
                    : 'Tap to Talk'
                }}
              </div>
            </div>
          </button>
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
          waitingForUser.value = true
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
      const reader = new FileReader()
      reader.onload = () => {
        const base64Audio = reader.result.split(',')[1]

        socket.value.emit('voiceMessage', {
          audio: base64Audio,
          userId: 'user-123',
          format: 'wav',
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

    onMounted(() => {
      initializeSocket()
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
      toggleRecording,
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
</style>
