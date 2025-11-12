<template>
  <div class="chat-container">
    <div class="chat-header">
      <h2 class="neon-title">💬 AI Chat Assistant</h2>
      <div class="header-controls">
        <button @click="toggleSettings" class="neon-button settings-button">
          ⚙️ {{ showSettings ? 'Hide' : 'Settings' }}
        </button>
        <div class="connection-status neon-status" :class="{ connected: mainStore.isConnected }">
          {{ mainStore.isConnected ? '🟢 Connected' : '🔴 Disconnected' }}
        </div>
      </div>
    </div>

    <!-- Settings Panel -->
    <div class="chat-settings neon-panel" v-if="showSettings">
      <div class="settings-panel">
        <h4 class="neon-subtitle">🔧 Chat Settings</h4>

        <div class="setting-group">
          <label class="neon-label">AI Model:</label>
          <select v-model="selectedModel" class="neon-select">
            <option value="gpt-3.5-turbo">GPT-3.5 Turbo (Fast)</option>
            <option value="gpt-4">GPT-4 (Advanced)</option>
          </select>
        </div>

        <div class="setting-group">
          <label class="neon-checkbox">
            <input type="checkbox" v-model="streamResponse" />
            <span class="checkmark"></span>
            Stream AI Responses
          </label>
          <small class="neon-hint">Show AI responses as they're generated</small>
        </div>

        <div class="setting-group">
          <label class="neon-checkbox">
            <input type="checkbox" v-model="saveHistory" />
            <span class="checkmark"></span>
            Save Chat History
          </label>
          <small class="neon-hint">Keep conversation history for future sessions</small>
        </div>
      </div>
    </div>

    <!-- AI Avatar Section -->
    <div class="ai-avatar-section" v-if="messages.length === 0">
      <div
        class="ai-avatar"
        :class="{
          speaking: isLoading,
          idle: !isLoading,
        }"
      >
        <div class="avatar-core">
          <div class="avatar-pulse"></div>
          <div class="avatar-rings">
            <div class="ring ring-1"></div>
            <div class="ring ring-2"></div>
            <div class="ring ring-3"></div>
          </div>
          💬
        </div>
      </div>

      <div class="ai-status">
        <div class="status-text neon-text">
          <span v-if="!mainStore.isConnected" class="status-disconnected"
            >❌ Disconnected from server</span
          >
          <span v-else-if="isLoading" class="status-processing">🧠 AI is thinking...</span>
          <span v-else class="status-ready">✨ Ready to chat - Type a message below!</span>
        </div>
      </div>
    </div>

    <!-- Chat Messages -->
    <div class="chat-messages" ref="messagesContainer" v-if="messages.length > 0">
      <div class="messages-header">
        <h4 class="neon-subtitle">💭 Conversation</h4>
        <button @click="clearMessages" class="neon-button clear-button">🗑️ Clear</button>
      </div>
      <div
        v-for="message in messages"
        :key="message.id"
        class="message neon-box"
        :class="{
          'user-message': message.sender === 'user',
          'ai-message': message.sender === 'ai',
        }"
      >
        <div class="message-header">
          <span class="message-sender">{{ message.sender === 'user' ? '👤 You' : '🤖 AI' }}</span>
          <span class="message-time">{{ formatTime(message.timestamp) }}</span>
        </div>
        <div class="message-content">
          <p>{{ message.text }}</p>
        </div>
      </div>

      <!-- Loading indicator -->
      <div v-if="isLoading" class="message neon-box ai-message loading-message">
        <div class="message-header">
          <span class="message-sender">🤖 AI</span>
          <span class="message-time">{{ formatTime(new Date()) }}</span>
        </div>
        <div class="message-content">
          <div class="typing-indicator">
            <span></span>
            <span></span>
            <span></span>
          </div>
        </div>
      </div>
    </div>

    <!-- Chat Input -->
    <div class="chat-input">
      <div class="input-group neon-input-group">
        <input
          v-model="newMessage"
          @keyup.enter="sendMessage"
          type="text"
          placeholder="✨ Ask me anything..."
          :disabled="!mainStore.isConnected || isLoading"
          class="neon-input"
          ref="messageInput"
        />
        <button
          @click="sendMessage"
          :disabled="!newMessage.trim() || !mainStore.isConnected || isLoading"
          class="neon-button-large send-button"
        >
          <div class="button-icon">
            <span v-if="isLoading">⏳</span>
            <span v-else>🚀</span>
          </div>
          <div class="button-text">
            <span v-if="isLoading">Sending...</span>
            <span v-else>Send</span>
          </div>
        </button>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, onMounted, nextTick, onUnmounted } from 'vue'
import { useMainStore } from '../stores/modules/main'
import { useAuthStore } from '../stores/modules/auth'

export default {
  name: 'Chat',
  setup() {
    const mainStore = useMainStore()
    const authStore = useAuthStore()

    const messages = ref([])
    const newMessage = ref('')
    const isLoading = ref(false)
    const messagesContainer = ref(null)
    const messageInput = ref(null)

    // Settings
    const showSettings = ref(false)
    const selectedModel = ref('gpt-3.5-turbo')
    const streamResponse = ref(true)
    const saveHistory = ref(true)

    const sendMessage = async () => {
      if (!newMessage.value.trim() || !mainStore.isConnected || isLoading.value) return

      const messageText = newMessage.value.trim()

      // Add user message
      const userMessage = {
        id: Date.now() + Math.random(),
        text: messageText,
        sender: 'user',
        timestamp: new Date(),
        type: 'text',
      }
      messages.value.push(userMessage)

      // Update auth store with conversation activity
      authStore.updateSessionActivity({
        type: 'conversation',
        action: 'user_message',
        content: messageText,
      })

      newMessage.value = ''
      isLoading.value = true
      scrollToBottom()

      // Send via main store
      try {
        await mainStore.sendTextMessage(messageText)

        // Listen for AI response
        const handleAIResponse = (response) => {
          const aiMessage = {
            id: Date.now() + Math.random(),
            text: response.message,
            sender: 'ai',
            timestamp: new Date(),
            type: 'text',
          }
          messages.value.push(aiMessage)

          // Update auth store with AI response
          authStore.updateSessionActivity({
            type: 'conversation',
            action: 'ai_response',
            content: response.message,
          })

          isLoading.value = false
          scrollToBottom()
        }

        // Set up one-time listener for this message
        mainStore.socket?.on('aiResponse', handleAIResponse)

        // Clean up listener after 30 seconds
        setTimeout(() => {
          mainStore.socket?.off('aiResponse', handleAIResponse)
          if (isLoading.value) {
            isLoading.value = false
          }
        }, 30000)
      } catch (error) {
        console.error('Error sending message:', error)
        isLoading.value = false

        // Add error message
        messages.value.push({
          id: Date.now() + Math.random(),
          text: 'Sorry, there was an error sending your message. Please try again.',
          sender: 'ai',
          timestamp: new Date(),
          type: 'text',
          isError: true,
        })
        scrollToBottom()
      }

      // Focus back to input
      nextTick(() => {
        messageInput.value?.focus()
      })
    }

    const clearMessages = () => {
      messages.value = []
      // Also clear from main store
      mainStore.clearMessages()

      // Add welcome message
      addWelcomeMessage()
    }

    const toggleSettings = () => {
      showSettings.value = !showSettings.value
    }

    const formatTime = (date) => {
      return new Intl.DateTimeFormat('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      }).format(date)
    }

    const scrollToBottom = () => {
      nextTick(() => {
        if (messagesContainer.value) {
          messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight
        }
      })
    }

    const addWelcomeMessage = () => {
      messages.value.push({
        id: Date.now(),
        text: `Hello${
          authStore.userDisplayName !== 'Anonymous' ? ' ' + authStore.userDisplayName : ''
        }! I'm CLIO, your personalized AI assistant. I can help you with questions, creative tasks, analysis, and much more. What would you like to explore today?`,
        sender: 'ai',
        timestamp: new Date(),
        type: 'text',
      })
      scrollToBottom()
    }

    onMounted(async () => {
      try {
        // Initialize stores if needed
        await authStore.initializeSession()
        await mainStore.initializeSocket()

        // Add welcome message
        addWelcomeMessage()

        // Focus input
        nextTick(() => {
          messageInput.value?.focus()
        })

        console.log('Chat component mounted and stores initialized')
      } catch (error) {
        console.error('Error initializing chat component:', error)
      }
    })

    onUnmounted(() => {
      // Cleanup is handled by the stores
    })

    return {
      // Store references
      mainStore,
      authStore,

      // Local state
      messages,
      newMessage,
      isLoading,
      messagesContainer,
      messageInput,

      // Settings
      showSettings,
      selectedModel,
      streamResponse,
      saveHistory,

      // Methods
      sendMessage,
      clearMessages,
      toggleSettings,
      formatTime,
      scrollToBottom,
    }
  },
}
</script>

<style scoped>
/* === MAIN LAYOUT === */
.chat-container {
  display: flex;
  flex-direction: column;
  height: calc(100vh - var(--navbar-height, 80px)); /* Account for navbar height */
  max-height: calc(100vh - var(--navbar-height, 80px));
  background: linear-gradient(
    135deg,
    #0a0a2e 0%,
    #16213e 25%,
    #0f3460 50%,
    #16213e 75%,
    #0a0a2e 100%
  );
  color: #00ffff;
  font-family: 'Orbitron', 'Arial', sans-serif;
  position: relative;
  overflow: hidden;
  padding-bottom: 120px; /* Reserve space for fixed input */
}

.chat-container::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: radial-gradient(circle at 20% 20%, rgba(0, 255, 255, 0.03) 0%, transparent 50%),
    radial-gradient(circle at 80% 80%, rgba(255, 0, 255, 0.03) 0%, transparent 50%),
    radial-gradient(circle at 50% 50%, rgba(0, 255, 255, 0.02) 0%, transparent 50%);
  pointer-events: none;
}

/* === HEADER === */
.chat-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px 25px;
  background: rgba(0, 20, 40, 0.9);
  border-bottom: 1px solid rgba(0, 255, 255, 0.3);
  backdrop-filter: blur(15px);
  position: relative;
  z-index: 10;
  flex-wrap: wrap;
  gap: 15px;
}

.header-controls {
  display: flex;
  align-items: center;
  gap: 15px;
  flex-wrap: wrap;
}

.neon-title {
  color: #00ffff;
  font-size: 2rem;
  font-weight: 700;
  margin: 0;
  text-shadow: 0 0 10px #00ffff, 0 0 20px #00ffff, 0 0 40px #00ffff;
  animation: pulse-title 4s ease-in-out infinite;
}

@keyframes pulse-title {
  0%,
  100% {
    text-shadow: 0 0 10px #00ffff, 0 0 20px #00ffff, 0 0 40px #00ffff;
  }
  50% {
    text-shadow: 0 0 15px #00ffff, 0 0 25px #00ffff, 0 0 50px #00ffff;
  }
}

.neon-status {
  background: rgba(0, 40, 80, 0.8);
  border: 1px solid rgba(0, 255, 255, 0.3);
  padding: 8px 16px;
  border-radius: 20px;
  font-size: 0.9rem;
  backdrop-filter: blur(10px);
  transition: all 0.3s ease;
}

.neon-status.connected {
  border-color: #00ff00;
  box-shadow: 0 0 15px rgba(0, 255, 0, 0.3);
  color: #00ff00;
}

/* === BUTTONS === */
.neon-button {
  background: rgba(0, 40, 80, 0.8);
  border: 1px solid rgba(0, 255, 255, 0.5);
  color: #00ffff;
  padding: 10px 20px;
  border-radius: 8px;
  cursor: pointer;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 1px;
  transition: all 0.3s ease;
  backdrop-filter: blur(10px);
  position: relative;
  overflow: hidden;
  font-size: 0.9rem;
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

.neon-button-large {
  background: rgba(0, 40, 80, 0.8);
  border: 2px solid rgba(0, 255, 255, 0.5);
  color: #00ffff;
  padding: 15px 25px;
  border-radius: 12px;
  cursor: pointer;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 1px;
  transition: all 0.3s ease;
  backdrop-filter: blur(10px);
  position: relative;
  overflow: hidden;
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 60px;
}

.neon-button-large:hover {
  box-shadow: 0 0 25px rgba(0, 255, 255, 0.6), inset 0 0 25px rgba(0, 255, 255, 0.1);
  border-color: #ff00ff;
  color: #ff00ff;
  transform: translateY(-2px);
}

.neon-button-large:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.button-icon {
  font-size: 1.2rem;
}

.button-text {
  font-size: 1rem;
}

/* === SETTINGS PANEL === */
.neon-panel {
  background: rgba(0, 20, 40, 0.8);
  border: 1px solid rgba(0, 255, 255, 0.3);
  border-radius: 12px;
  padding: 25px;
  margin: 20px 25px;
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

.neon-select {
  background: rgba(0, 40, 80, 0.8);
  border: 1px solid rgba(0, 255, 255, 0.4);
  color: #00ffff;
  padding: 10px;
  border-radius: 6px;
  backdrop-filter: blur(10px);
}

.neon-select:focus {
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
  font-size: 0.8rem;
  font-style: italic;
}

/* === AI AVATAR === */
.ai-avatar-section {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 20px;
  position: relative;
  z-index: 1;
  flex-shrink: 0;
}

.ai-avatar {
  position: relative;
  margin-bottom: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.avatar-core {
  position: relative;
  font-size: 3rem;
  z-index: 3;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100px;
  height: 100px;
  border-radius: 50%;
  background: rgba(0, 40, 80, 0.8);
  border: 2px solid #00ffff;
  backdrop-filter: blur(15px);
}

.avatar-rings {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  z-index: 1;
}

.ring {
  position: absolute;
  border: 1px solid rgba(0, 255, 255, 0.3);
  border-radius: 50%;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  animation: rotate 20s linear infinite;
}

.ring-1 {
  width: 120px;
  height: 120px;
  border-color: rgba(0, 255, 255, 0.4);
  animation-duration: 15s;
}

.ring-2 {
  width: 150px;
  height: 150px;
  border-color: rgba(255, 0, 255, 0.3);
  animation-duration: 25s;
  animation-direction: reverse;
}

.ring-3 {
  width: 180px;
  height: 180px;
  border-color: rgba(0, 255, 255, 0.2);
  animation-duration: 35s;
}

@keyframes rotate {
  from {
    transform: translate(-50%, -50%) rotate(0deg);
  }
  to {
    transform: translate(-50%, -50%) rotate(360deg);
  }
}

.ai-avatar.speaking .avatar-core {
  animation: pulse-speaking 0.6s ease-in-out infinite;
  box-shadow: 0 0 30px rgba(255, 0, 255, 0.6);
}

.ai-avatar.idle .avatar-core {
  animation: pulse-idle 3s ease-in-out infinite;
  box-shadow: 0 0 20px rgba(0, 255, 255, 0.4);
}

@keyframes pulse-speaking {
  0%,
  100% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.1);
  }
}

@keyframes pulse-idle {
  0%,
  100% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.05);
  }
}

.ai-status {
  text-align: center;
}

.status-text {
  font-size: 1.2rem;
  font-weight: 600;
  margin-bottom: 10px;
}

.status-ready {
  color: #00ff00;
  text-shadow: 0 0 10px #00ff00;
}
.status-processing {
  color: #ffff00;
  text-shadow: 0 0 10px #ffff00;
}
.status-disconnected {
  color: #ff0000;
  text-shadow: 0 0 10px #ff0000;
}

/* === CHAT MESSAGES === */
.chat-messages {
  flex: 1;
  overflow-y: auto;
  padding: 15px 25px;
  position: relative;
  z-index: 1;
  min-height: 0; /* Allow flex shrinking */
  max-height: none; /* Remove max-height since input is now fixed */
}

.messages-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  flex-wrap: wrap;
  gap: 10px;
}

.clear-button {
  padding: 8px 16px;
  font-size: 0.8rem;
}

.message {
  margin-bottom: 20px;
  animation: slideInUp 0.3s ease-out;
}

@keyframes slideInUp {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.neon-box {
  background: rgba(0, 20, 40, 0.8);
  border: 1px solid rgba(0, 255, 255, 0.3);
  border-radius: 12px;
  padding: 20px;
  backdrop-filter: blur(15px);
  box-shadow: 0 4px 20px rgba(0, 255, 255, 0.1);
  position: relative;
}

.user-message .neon-box {
  border-color: rgba(255, 0, 255, 0.4);
  background: rgba(40, 0, 40, 0.8);
  box-shadow: 0 4px 20px rgba(255, 0, 255, 0.1);
}

.message-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
  font-size: 0.9rem;
  flex-wrap: wrap;
  gap: 10px;
}

.message-sender {
  color: #00ffff;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 1px;
}

.user-message .message-sender {
  color: #ff00ff;
}

.message-time {
  color: rgba(0, 255, 255, 0.6);
  font-size: 0.8rem;
}

.message-content {
  color: #ffffff;
  line-height: 1.6;
  font-size: 1rem;
}

.message-content p {
  margin: 0;
  word-wrap: break-word;
}

/* === LOADING INDICATOR === */
.loading-message {
  opacity: 0.8;
}

.typing-indicator {
  display: flex;
  gap: 4px;
  align-items: center;
}

.typing-indicator span {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #00ffff;
  animation: typing 1.4s infinite;
}

.typing-indicator span:nth-child(2) {
  animation-delay: 0.2s;
}

.typing-indicator span:nth-child(3) {
  animation-delay: 0.4s;
}

@keyframes typing {
  0%,
  60%,
  100% {
    transform: translateY(0);
    opacity: 0.4;
  }
  30% {
    transform: translateY(-10px);
    opacity: 1;
  }
}

/* === CHAT INPUT === */
.chat-input {
  padding: 20px 25px;
  background: rgba(0, 20, 40, 0.95);
  border-top: 1px solid rgba(0, 255, 255, 0.3);
  backdrop-filter: blur(15px);
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  z-index: 10;
  flex-shrink: 0; /* Prevent input from shrinking */
}

.neon-input-group {
  display: flex;
  gap: 15px;
  align-items: stretch;
}

.neon-input {
  flex: 1;
  background: rgba(0, 40, 80, 0.8);
  border: 2px solid rgba(0, 255, 255, 0.4);
  color: #00ffff;
  padding: 15px 20px;
  border-radius: 12px;
  font-size: 1rem;
  backdrop-filter: blur(10px);
  transition: all 0.3s ease;
  min-height: 60px;
  resize: none;
  outline: none;
}

.neon-input:focus {
  border-color: #ff00ff;
  box-shadow: 0 0 20px rgba(255, 0, 255, 0.4), inset 0 0 20px rgba(255, 0, 255, 0.1);
}

.neon-input::placeholder {
  color: rgba(0, 255, 255, 0.5);
  font-style: italic;
}

/* === MOBILE RESPONSIVE === */
@media (max-width: 768px) {
  .chat-header {
    padding: 15px 20px;
    flex-direction: column;
    align-items: stretch;
    gap: 10px;
  }

  .header-controls {
    justify-content: space-between;
    width: 100%;
  }

  .neon-title {
    font-size: 1.5rem;
    text-align: center;
  }

  .chat-container {
    padding-bottom: 140px; /* More space for mobile input */
  }

  .chat-messages {
    padding: 15px 20px;
    max-height: none; /* Let it use full available space */
  }

  .chat-input {
    padding: 15px 20px;
  }

  .neon-panel {
    margin: 15px 20px;
    padding: 20px;
  }

  .ai-avatar-section {
    padding: 15px 20px; /* Reduce padding to save space */
  }

  .avatar-core {
    width: 100px;
    height: 100px;
    font-size: 3rem;
  }

  .ring-1 {
    width: 120px;
    height: 120px;
  }
  .ring-2 {
    width: 150px;
    height: 150px;
  }
  .ring-3 {
    width: 180px;
    height: 180px;
  }

  .chat-input {
    padding: 20px;
  }

  .neon-input-group {
    flex-direction: column;
    gap: 10px;
  }

  .neon-button-large {
    width: 100%;
    justify-content: center;
  }

  .message-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 5px;
  }

  .messages-header {
    flex-direction: column;
    align-items: stretch;
  }

  .clear-button {
    align-self: flex-end;
  }
}

@media (max-width: 480px) {
  .chat-header {
    padding: 10px 15px;
  }

  .neon-title {
    font-size: 1.3rem;
  }

  .chat-container {
    padding-bottom: 160px; /* Even more space for small mobile screens */
  }

  .chat-messages {
    padding: 10px 15px;
    max-height: none; /* Let it use full available space */
  }

  .neon-panel {
    margin: 10px 15px;
    padding: 15px;
  }

  .chat-input {
    padding: 15px;
  }

  .neon-input {
    padding: 12px 15px;
    font-size: 0.9rem;
  }

  .neon-button-large {
    padding: 12px 20px;
    font-size: 0.9rem;
  }

  .ai-avatar-section {
    padding: 10px 15px; /* Minimal padding for small screens */
  }

  .avatar-core {
    width: 80px;
    height: 80px;
    font-size: 2.5rem;
  }

  .ring-1 {
    width: 100px;
    height: 100px;
  }
  .ring-2 {
    width: 120px;
    height: 120px;
  }
  .ring-3 {
    width: 140px;
    height: 140px;
  }
}

/* === SCROLLBAR STYLING === */
.chat-messages::-webkit-scrollbar {
  width: 6px;
}

.chat-messages::-webkit-scrollbar-track {
  background: rgba(0, 20, 40, 0.5);
  border-radius: 3px;
}

.chat-messages::-webkit-scrollbar-thumb {
  background: rgba(0, 255, 255, 0.3);
  border-radius: 3px;
}

.chat-messages::-webkit-scrollbar-thumb:hover {
  background: rgba(0, 255, 255, 0.5);
}
</style>
