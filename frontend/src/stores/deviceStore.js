import { create } from 'zustand'
import { deviceAPI, productAPI, groupAPI } from '../api'

const useDeviceStore = create((set, get) => ({
  devices: [],
  products: [],
  groups: [],
  currentDevice: null,
  loading: false,

  fetchDevices: async () => {
    set({ loading: true })
    try {
      const res = await deviceAPI.list()
      set({ devices: res.data, loading: false })
    } catch {
      set({ loading: false })
    }
  },

  fetchDevice: async (deviceId) => {
    try {
      const res = await deviceAPI.get(deviceId)
      set({ currentDevice: res.data })
      return res.data
    } catch {
      return null
    }
  },

  createDevice: async (data) => {
    const res = await deviceAPI.create(data)
    await get().fetchDevices()
    return res.data
  },

  updateDevice: async (deviceId, data) => {
    const res = await deviceAPI.update(deviceId, data)
    await get().fetchDevices()
    return res.data
  },

  deleteDevice: async (deviceId) => {
    await deviceAPI.delete(deviceId)
    await get().fetchDevices()
  },

  fetchProducts: async () => {
    try {
      const res = await productAPI.list()
      set({ products: res.data })
    } catch {}
  },

  fetchGroups: async () => {
    try {
      const res = await groupAPI.list()
      set({ groups: res.data })
    } catch {}
  },

  updateDeviceStatusRealtime: (deviceId, status) => {
    set((state) => ({
      devices: state.devices.map((device) =>
        device.device_id === deviceId ? { ...device, status } : device
      ),
      currentDevice:
        state.currentDevice?.device_id === deviceId
          ? { ...state.currentDevice, status }
          : state.currentDevice,
    }))
  },

  clearCurrent: () => set({ currentDevice: null }),
}))

export default useDeviceStore
