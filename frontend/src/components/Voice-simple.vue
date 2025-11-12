<template>
  <div class="voice-container">
    <div class="voice-header">
      <h2>🎤 Voice Chat</h2>
      <div class="connection-status" :class="{ connected: isConnected }">
        {{ isConnected ? 'Connected' : 'Disconnected' }}
      </div>
    </div>

    <div class="voice-content">
      <div class="voice-controls">
        <div class="record-button-container">
          <button
            @click="toggleRecording"
            :class="{
              'record-button': true,
              recording: isRecording,
              processing: isProcessing,
            }"
            :disabled="!isConnected || isProcessing"
          >
            <div class="record-icon">
              {{ isProcessing ? '⏳' : isRecording ? '⏹️' : '🎤' }}
            </div>
            <div class="record-text">
              {{
                isProcessing ? 'Processing...' : isRecording ? 'Stop Recording' : 'Start Recording'
              }}
            </div>
          </button>
        </div>

        <div class="status-info">
          <p v-if="isRecording" class="recording-status">
            🔴 Recording... {{ recordingDuration }}s
          </p>
          <p v-else-if="isProcessing" class="processing-status">🔄 Processing your voice...</p>
          <p v-else class="ready-status">Ready to start voice chat</p>
        </div>
      </div>

      <div class="conversation-log">
        <h3>Conversation</h3>
        <div class="conversation-messages">
          <div
            v-for="message in voiceMessages"
            :key="message.id"
            class="voice-message"
            :class="{
              'user-voice': message.sender === 'user',
              'ai-voice': message.sender === 'ai',
            }"
          >
            <div class="message-content">
              <div class="message-header">
                <span class="sender">{{ message.sender === 'user' ? 'You' : 'CLIO' }}</span>
                <span class="timestamp">{{ formatTime(message.timestamp) }}</span>
              </div>
              <p class="message-text">{{ message.text }}</p>
              <div v-if="message.audioUrl" class="audio-player">
                <audio :src="message.audioUrl" controls></audio>
              </div>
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
        voiceMessages.value.push({
          id: Date.now(),
          text: response.transcription || 'AI Voice Response',
          sender: 'ai',
          timestamp: new Date(),
          audioUrl: response.audioUrl,
        })
        isProcessing.value = false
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

          // Stop all tracks
          stream.getTracks().forEach((track) => track.stop())
        }

        mediaRecorder.value.start()
        isRecording.value = true
        recordingDuration.value = 0

        // Start timer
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
      // Add user message
      voiceMessages.value.push({
        id: Date.now(),
        text: 'Voice message recorded',
        sender: 'user',
        timestamp: new Date(),
        audioUrl: URL.createObjectURL(audioBlob),
      })

      // Convert to base64 and send to server
      const reader = new FileReader()
      reader.onload = () => {
        const base64Audio = reader.result.split(',')[1]

        socket.value.emit('voiceMessage', {
          audio: base64Audio,
          userId: 'user-123', // TODO: Get from auth
          format: 'wav',
        })
      }
      reader.readAsDataURL(audioBlob)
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

      // Add welcome message
      voiceMessages.value.push({
        id: Date.now(),
        text: 'Welcome to voice chat! Click the microphone to start recording.',
        sender: 'ai',
        timestamp: new Date(),
      })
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
      toggleRecording,
      formatTime,
    }
  },
}
</script>

<style scoped>
.voice-container {
  max-width: 900px;
  margin: 0 auto;
  padding: 2rem;
}

.voice-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 2rem;
  padding: 1rem 1.5rem;
  background: white;
  border-radius: 10px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
}

.voice-header h2 {
  margin: 0;
  color: #333;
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

.voice-content {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 2rem;
}

.voice-controls {
  background: white;
  padding: 2rem;
  border-radius: 15px;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.1);
  text-align: center;
}

.record-button-container {
  margin-bottom: 2rem;
}

.record-button {
  width: 150px;
  height: 150px;
  border-radius: 50%;
  border: none;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  cursor: pointer;
  transition: all 0.3s ease;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
}

.record-button:hover:not(:disabled) {
  transform: scale(1.1);
  box-shadow: 0 10px 30px rgba(102, 126, 234, 0.4);
}

.record-button.recording {
  background: linear-gradient(135deg, #e74c3c 0%, #c0392b 100%);
  animation: pulse 1.5s infinite;
}

.record-button.processing {
  background: linear-gradient(135deg, #f39c12 0%, #e67e22 100%);
  animation: spin 2s linear infinite;
}

.record-button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.record-icon {
  font-size: 2rem;
}

.record-text {
  font-size: 0.9rem;
  font-weight: 600;
}

.status-info {
  padding: 1rem;
  border-radius: 10px;
  background: #f8f9fa;
}

.status-info p {
  margin: 0;
  font-weight: 600;
}

.recording-status {
  color: #e74c3c;
}

.processing-status {
  color: #f39c12;
}

.ready-status {
  color: #2ecc71;
}

.conversation-log {
  background: white;
  padding: 1.5rem;
  border-radius: 15px;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.1);
}

.conversation-log h3 {
  margin-top: 0;
  margin-bottom: 1.5rem;
  color: #333;
}

.conversation-messages {
  max-height: 400px;
  overflow-y: auto;
}

.voice-message {
  margin-bottom: 1.5rem;
  display: flex;
}

.user-voice {
  justify-content: flex-end;
}

.ai-voice {
  justify-content: flex-start;
}

.message-content {
  max-width: 80%;
  padding: 1rem;
  border-radius: 15px;
}

.user-voice .message-content {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
}

.ai-voice .message-content {
  background: #f8f9fa;
  color: #333;
}

.message-header {
  display: flex;
  justify-content: space-between;
  margin-bottom: 0.5rem;
  font-size: 0.8rem;
  opacity: 0.8;
}

.message-text {
  margin: 0 0 0.5rem 0;
  line-height: 1.4;
}

.audio-player {
  margin-top: 0.5rem;
}

.audio-player audio {
  width: 100%;
  height: 30px;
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

@keyframes spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

@media (max-width: 768px) {
  .voice-content {
    grid-template-columns: 1fr;
  }
}
</style>
