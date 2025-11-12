<template>
  <div id="app">
    <nav class="navbar">
      <div class="nav-brand">
        <h2 class="brand-title">🤖 CLIO</h2>
      </div>
      <div class="nav-links">
        <router-link to="/" class="nav-link">🏠 Home</router-link>
        <router-link to="/chat" class="nav-link">💬 Chat</router-link>
        <router-link to="/voice" class="nav-link">🎤 Voice</router-link>
      </div>
    </nav>
    <main class="main-content">
      <router-view />
    </main>
  </div>
</template>

<style>
/* Global Dark Neon Theme **MUFFINMAN** */
:root {
  --navbar-height: 80px;
}

* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  background: linear-gradient(135deg, #0a0a0a 0%, #1a1a2e 50%, #16213e 100%);
  min-height: 100vh;
  font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
  color: #ffffff;
}

#app {
  min-height: 100vh;
}

.navbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem 2rem;
  background: rgba(0, 0, 0, 0.3);
  backdrop-filter: blur(10px);
  border-bottom: 1px solid rgba(0, 255, 255, 0.3);
  box-shadow: 0 4px 20px rgba(0, 255, 255, 0.1);
}

.brand-title {
  margin: 0;
  font-weight: 700;
  font-size: 1.8rem;
  background: linear-gradient(45deg, #00ffff, #0080ff, #8000ff);
  background-clip: text;
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  text-shadow: 0 0 20px rgba(0, 255, 255, 0.5);
}

.nav-links {
  display: flex;
  gap: 2rem;
}

.nav-link {
  color: #ffffff;
  text-decoration: none;
  padding: 0.7rem 1.5rem;
  border-radius: 25px;
  background: rgba(0, 255, 255, 0.1);
  border: 2px solid transparent;
  transition: all 0.3s ease;
  font-weight: 500;
  backdrop-filter: blur(5px);
}

.nav-link:hover {
  border-color: #00ffff;
  background: rgba(0, 255, 255, 0.2);
  box-shadow: 0 0 15px rgba(0, 255, 255, 0.3);
  transform: translateY(-2px);
}

.nav-link.router-link-active {
  border-color: #00ffff;
  background: rgba(0, 255, 255, 0.3);
  box-shadow: 0 0 20px rgba(0, 255, 255, 0.5);
  color: #00ffff;
  text-shadow: 0 0 10px rgba(0, 255, 255, 0.5);
}

.main-content {
  min-height: calc(100vh - var(--navbar-height));
  background: transparent;
}

/* Scrollbar styling */
::-webkit-scrollbar {
  width: 8px;
}

::-webkit-scrollbar-track {
  background: rgba(0, 0, 0, 0.3);
}

::-webkit-scrollbar-thumb {
  background: linear-gradient(45deg, #00ffff, #0080ff);
  border-radius: 10px;
}

::-webkit-scrollbar-thumb:hover {
  background: linear-gradient(45deg, #00cccc, #0066cc);
}

/* Selection styling */
::selection {
  background: rgba(0, 255, 255, 0.3);
  color: #ffffff;
}

/* Media queries for responsiveness */
@media (max-width: 768px) {
  :root {
    --navbar-height: 140px; /* Taller navbar on mobile due to column layout */
  }

  .navbar {
    padding: 1rem;
    flex-direction: column;
    gap: 1rem;
  }

  .nav-links {
    flex-wrap: wrap;
    justify-content: center;
    gap: 1rem;
  }

  .nav-link {
    padding: 0.5rem 1rem;
    font-size: 0.9rem;
  }
}
</style>
