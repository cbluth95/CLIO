<template>
  <div class="chat-container">
    <div class="chat-header">
      <h2>💬 AI Chat</h2>
      <div class="connection-status" :class="{ connected: isConnected }">
        {{ isConnected ? 'Connected' : 'Disconnected' }}
      </div>
    </div>
    
    <div class="chat-messages" ref="messagesContainer">
      <div 
        v-for="message in messages" 
        :key="message.id"
        class="message"
        :class="{ 'user-message': message.sender === 'user', 'ai-message': message.sender === 'ai' }"
      >
        <div class="message-content">
          <p>{{ message.text }}</p>
          <span class="message-time">{{ formatTime(message.timestamp) }}</span>
        </div>
      </div>
    </div>
    
    <div class="chat-input">
      <div class="input-group">
        <input 
          v-model="newMessage"
          @keyup.enter="sendMessage"
          type="text"
          placeholder="Type your message..."
          :disabled="!isConnected || isLoading"
        />
        <button 
          @click="sendMessage"
          :disabled="!newMessage.trim() || !isConnected || isLoading"
          class="send-button"
        >
          {{ isLoading ? '...' : '→' }}
        </button>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, onMounted, nextTick, onUnmounted } from 'vue'
import { io } from 'socket.io-client'

export default {
  name: 'Chat',
  setup() {
    const messages = ref([])
    const newMessage = ref('')
    const isConnected = ref(false)
    const isLoading = ref(false)
    const messagesContainer = ref(null)
    const socket = ref(null)

    const initializeSocket = () => {
      socket.value = io('http://localhost:3000')
      
      socket.value.on('connect', () => {
        isConnected.value = true
        console.log('Connected to server')
      })
      
      socket.value.on('disconnect', () => {
        isConnected.value = false
        console.log('Disconnected from server')
      })
      
      socket.value.on('aiResponse', (response) => {
        messages.value.push({
          id: Date.now(),
          text: response.message,
          sender: 'ai',
          timestamp: new Date()
        })
        isLoading.value = false
        scrollToBottom()
      })
    }

    const sendMessage = async () => {
      if (!newMessage.value.trim() || !isConnected.value || isLoading.value) return
      
      const messageText = newMessage.value.trim()
      
      // Add user message
      messages.value.push({
        id: Date.now(),
        text: messageText,
        sender: 'user',
        timestamp: new Date()
      })
      
      newMessage.value = ''
      isLoading.value = true
      scrollToBottom()
      
      // Send via socket
      socket.value.emit('userMessage', {
        message: messageText,
        userId: 'user-123' // TODO: Get from auth
      })
    }

    const formatTime = (date) => {
      return new Intl.DateTimeFormat('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      }).format(date)
    }

    const scrollToBottom = () => {
      nextTick(() => {
        if (messagesContainer.value) {
          messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight
        }
      })
    }

    onMounted(() => {
      initializeSocket()
      
      // Add welcome message
      messages.value.push({
        id: Date.now(),
        text: 'Hello! I\'m CLIO, your personalized AI assistant. How can I help you today?',
        sender: 'ai',
        timestamp: new Date()
      })
    })

    onUnmounted(() => {
      if (socket.value) {
        socket.value.disconnect()
      }
    })

    return {
      messages,
      newMessage,
      isConnected,
      isLoading,
      messagesContainer,
      sendMessage,
      formatTime
    }
  }
}
</script>

<style scoped>
.chat-container {
  display: flex;
  flex-direction: column;
  height: calc(100vh - 80px);
  max-width: 800px;
  margin: 0 auto;
  background: white;
  border-radius: 10px;
  overflow: hidden;
  box-shadow: 0 4px 15px rgba(0,0,0,0.1);
}

.chat-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem 1.5rem;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
}

.connection-status {
  padding: 0.3rem 0.8rem;
  border-radius: 20px;
  background: rgba(255,255,255,0.2);
  font-size: 0.9rem;
}

.connection-status.connected {
  background: rgba(46, 204, 113, 0.3);
}

.chat-messages {
  flex: 1;
  overflow-y: auto;
  padding: 1rem;
  background: #f8f9fa;
}

.message {
  margin-bottom: 1rem;
  display: flex;
}

.user-message {
  justify-content: flex-end;
}

.ai-message {
  justify-content: flex-start;
}

.message-content {
  max-width: 70%;
  padding: 0.8rem 1.2rem;
  border-radius: 20px;
  position: relative;
}

.user-message .message-content {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border-bottom-right-radius: 5px;
}

.ai-message .message-content {
  background: white;
  color: #333;
  border-bottom-left-radius: 5px;
  box-shadow: 0 2px 5px rgba(0,0,0,0.1);
}

.message-content p {
  margin: 0;
  line-height: 1.4;
}

.message-time {
  font-size: 0.7rem;
  opacity: 0.7;
  display: block;
  margin-top: 0.3rem;
}

.chat-input {
  padding: 1rem 1.5rem;
  background: white;
  border-top: 1px solid #eee;
}

.input-group {
  display: flex;
  gap: 0.5rem;
}

.input-group input {
  flex: 1;
  padding: 0.8rem 1.2rem;
  border: 2px solid #eee;
  border-radius: 25px;
  outline: none;
  transition: border-color 0.3s ease;
}

.input-group input:focus {
  border-color: #667eea;
}

.send-button {
  padding: 0.8rem 1.5rem;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border: none;
  border-radius: 25px;
  cursor: pointer;
  font-weight: 600;
  transition: all 0.3s ease;
}

.send-button:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 5px 15px rgba(102, 126, 234, 0.4);
}

.send-button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
</style>