import { createPinia } from 'pinia'

const pinia = createPinia()

export default pinia

// Re-export all stores from modules
export { useMainStore } from './modules/main/index.js'
export { useAuthStore } from './modules/auth/index.js'  
export { useAudioStore } from './modules/audio/index.js'
