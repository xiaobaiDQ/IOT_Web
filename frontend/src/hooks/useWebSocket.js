import { useEffect, useRef, useCallback } from 'react'
import useWsStore from '../stores/wsStore'
import useDataStore from '../stores/dataStore'
import useDeviceStore from '../stores/deviceStore'

const RECONNECT_INTERVAL = 3000
const MAX_RECONNECT_ATTEMPTS = 10

export default function useWebSocket() {
  const wsRef = useRef(null)
  const reconnectCount = useRef(0)
  const reconnectTimer = useRef(null)
  const pendingDeviceRef = useRef(null)
  const { setConnected, setSubscribedDevice } = useWsStore()
  const { updateRealtimeData, setLatestAlarm } = useDataStore()
  const { updateDeviceStatusRealtime } = useDeviceStore()

  const sendSubscription = useCallback((deviceId) => {
    if (!deviceId || wsRef.current?.readyState !== WebSocket.OPEN) return false
    wsRef.current.send(JSON.stringify({ action: 'unsubscribe_all' }))
    wsRef.current.send(JSON.stringify({ action: 'subscribe', device_id: deviceId }))
    return true
  }, [])

  const connect = useCallback(() => {
    const token = localStorage.getItem('token')
    if (!token) return

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    const host = window.location.host
    const url = `${protocol}//${host}/ws?token=${token}`

    try {
      const ws = new WebSocket(url)
      wsRef.current = ws

      ws.onopen = () => {
        setConnected(true)
        reconnectCount.current = 0

        const subscribedDevice = pendingDeviceRef.current || useWsStore.getState().subscribedDevice
        if (subscribedDevice) {
          sendSubscription(subscribedDevice)
        }
      }

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data)
          if (msg.type === 'data' && msg.device_id) {
            updateRealtimeData(msg.device_id, msg.data)
          } else if (msg.type === 'status' && msg.device_id) {
            updateDeviceStatusRealtime(msg.device_id, msg.status)
          } else if (msg.type === 'alarm' && msg.device_id && msg.alarm) {
            setLatestAlarm(msg.device_id, msg.alarm)
          }
        } catch {}
      }

      ws.onclose = () => {
        setConnected(false)
        wsRef.current = null
        if (reconnectCount.current < MAX_RECONNECT_ATTEMPTS) {
          reconnectTimer.current = setTimeout(() => {
            reconnectCount.current++
            connect()
          }, RECONNECT_INTERVAL)
        }
      }

      ws.onerror = () => {
        ws.close()
      }
    } catch {}
  }, [sendSubscription, setConnected, setLatestAlarm, updateDeviceStatusRealtime, updateRealtimeData])

  const disconnect = useCallback(() => {
    if (reconnectTimer.current) {
      clearTimeout(reconnectTimer.current)
    }
    if (wsRef.current) {
      wsRef.current.close()
      wsRef.current = null
    }
    setConnected(false)
  }, [setConnected])

  const subscribe = useCallback((deviceId) => {
    pendingDeviceRef.current = deviceId
    setSubscribedDevice(deviceId)
    sendSubscription(deviceId)
  }, [sendSubscription, setSubscribedDevice])

  const unsubscribe = useCallback((deviceId) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ action: 'unsubscribe', device_id: deviceId }))
    }
    if (pendingDeviceRef.current === deviceId) {
      pendingDeviceRef.current = null
    }
  }, [])

  useEffect(() => {
    connect()
    return () => disconnect()
  }, [connect, disconnect])

  return { subscribe, unsubscribe, disconnect }
}
