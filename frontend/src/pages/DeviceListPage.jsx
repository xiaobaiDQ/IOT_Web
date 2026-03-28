import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Cpu, Wifi, WifiOff, ChevronRight, Zap, Bell } from 'lucide-react'
import { motion } from 'framer-motion'
import { alarmAPI } from '../api'
import AlarmThresholdModal from '../components/AlarmThresholdModal'
import useDeviceStore from '../stores/deviceStore'

const cardVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: (i) => ({
    opacity: 1, y: 0,
    transition: { delay: i * 0.05, duration: 0.3, ease: 'easeOut' },
  }),
}

function getMaxThreshold(rule) {
  if (!rule) return null
  return rule.max_threshold ?? rule.threshold ?? null
}

function getMinThreshold(rule) {
  if (!rule) return null
  return rule.min_threshold ?? null
}

function getThresholdSummary(rule) {
  return `下限 ${getMinThreshold(rule) ?? '-'} / 上限 ${getMaxThreshold(rule) ?? '-'}`
}

function isAlarmTriggered(rule, value) {
  if (!rule) return false
  const numericValue = Number(value)
  if (!Number.isFinite(numericValue)) return false
  const minThreshold = getMinThreshold(rule)
  const maxThreshold = getMaxThreshold(rule)
  return (minThreshold !== null && numericValue < minThreshold) || (maxThreshold !== null && numericValue > maxThreshold)
}

export default function DeviceListPage() {
  const navigate = useNavigate()
  const { devices, fetchDevices, loading } = useDeviceStore()
  const [alarmRulesByDevice, setAlarmRulesByDevice] = useState({})
  const [alarmSaving, setAlarmSaving] = useState(false)
  const [alarmTestingKey, setAlarmTestingKey] = useState('')
  const [alarmError, setAlarmError] = useState('')
  const [selectedAlarmConfig, setSelectedAlarmConfig] = useState(null)

  useEffect(() => {
    fetchDevices()
  }, [fetchDevices])

  useEffect(() => {
    const loadRules = async () => {
      if (!devices.length) {
        setAlarmRulesByDevice({})
        return
      }
      try {
        const results = await Promise.all(
          devices.map(async (device) => {
            try {
              const res = await alarmAPI.getRules(device.device_id)
              return [device.device_id, res.data]
            } catch {
              return [device.device_id, []]
            }
          })
        )
        setAlarmRulesByDevice(Object.fromEntries(results))
      } catch {
        setAlarmRulesByDevice({})
      }
    }
    loadRules()
  }, [devices])

  const onlineCount = devices.filter((d) => d.status === 'online').length

  const selectedRule = useMemo(() => {
    if (!selectedAlarmConfig) return null
    return (alarmRulesByDevice[selectedAlarmConfig.deviceId] || []).find((rule) => rule.key === selectedAlarmConfig.property.key) || null
  }, [alarmRulesByDevice, selectedAlarmConfig])

  const handleOpenAlarmConfig = (event, device, property) => {
    event.stopPropagation()
    setAlarmError('')
    setSelectedAlarmConfig({
      deviceId: device.device_id,
      property,
      currentValue: device.shadow?.[property.key],
    })
  }

  const handleCloseAlarmConfig = () => {
    setSelectedAlarmConfig(null)
    setAlarmError('')
  }

  const handleSaveAlarmRule = async (key, thresholds) => {
    if (!selectedAlarmConfig) return
    setAlarmSaving(true)
    setAlarmError('')
    try {
      const res = await alarmAPI.saveRule({
        device_id: selectedAlarmConfig.deviceId,
        key,
        ...thresholds,
        enabled: true,
      })
      setAlarmRulesByDevice((prev) => ({
        ...prev,
        [selectedAlarmConfig.deviceId]: [
          res.data,
          ...(prev[selectedAlarmConfig.deviceId] || []).filter((rule) => rule.key !== key),
        ],
      }))
    } catch (error) {
      setAlarmError(error.response?.data?.detail || '阈值保存失败')
    } finally {
      setAlarmSaving(false)
    }
  }

  const handleTestAlarm = async (key) => {
    if (!selectedAlarmConfig) return
    setAlarmTestingKey(key)
    setAlarmError('')
    try {
      const rawValue = selectedAlarmConfig.currentValue
      const numericValue = rawValue === undefined || rawValue === null || rawValue === '' ? undefined : Number(rawValue)
      await alarmAPI.testAlarm({
        device_id: selectedAlarmConfig.deviceId,
        key,
        value: Number.isFinite(numericValue) ? numericValue : undefined,
      })
    } catch (error) {
      setAlarmError(error.response?.data?.detail || '测试预警发送失败')
    } finally {
      setAlarmTestingKey('')
    }
  }

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-6">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-cyber-text tracking-wide">设备总览</h1>
          <p className="text-xs sm:text-sm text-cyber-muted mt-1">实时监控与管理你的设备</p>
        </div>
        <div className="flex items-center gap-4 self-start sm:self-auto">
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

            return (
              <motion.div
                key={device.device_id}
                custom={i}
                initial="hidden"
                animate="visible"
                variants={cardVariants}
                onClick={() => navigate(`/devices/${device.device_id}`)}
                className="glass-card p-4 sm:p-5 cursor-pointer group relative overflow-hidden"
              >
                {/* Top glow line for online devices */}
                {isOnline && (
                  <div className="absolute top-0 left-4 right-4 h-px bg-gradient-to-r from-transparent via-cyber-cyan/40 to-transparent" />
                )}

                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex items-center min-w-0">
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center border ${
                      isOnline
                        ? 'bg-cyber-cyan/10 border-cyber-cyan/20 shadow-glow-cyan'
                        : 'bg-white/[0.03] border-cyber-border'
                    }`}>
                      <Cpu className={`w-5 h-5 ${isOnline ? 'text-cyber-cyan' : 'text-cyber-dim'}`} />
                    </div>
                    <div className="ml-3 min-w-0">
                      <h3 className="font-semibold text-cyber-text text-sm truncate">{device.name}</h3>
                      <p className="text-[11px] text-cyber-dim mt-0.5 font-mono break-all">{device.device_id}</p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 shrink-0 text-cyber-dim group-hover:text-cyber-cyan transition-colors duration-200" />
                </div>

                <div className="flex items-center">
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

                <div className="mt-4 border-t border-cyber-border/60 pt-4">
                  <div className="mb-2 flex items-center gap-2 text-[11px] uppercase tracking-widest text-cyber-muted">
                    <Bell className="h-3 w-3" />
                    点击数据设置阈值
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {Object.entries(device.shadow || {})
                      .filter(([, value]) => typeof value === 'number')
                      .map(([key, value]) => {
                        const rule = (alarmRulesByDevice[device.device_id] || []).find((item) => item.key === key)
                        const isAlarm = isAlarmTriggered(rule, value)
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={(event) => handleOpenAlarmConfig(event, device, { key, name: key, type: 'number' })}
                            className={`rounded-lg border px-3 py-2 text-left transition-all ${
                              isAlarm
                                ? 'border-red-500/40 bg-red-500/10 text-red-200'
                                : 'border-cyber-border bg-white/[0.03] text-cyber-text hover:border-cyber-cyan/30'
                            }`}
                          >
                            <div className="text-[10px] font-mono text-cyber-dim break-all">{key}</div>
                            <div className="mt-1 text-sm font-semibold">{String(value)}</div>
                            <div className={`mt-1 text-[10px] ${isAlarm ? 'text-red-300' : 'text-cyber-muted'}`}>
                              {rule ? getThresholdSummary(rule) : '未设置阈值'}
                            </div>
                          </button>
                        )
                      })}
                    {Object.entries(device.shadow || {}).filter(([, value]) => typeof value === 'number').length === 0 && (
                      <div className="text-xs text-cyber-dim">当前没有可配置的数值型实时数据</div>
                    )}
                  </div>
                </div>
              </motion.div>
            )
          })}
        </div>
      )}

      <AlarmThresholdModal
        open={!!selectedAlarmConfig}
        deviceId={selectedAlarmConfig?.deviceId}
        property={selectedAlarmConfig?.property}
        currentValue={selectedAlarmConfig?.currentValue}
        rule={selectedRule}
        saving={alarmSaving}
        testing={selectedAlarmConfig ? alarmTestingKey === selectedAlarmConfig.property.key : false}
        error={alarmError}
        onClose={handleCloseAlarmConfig}
        onSave={handleSaveAlarmRule}
        onTest={handleTestAlarm}
      />
    </div>
  )
}
