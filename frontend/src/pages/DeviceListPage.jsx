import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Cpu, Wifi, WifiOff, ChevronRight, Zap } from 'lucide-react'
import { motion } from 'framer-motion'
import useDeviceStore from '../stores/deviceStore'
import useDataStore from '../stores/dataStore'

const cardVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: (i) => ({
    opacity: 1, y: 0,
    transition: { delay: i * 0.05, duration: 0.3, ease: 'easeOut' },
  }),
}

export default function DeviceListPage() {
  const navigate = useNavigate()
  const { devices, fetchDevices, loading } = useDeviceStore()
  const realtimeData = useDataStore((s) => s.realtimeData)

  useEffect(() => {
    fetchDevices()
  }, [fetchDevices])

  const onlineCount = devices.filter((d) => d.status === 'online').length

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-cyber-text tracking-wide">设备总览</h1>
          <p className="text-sm text-cyber-muted mt-1">实时监控与管理所有设备</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="glass-card-static px-4 py-2 flex items-center gap-2">
            <Zap className="w-3.5 h-3.5 text-cyber-green" />
            <span className="text-xs text-cyber-muted">在线</span>
            <span className="text-sm font-bold text-cyber-green">{onlineCount}</span>
            <span className="text-cyber-dim text-xs">/</span>
            <span className="text-sm font-medium text-cyber-text">{devices.length}</span>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="cyber-spinner"></div>
        </div>
      ) : devices.length === 0 ? (
        <div className="text-center py-20">
          <Cpu className="w-14 h-14 mx-auto mb-4 text-cyber-dim opacity-40" />
          <p className="text-cyber-muted">暂无设备</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {devices.map((device, i) => {
            const isOnline = device.status === 'online'
            const shadow = { ...device.shadow, ...realtimeData[device.device_id] }

            return (
              <motion.div
                key={device.device_id}
                custom={i}
                initial="hidden"
                animate="visible"
                variants={cardVariants}
                onClick={() => navigate(`/devices/${device.device_id}`)}
                className="glass-card p-5 cursor-pointer group relative overflow-hidden"
              >
                {/* Top glow line for online devices */}
                {isOnline && (
                  <div className="absolute top-0 left-4 right-4 h-px bg-gradient-to-r from-transparent via-cyber-cyan/40 to-transparent" />
                )}

                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center">
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center border ${
                      isOnline
                        ? 'bg-cyber-cyan/10 border-cyber-cyan/20 shadow-glow-cyan'
                        : 'bg-white/[0.03] border-cyber-border'
                    }`}>
                      <Cpu className={`w-5 h-5 ${isOnline ? 'text-cyber-cyan' : 'text-cyber-dim'}`} />
                    </div>
                    <div className="ml-3">
                      <h3 className="font-semibold text-cyber-text text-sm">{device.name}</h3>
                      <p className="text-[11px] text-cyber-dim mt-0.5 font-mono">{device.device_id}</p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-cyber-dim group-hover:text-cyber-cyan transition-colors duration-200" />
                </div>

                <div className="flex items-center mb-3">
                  {isOnline ? (
                    <span className="badge-online">
                      <Wifi className="w-3 h-3 mr-1" /> 在线
                    </span>
                  ) : (
                    <span className="badge-offline">
                      <WifiOff className="w-3 h-3 mr-1" /> 离线
                    </span>
                  )}
                </div>

                {Object.keys(shadow).length > 0 && (
                  <div className="border-t border-cyber-border/50 pt-3 space-y-1.5">
                    {Object.entries(shadow).slice(0, 3).map(([key, value]) => (
                      <div key={key} className="flex justify-between text-xs">
                        <span className="text-cyber-muted">{key}</span>
                        <span className="data-value text-sm font-medium">
                          {typeof value === 'boolean' ? (value ? 'ON' : 'OFF') : String(value)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </motion.div>
            )
          })}
        </div>
      )}
    </div>
  )
}
