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
            <label class="neon-label"
              >Min Speech Duration: {{ audioStore.minSpeechDuration }}ms</label
            >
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
            <span v-if="!mainStore.isConnected" class="status-disconnected"
              >❌ Disconnected from server</span
            >
            <span v-else-if="mainStore.isProcessing" class="status-processing"
              >🧠 Processing your message...</span
            >
            <span v-else-if="mainStore.aiSpeaking" class="status-speaking">🗣️ AI is speaking</span>
            <span v-else-if="mainStore.isListening" class="status-listening"
              >👂 Listening for speech...</span
            >
            <span v-else-if="mainStore.continuousListening" class="status-ready"
              >🎤 Ready to listen</span
            >
            <span v-else class="status-idle">💤 Idle - Enable continuous listening</span>
          </div>

          <!-- Audio Level Indicator -->
          <div class="audio-level-container" v-if="mainStore.continuousListening">
            <div class="audio-level-bar">
              <div
                class="audio-level-fill"
                :style="{ width: audioStore.audioLevelPercentage + '%' }"
              ></div>
            </div>
            <span class="audio-level-text">{{ Math.round(audioStore.currentAudioLevel) }}dB</span>
          </div>
        </div>

        <!-- Live Transcription -->
        <div
          class="transcription-section"
          v-if="mainStore.currentTranscription || mainStore.isListening"
        >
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

<script setup>
import { onMounted, onUnmounted } from 'vue'
import { useMainStore } from '../stores/modules/main/index.js'
import { useAudioStore } from '../stores/modules/audio/index.js'
import { useAuthStore } from '../stores/modules/auth/index.js'

// ===== STORES =====
const mainStore = useMainStore()
const audioStore = useAudioStore()
const userStore = useAuthStore() // Now using the auth store

// ===== METHODS =====

const handleContinuousListeningToggle = async () => {
  try {
    if (mainStore.continuousListening) {
      await mainStore.startContinuousListening()
    } else {
      mainStore.stopContinuousListening()
    }
  } catch (error) {
    console.error('Error toggling continuous listening:', error)
    alert('Error accessing microphone. Please check permissions.')
    mainStore.continuousListening = false
  }
}

const toggleManualRecording = async () => {
  // Manual recording for non-continuous mode
  if (!mainStore.isRecording) {
    try {
      const stream = await audioStore.requestMicrophoneAccess()

      audioStore.startRecording(
        stream,
        null, // onDataAvailable
        (audioBlob) => {
          mainStore.sendVoiceMessage(audioBlob)
        },
        (error) => {
          console.error('Recording error:', error)
          mainStore.isRecording = false
        }
      )

      mainStore.isRecording = true
    } catch (error) {
      console.error('Error starting manual recording:', error)
      alert('Could not access microphone. Please check permissions.')
    }
  } else {
    audioStore.stopRecording()
    mainStore.isRecording = false
  }
}

const formatTime = (timestamp) => {
  return new Date(timestamp).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  })
}

// ===== LIFECYCLE =====

onMounted(async () => {
  try {
    // Initialize user session (guest mode for now)
    await userStore.initializeSession()

    // Initialize socket connection
    await mainStore.initializeSocket()

    console.log('Voice component mounted, user session and socket initialized')
  } catch (error) {
    console.error('Error initializing voice component:', error)
  }
})

onUnmounted(() => {
  // Cleanup when component is destroyed
  mainStore.cleanup()
  audioStore.cleanup()
  console.log('Voice component unmounted and cleaned up')
})
</script>

<style scoped>
/* ===== NEON CYBERPUNK THEME ===== */

.voice-container {
  min-height: calc(100vh - var(--navbar-height, 80px)); /* Account for navbar height */
  background: linear-gradient(
    135deg,
    rgba(0, 13, 26, 0.95) 0%,
    rgba(0, 26, 51, 0.9) 50%,
    rgba(0, 39, 77, 0.95) 100%
  );
  color: #00ffff;
  font-family: 'Monaco', 'Consolas', monospace;
  padding: 20px;
  position: relative;
  overflow: hidden;
}

.voice-container::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: radial-gradient(circle at 20% 20%, rgba(0, 255, 255, 0.03) 0%, transparent 50%),
    radial-gradient(circle at 80% 80%, rgba(255, 0, 255, 0.03) 0%, transparent 50%),
    linear-gradient(90deg, transparent 49%, rgba(0, 255, 255, 0.05) 50%, transparent 51%);
  pointer-events: none;
  z-index: 0;
}

.voice-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 30px;
  position: relative;
  z-index: 1;
}

.neon-title {
  font-size: 2.5rem;
  font-weight: 700;
  color: #00ffff;
  text-shadow: 0 0 10px #00ffff, 0 0 20px #00ffff, 0 0 40px #00ffff;
  margin: 0;
  animation: neonGlow 2s ease-in-out infinite alternate;
}

@keyframes neonGlow {
  from {
    text-shadow: 0 0 10px #00ffff, 0 0 20px #00ffff, 0 0 40px #00ffff;
  }
  to {
    text-shadow: 0 0 15px #00ffff, 0 0 25px #00ffff, 0 0 50px #00ffff;
  }
}

.header-controls {
  display: flex;
  align-items: center;
  gap: 20px;
}

.connection-status {
  padding: 8px 16px;
  border: 1px solid rgba(255, 0, 255, 0.5);
  border-radius: 8px;
  background: rgba(0, 0, 0, 0.3);
  backdrop-filter: blur(10px);
  transition: all 0.3s ease;
}

.connection-status.connected {
  border-color: #00ff00;
  box-shadow: 0 0 20px rgba(0, 255, 0, 0.3);
}

.neon-button {
  background: linear-gradient(45deg, rgba(0, 255, 255, 0.1), rgba(255, 0, 255, 0.1));
  border: 1px solid #00ffff;
  color: #00ffff;
  padding: 10px 20px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s ease;
  backdrop-filter: blur(10px);
  position: relative;
  overflow: hidden;
}

.neon-button::before {
  content: '';
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(0, 255, 255, 0.2), transparent);
  transition: left 0.5s;
}

.neon-button:hover::before {
  left: 100%;
}

.neon-button:hover {
  box-shadow: 0 0 20px rgba(0, 255, 255, 0.5), inset 0 0 20px rgba(0, 255, 255, 0.1);
  border-color: #ff00ff;
  color: #ff00ff;
}

.voice-content {
  position: relative;
  z-index: 1;
}

.neon-panel {
  background: rgba(0, 20, 40, 0.8);
  border: 1px solid rgba(0, 255, 255, 0.3);
  border-radius: 12px;
  padding: 25px;
  margin-bottom: 30px;
  backdrop-filter: blur(15px);
  box-shadow: 0 8px 32px rgba(0, 255, 255, 0.1), inset 0 1px 0 rgba(255, 255, 255, 0.1);
}

.settings-panel {
  display: grid;
  gap: 20px;
}

.neon-subtitle {
  color: #ff00ff;
  font-size: 1.4rem;
  margin: 0 0 20px 0;
  text-shadow: 0 0 10px #ff00ff;
}

.setting-group {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.neon-label {
  color: #00ffff;
  font-weight: 600;
  font-size: 1rem;
}

.neon-select,
.neon-slider {
  background: rgba(0, 40, 80, 0.8);
  border: 1px solid rgba(0, 255, 255, 0.4);
  color: #00ffff;
  padding: 10px;
  border-radius: 6px;
  backdrop-filter: blur(10px);
}

.neon-select:focus,
.neon-slider:focus {
  outline: none;
  border-color: #ff00ff;
  box-shadow: 0 0 15px rgba(255, 0, 255, 0.3);
}

.neon-checkbox {
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
}

.neon-checkbox input[type='checkbox'] {
  appearance: none;
  width: 20px;
  height: 20px;
  border: 2px solid #00ffff;
  border-radius: 4px;
  background: transparent;
  cursor: pointer;
  position: relative;
}

.neon-checkbox input[type='checkbox']:checked {
  background: #00ffff;
  box-shadow: 0 0 10px #00ffff;
}

.neon-checkbox input[type='checkbox']:checked::after {
  content: '✓';
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  color: #000;
  font-weight: bold;
}

.neon-hint {
  color: rgba(0, 255, 255, 0.7);
  font-size: 0.85rem;
  font-style: italic;
}

/* AI Avatar Styles */
.ai-avatar-section {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 30px;
  margin: 40px 0;
}

.ai-avatar {
  position: relative;
  width: 200px;
  height: 200px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.4s ease;
}

.avatar-core {
  position: relative;
  width: 120px;
  height: 120px;
  background: radial-gradient(circle, rgba(0, 255, 255, 0.2), rgba(255, 0, 255, 0.1));
  border: 2px solid #00ffff;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 4rem;
  backdrop-filter: blur(20px);
  z-index: 2;
}

.avatar-pulse {
  position: absolute;
  width: 100%;
  height: 100%;
  border: 2px solid rgba(0, 255, 255, 0.5);
  border-radius: 50%;
  animation: pulse 2s ease-in-out infinite;
}

.avatar-rings {
  position: absolute;
  width: 200px;
  height: 200px;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
}

.ring {
  position: absolute;
  border: 1px solid rgba(0, 255, 255, 0.3);
  border-radius: 50%;
  animation: rotate 10s linear infinite;
}

.ring-1 {
  width: 140px;
  height: 140px;
  top: 30px;
  left: 30px;
  animation-duration: 8s;
}

.ring-2 {
  width: 170px;
  height: 170px;
  top: 15px;
  left: 15px;
  animation-duration: 12s;
  animation-direction: reverse;
}

.ring-3 {
  width: 200px;
  height: 200px;
  top: 0;
  left: 0;
  animation-duration: 16s;
}

@keyframes pulse {
  0%,
  100% {
    transform: scale(1);
    opacity: 0.7;
  }
  50% {
    transform: scale(1.05);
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

.ai-avatar.speaking {
  animation: speaking 0.5s ease-in-out infinite alternate;
}

.ai-avatar.listening .avatar-core {
  box-shadow: 0 0 30px rgba(0, 255, 0, 0.6);
  border-color: #00ff00;
}

.ai-avatar.processing .avatar-core {
  box-shadow: 0 0 30px rgba(255, 255, 0, 0.6);
  border-color: #ffff00;
}

.ai-avatar.idle .avatar-core {
  opacity: 0.7;
}

@keyframes speaking {
  from {
    transform: scale(1);
  }
  to {
    transform: scale(1.1);
  }
}

/* Status and Audio Levels */
.ai-status {
  text-align: center;
  min-height: 80px;
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.status-text {
  font-size: 1.2rem;
  font-weight: 600;
}

.status-listening {
  color: #00ff00;
  text-shadow: 0 0 10px #00ff00;
}
.status-speaking {
  color: #ff00ff;
  text-shadow: 0 0 10px #ff00ff;
}
.status-processing {
  color: #ffff00;
  text-shadow: 0 0 10px #ffff00;
}
.status-ready {
  color: #00ffff;
  text-shadow: 0 0 10px #00ffff;
}
.status-disconnected {
  color: #ff0000;
  text-shadow: 0 0 10px #ff0000;
}
.status-idle {
  color: rgba(255, 255, 255, 0.5);
}

.audio-level-container {
  display: flex;
  align-items: center;
  gap: 15px;
  justify-content: center;
}

.audio-level-bar {
  width: 200px;
  height: 8px;
  background: rgba(0, 0, 0, 0.3);
  border-radius: 4px;
  overflow: hidden;
  border: 1px solid rgba(0, 255, 255, 0.3);
}

.audio-level-fill {
  height: 100%;
  background: linear-gradient(90deg, #00ff00, #ffff00, #ff0000);
  transition: width 0.1s ease;
  border-radius: 4px;
}

.audio-level-text {
  color: #00ffff;
  font-size: 0.9rem;
  min-width: 60px;
}

/* Message Boxes */
.neon-box {
  background: rgba(0, 30, 60, 0.8);
  border: 1px solid rgba(0, 255, 255, 0.3);
  border-radius: 10px;
  padding: 20px;
  margin: 15px 0;
  backdrop-filter: blur(10px);
  transition: all 0.3s ease;
}

.neon-box:hover {
  border-color: #ff00ff;
  box-shadow: 0 0 20px rgba(255, 0, 255, 0.2);
}

.transcription-header,
.response-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
  font-weight: 600;
}

.transcription-label,
.response-label {
  color: #00ffff;
}

.transcription-status,
.response-status {
  color: #ff00ff;
  font-size: 0.9rem;
  animation: blink 1s infinite;
}

@keyframes blink {
  0%,
  50% {
    opacity: 1;
  }
  51%,
  100% {
    opacity: 0.3;
  }
}

.transcription-text,
.response-text {
  font-size: 1.1rem;
  line-height: 1.6;
  color: #fff;
}

/* Controls */
.voice-controls {
  display: flex;
  justify-content: center;
  margin: 40px 0;
}

.neon-button-large {
  background: linear-gradient(45deg, rgba(0, 255, 255, 0.1), rgba(255, 0, 255, 0.1));
  border: 2px solid #00ffff;
  color: #00ffff;
  padding: 20px 40px;
  border-radius: 15px;
  cursor: pointer;
  transition: all 0.3s ease;
  backdrop-filter: blur(15px);
  font-size: 1.1rem;
  font-weight: 600;
  position: relative;
  overflow: hidden;
  display: flex;
  align-items: center;
  gap: 15px;
  min-width: 200px;
  justify-content: center;
}

.neon-button-large:hover {
  box-shadow: 0 0 30px rgba(0, 255, 255, 0.5), inset 0 0 30px rgba(0, 255, 255, 0.1);
  transform: translateY(-2px);
}

.neon-button-large.recording {
  border-color: #ff0000;
  color: #ff0000;
  box-shadow: 0 0 25px rgba(255, 0, 0, 0.4);
  animation: recordingPulse 1s ease-in-out infinite;
}

.neon-button-large.processing {
  border-color: #ffff00;
  color: #ffff00;
  box-shadow: 0 0 25px rgba(255, 255, 0, 0.4);
  animation: processingSpinner 2s linear infinite;
}

@keyframes recordingPulse {
  0%,
  100% {
    box-shadow: 0 0 25px rgba(255, 0, 0, 0.4);
  }
  50% {
    box-shadow: 0 0 40px rgba(255, 0, 0, 0.8);
  }
}

@keyframes processingSpinner {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

.button-icon {
  font-size: 1.5rem;
}

.button-text {
  font-weight: 600;
}

/* Conversation History */
.conversation-history {
  margin-top: 40px;
}

.message-list {
  max-height: 400px;
  overflow-y: auto;
  margin-bottom: 20px;
}

.message-item {
  margin: 10px 0;
  transition: all 0.3s ease;
}

.user-message {
  border-left: 4px solid #00ff00;
}

.ai-message {
  border-left: 4px solid #ff00ff;
}

.message-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
  font-size: 0.9rem;
  opacity: 0.8;
}

.message-sender {
  font-weight: 600;
  color: #00ffff;
}

.message-time {
  color: rgba(255, 255, 255, 0.6);
}

.message-type {
  color: #ff00ff;
}

.message-content {
  color: #fff;
  line-height: 1.5;
}

.clear-button {
  background: linear-gradient(45deg, rgba(255, 0, 0, 0.1), rgba(255, 100, 0, 0.1));
  border: 1px solid #ff4444;
  color: #ff4444;
}

.clear-button:hover {
  border-color: #ff0000;
  box-shadow: 0 0 20px rgba(255, 0, 0, 0.3);
}

/* Responsive Design */
@media (max-width: 768px) {
  .voice-container {
    padding: 10px;
  }

  .neon-title {
    font-size: 2rem;
  }

  .header-controls {
    flex-direction: column;
    gap: 10px;
  }

  .ai-avatar {
    width: 150px;
    height: 150px;
  }

  .avatar-core {
    width: 80px;
    height: 80px;
    font-size: 3rem;
  }

  .audio-level-bar {
    width: 150px;
  }

  .neon-button-large {
    padding: 15px 30px;
    font-size: 1rem;
  }
}

/* Scrollbar Styling */
::-webkit-scrollbar {
  width: 8px;
}

::-webkit-scrollbar-track {
  background: rgba(0, 0, 0, 0.3);
}

::-webkit-scrollbar-thumb {
  background: rgba(0, 255, 255, 0.5);
  border-radius: 4px;
}

::-webkit-scrollbar-thumb:hover {
  background: rgba(0, 255, 255, 0.8);
}
</style>
