import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { supabase } from '../services/supabaseClient'

export interface User {
  id: string
  email: string
  name?: string
  avatar_url?: string
  preferences: {
    voice?: string
    language?: string
    theme?: string
  }
}

export const useAuthStore = defineStore('auth', () => {
  // State
  const user = ref<User | null>(null)
  const session = ref<any>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)

  // Getters
  const isAuthenticated = computed(() => !!user.value)
  const userProfile = computed(() => user.value)

  // Actions
  const signUp = async (email: string, password: string, name?: string) => {
    loading.value = true
    error.value = null
    
    try {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            name
          }
        }
      })

      if (signUpError) throw signUpError

      return { user: data.user, session: data.session }
    } catch (err: any) {
      error.value = err.message
      throw err
    } finally {
      loading.value = false
    }
  }

  const signIn = async (email: string, password: string) => {
    loading.value = true
    error.value = null
    
    try {
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password
      })

      if (signInError) throw signInError

      await setUser(data.user, data.session)
      return { user: data.user, session: data.session }
    } catch (err: any) {
      error.value = err.message
      throw err
    } finally {
      loading.value = false
    }
  }

  const signOut = async () => {
    loading.value = true
    
    try {
      const { error: signOutError } = await supabase.auth.signOut()
      if (signOutError) throw signOutError

      user.value = null
      session.value = null
    } catch (err: any) {
      error.value = err.message
      throw err
    } finally {
      loading.value = false
    }
  }

  const setUser = async (authUser: any, authSession: any) => {
    session.value = authSession
    
    if (authUser) {
      // Get or create user profile
      let { data: profile, error: profileError } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('id', authUser.id)
        .single()

      if (profileError && profileError.code === 'PGRST116') {
        // Profile doesn't exist, create it
        const { data: newProfile, error: createError } = await supabase
          .from('user_profiles')
          .insert({
            id: authUser.id,
            email: authUser.email,
            name: authUser.user_metadata?.name || '',
            preferences: {
              voice: 'alloy',
              language: 'en',
              theme: 'light'
            }
          })
          .select()
          .single()

        if (createError) throw createError
        profile = newProfile
      } else if (profileError) {
        throw profileError
      }

      user.value = {
        id: authUser.id,
        email: authUser.email,
        name: profile?.name,
        avatar_url: profile?.avatar_url,
        preferences: profile?.preferences || {}
      }
    } else {
      user.value = null
    }
  }

  const updateProfile = async (updates: Partial<User>) => {
    if (!user.value) return

    loading.value = true
    try {
      const { data, error: updateError } = await supabase
        .from('user_profiles')
        .update(updates)
        .eq('id', user.value.id)
        .select()
        .single()

      if (updateError) throw updateError

      user.value = { ...user.value, ...updates }
      return data
    } catch (err: any) {
      error.value = err.message
      throw err
    } finally {
      loading.value = false
    }
  }

  // Initialize auth state
  const initialize = async () => {
    const { data: { session: initialSession } } = await supabase.auth.getSession()
    
    if (initialSession) {
      await setUser(initialSession.user, initialSession)
    }

    // Listen for auth changes
    supabase.auth.onAuthStateChange(async (event, session) => {
      await setUser(session?.user || null, session)
    })
  }

  return {
    // State
    user: user,
    session: session,
    loading: loading,
    error: error,
    
    // Getters
    isAuthenticated,
    userProfile,
    
    // Actions
    signUp,
    signIn,
    signOut,
    setUser,
    updateProfile,
    initialize
  }
})