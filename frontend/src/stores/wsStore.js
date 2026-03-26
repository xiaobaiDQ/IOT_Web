import { create } from 'zustand'

const useWsStore = create((set) => ({
  connected: false,
  subscribedDevice: null,

  setConnected: (connected) => set({ connected }),
  setSubscribedDevice: (deviceId) => set({ subscribedDevice: deviceId }),
}))

export default useWsStore
