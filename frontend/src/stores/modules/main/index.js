import { defineStore } from 'pinia'
import useMainState from './state.js'
import useMainGetters from './getters.js'
import useMainActions from './actions.js'
import useMainMutations from './mutations.js'

export const useMainStore = defineStore('main', () => {
  // Initialize state
  const state = useMainState()
  
  // Initialize getters
  const getters = useMainGetters(state)
  
  // Initialize actions
  const actions = useMainActions(state)
  
  // Initialize mutations
  const mutations = useMainMutations(state)

  return {
    // State
    ...state,
    
    // Getters
    ...getters,
    
    // Actions
    ...actions,
    
    // Mutations (for direct state changes)
    ...mutations
  }
})