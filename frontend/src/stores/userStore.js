import { create } from 'zustand'
import { authAPI } from '../api'

const useUserStore = create((set) => ({
  user: null,
  token: localStorage.getItem('token') || null,
  loading: false,

  login: async (username, password) => {
    set({ loading: true })
    try {
      const res = await authAPI.login({ username, password })
      const token = res.data.access_token
      localStorage.setItem('token', token)
      set({ token, loading: false })
      await useUserStore.getState().fetchUser()
      return { success: true }
    } catch (err) {
      set({ loading: false })
      return { success: false, error: err.response?.data?.detail || 'Login failed' }
    }
  },

  register: async (username, email, password) => {
    set({ loading: true })
    try {
      await authAPI.register({ username, email, password })
      set({ loading: false })
      return { success: true }
    } catch (err) {
      set({ loading: false })
      return { success: false, error: err.response?.data?.detail || 'Registration failed' }
    }
  },

  fetchUser: async () => {
    try {
      const res = await authAPI.getMe()
      set({ user: res.data })
    } catch {
      set({ user: null, token: null })
      localStorage.removeItem('token')
    }
  },

  logout: () => {
    localStorage.removeItem('token')
    set({ user: null, token: null })
  },

  isAdmin: () => {
    return useUserStore.getState().user?.role === 'admin'
  },
}))

export default useUserStore
