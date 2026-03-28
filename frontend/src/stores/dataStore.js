import { create } from 'zustand'
import { dataAPI, commandAPI } from '../api'

const useDataStore = create((set, get) => ({
  realtimeData: {},
  historyData: [],
  chartData: {},
  commands: [],
  latestAlarms: {},

  updateRealtimeData: (deviceId, data) => {
    set((state) => ({
      realtimeData: {
        ...state.realtimeData,
        [deviceId]: { ...state.realtimeData[deviceId], ...data },
      },
    }))
  },

  setRealtimeData: (deviceId, data) => {
    set((state) => ({
      realtimeData: { ...state.realtimeData, [deviceId]: data },
    }))
  },

  setLatestAlarm: (deviceId, alarm) => {
    set((state) => ({
      latestAlarms: {
        ...state.latestAlarms,
        [deviceId]: alarm,
      },
    }))
  },

  clearLatestAlarm: (deviceId) => {
    set((state) => {
      const nextLatestAlarms = { ...state.latestAlarms }
      delete nextLatestAlarms[deviceId]
      return { latestAlarms: nextLatestAlarms }
    })
  },

  clearRealtimeData: (deviceId) => {
    set((state) => {
      const nextRealtimeData = { ...state.realtimeData }
      delete nextRealtimeData[deviceId]
      return { realtimeData: nextRealtimeData }
    })
  },

  fetchHistory: async (deviceId, limit = 100) => {
    try {
      const res = await dataAPI.getHistory(deviceId, limit)
      set({ historyData: res.data })
    } catch {}
  },

  fetchChartData: async (deviceId, key, hours = 24) => {
    try {
      const res = await dataAPI.getChart(deviceId, key, hours)
      set((state) => ({
        chartData: { ...state.chartData, [key]: res.data },
      }))
      return res.data
    } catch {
      return null
    }
  },

  sendCommand: async (deviceId, command) => {
    const res = await commandAPI.send({ device_id: deviceId, command })
    return res.data
  },

  fetchCommands: async (deviceId) => {
    try {
      const res = await commandAPI.list(deviceId)
      set({ commands: res.data })
    } catch {}
  },

  clearData: () => set({ historyData: [], chartData: {}, commands: [], latestAlarms: {} }),
}))

export default useDataStore
