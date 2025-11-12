import { defineStore } from 'pinia'
import useAudioState from './state.js'
import useAudioGetters from './getters.js'
import useAudioActions from './actions.js'
import useAudioMutations from './mutations.js'

export const useAudioStore = defineStore('audio', () => {
  // Initialize state
  const state = useAudioState()
  
  // Initialize getters
  const getters = useAudioGetters(state)
  
  // Initialize actions
  const actions = useAudioActions(state)
  
  // Initialize mutations
  const mutations = useAudioMutations(state)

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