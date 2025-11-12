import { defineStore } from 'pinia'
import useAuthState from './state.js'
import useAuthGetters from './getters.js'
import useAuthActions from './actions.js'
import useAuthMutations from './mutations.js'

export const useAuthStore = defineStore('auth', () => {
  // Initialize state
  const state = useAuthState()
  
  // Initialize getters
  const getters = useAuthGetters(state)
  
  // Initialize actions
  const actions = useAuthActions(state)
  
  // Initialize mutations
  const mutations = useAuthMutations(state)

  return {
    // State
    ...state,
    
    // Getters
    ...getters,
    
    // Actions
    ...actions,
    
    // Mutations
    ...mutations
  }
})