import { useEffect, useRef, useCallback } from 'react'
import useWsStore from '../stores/wsStore'
import useDataStore from '../stores/dataStore'

const RECONNECT_INTERVAL = 3000
const MAX_RECONNECT_ATTEMPTS = 10

export default function useWebSocket() {
  const wsRef = useRef(null)
  const reconnectCount = useRef(0)
  const reconnectTimer = useRef(null)
  const { setConnected, setSubscribedDevice } = useWsStore()
  const { updateRealtimeData } = useDataStore()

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
      }

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data)
          if (msg.type === 'data' && msg.device_id) {
            updateRealtimeData(msg.device_id, msg.data)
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
  }, [setConnected, updateRealtimeData])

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
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ action: 'unsubscribe_all' }))
      wsRef.current.send(JSON.stringify({ action: 'subscribe', device_id: deviceId }))
      setSubscribedDevice(deviceId)
    }
  }, [setSubscribedDevice])

  const unsubscribe = useCallback((deviceId) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ action: 'unsubscribe', device_id: deviceId }))
    }
  }, [])

  useEffect(() => {
    connect()
    return () => disconnect()
  }, [connect, disconnect])

  return { subscribe, unsubscribe, disconnect }
}
