<template>
  <div class="home-container">
    <div class="hero-section">
      <h1>Welcome to CLIO</h1>
      <p class="hero-subtitle">Your Personalized AI Conversation System</p>
      <div class="features">
        <div class="feature">
          <h3>💬 Smart Chat</h3>
          <p>Engage in intelligent conversations with memory of past interactions</p>
        </div>
        <div class="feature">
          <h3>🎤 Voice Chat</h3>
          <p>Real-time voice conversations with AI using OpenAI's voice technology</p>
        </div>
        <div class="feature">
          <h3>🧠 Personalized Memory</h3>
          <p>AI learns and remembers your preferences and conversation context</p>
        </div>
      </div>
      <div class="cta-buttons">
        <router-link to="/chat" class="cta-button primary">Start Chat</router-link>
        <router-link to="/voice" class="cta-button secondary">Try Voice</router-link>
      </div>
    </div>
  </div>
</template>

<style scoped>
.home-container {
  padding: 2rem;
  max-width: 1200px;
  margin: 0 auto;
}

.hero-section {
  text-align: center;
  padding: 4rem 0;
}

.hero-section h1 {
  font-size: 3rem;
  margin-bottom: 1rem;
  color: #333;
}

.hero-subtitle {
  font-size: 1.2rem;
  color: #666;
  margin-bottom: 3rem;
}

.features {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 2rem;
  margin-bottom: 3rem;
}

.feature {
  background: white;
  padding: 2rem;
  border-radius: 10px;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.1);
  transition: transform 0.3s ease;
}

.feature:hover {
  transform: translateY(-5px);
}

.feature h3 {
  color: #667eea;
  margin-bottom: 1rem;
}

.cta-buttons {
  display: flex;
  gap: 1rem;
  justify-content: center;
  flex-wrap: wrap;
}

.cta-button {
  padding: 1rem 2rem;
  border-radius: 30px;
  text-decoration: none;
  font-weight: 600;
  transition: all 0.3s ease;
}

.cta-button.primary {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
}

.cta-button.primary:hover {
  transform: translateY(-2px);
  box-shadow: 0 10px 25px rgba(102, 126, 234, 0.3);
}

.cta-button.secondary {
  background: transparent;
  color: #667eea;
  border: 2px solid #667eea;
}

.cta-button.secondary:hover {
  background: #667eea;
  color: white;
}
</style>
