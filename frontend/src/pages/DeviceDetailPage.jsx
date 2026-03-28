import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Wifi, WifiOff, Send, History, Terminal, Gauge, Type, BellRing, TriangleAlert, Mail, Save } from 'lucide-react'
import { motion } from 'framer-motion'
import ReactECharts from 'echarts-for-react'
import { alarmAPI, deviceAPI } from '../api'
import AlarmAlertDialog from '../components/AlarmAlertDialog'
import AlarmThresholdModal from '../components/AlarmThresholdModal'
import useDeviceStore from '../stores/deviceStore'
import useDataStore from '../stores/dataStore'
import useWebSocket from '../hooks/useWebSocket'
import dayjs from 'dayjs'

const beijingTimeFormatter = new Intl.DateTimeFormat('zh-CN', {
  timeZone: 'Asia/Shanghai',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
})

function formatBeijingTime(timestamp) {
  return beijingTimeFormatter.format(new Date(timestamp))
}

const ALARM_ACK_WINDOW_MS = 5 * 60 * 1000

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

function buildAlarmMuteKey(deviceId, key) {
  return `alarm_ack_${deviceId}_${key}`
}

function parseEmailInput(value) {
  return Array.from(new Set(value.split(/[\n,;\s]+/).map((item) => item.trim()).filter(Boolean)))
}

/* ===== Dark ECharts Theme ===== */
function PropertyChart({ deviceId, propDef }) {
  const { fetchChartData, chartData } = useDataStore()
  const [hours, setHours] = useState(24)

  useEffect(() => {
    fetchChartData(deviceId, propDef.key, hours)
  }, [deviceId, propDef.key, hours, fetchChartData])

  const data = chartData[propDef.key]
  if (!data || !data.data) return null

  const option = {
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(15, 23, 42, 0.9)',
      borderColor: 'rgba(0, 245, 255, 0.2)',
      textStyle: { color: '#e2e8f0', fontSize: 12 },
      formatter: (params) => {
        const point = data.data[params[0]?.dataIndex]
        const time = point ? formatBeijingTime(point.timestamp) : ''
        const lines = params.map((item) => `${item.marker}${item.seriesName}：${item.value}`)
        return [time, ...lines].join('<br/>')
      },
    },
    grid: { left: '3%', right: '4%', bottom: '3%', top: '14%', containLabel: true },
    xAxis: {
      type: 'category',
      data: data.data.map((d) => formatBeijingTime(d.timestamp)),
      axisLabel: { fontSize: 10, color: '#475569' },
      axisLine: { lineStyle: { color: '#1e293b' } },
      axisTick: { lineStyle: { color: '#1e293b' } },
    },
    yAxis: {
      type: 'value',
      axisLabel: { fontSize: 10, color: '#475569' },
      splitLine: { lineStyle: { color: 'rgba(0, 245, 255, 0.04)' } },
      axisLine: { show: false },
    },
    series: [{
      name: propDef.name,
      type: 'line',
      smooth: true,
      symbol: 'circle',
      symbolSize: 4,
      data: data.data.map((d) => d.value),
      lineStyle: { color: '#00f5ff', width: 2, shadowColor: 'rgba(0,245,255,0.3)', shadowBlur: 8 },
      areaStyle: {
        color: {
          type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
          colorStops: [
            { offset: 0, color: 'rgba(0,245,255,0.12)' },
            { offset: 1, color: 'rgba(0,245,255,0.01)' },
          ],
        },
      },
      itemStyle: { color: '#00f5ff', borderColor: '#0b1220', borderWidth: 1 },
    }],
  }

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="glass-card-static p-4 sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-3">
        <h3 className="text-sm font-semibold text-cyber-text">{propDef.name}</h3>
        <select
          value={hours}
          onChange={(e) => setHours(Number(e.target.value))}
          className="cyber-select text-xs w-full sm:w-auto"
        >
          <option value={1}>1小时</option>
          <option value={6}>6小时</option>
          <option value={24}>24小时</option>
          <option value={72}>3天</option>
          <option value={168}>7天</option>
        </select>
      </div>
      <ReactECharts option={option} style={{ height: 220, width: '100%' }} />
    </motion.div>
  )
}

/* ===== Glowing Toggle Switch ===== */
function BooleanSwitch({ propKey, propName, value, onToggle }) {
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass-card-static p-4 sm:p-5 flex items-center justify-between gap-4">
      <div className="min-w-0">
        <h3 className="text-sm font-semibold text-cyber-text">{propName}</h3>
        <p className="text-[11px] text-cyber-dim mt-0.5 font-mono break-all">{propKey}</p>
      </div>
      <button
        onClick={() => onToggle(propKey, !value)}
        type="button"
        className={`relative w-14 h-7 rounded-full transition-all duration-300 ${
          value
            ? 'bg-cyber-cyan/20 border border-cyber-cyan/40 shadow-glow-cyan'
            : 'bg-white/[0.05] border border-cyber-border'
        }`}
      >
        <span
          className={`absolute top-[3px] left-[3px] w-[22px] h-[22px] rounded-full transition-all duration-300 ${
            value
              ? 'translate-x-7 bg-cyber-cyan shadow-[0_0_10px_rgba(0,245,255,0.5)]'
              : 'bg-cyber-dim'
          }`}
        />
      </button>
    </motion.div>
  )
}

/* ===== String Value Display ===== */
function StringDisplay({ propKey, propName, value }) {
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass-card-static p-4 sm:p-5">
      <div className="flex items-center gap-2 mb-1">
        <Type className="w-3.5 h-3.5 text-cyber-purple" />
        <h3 className="text-sm font-semibold text-cyber-text">{propName}</h3>
      </div>
      <p className="text-[11px] text-cyber-dim font-mono break-all">{propKey}</p>
      <p className="mt-3 text-base sm:text-lg font-medium text-cyber-text break-all">{value ?? '-'}</p>
    </motion.div>
  )
}

/* ===== Number Value Display (large glowing) ===== */
function NumberDisplay({ propKey, propName, value, rule, isAlarm, onConfigure }) {
  return (
    <motion.button
      type="button"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      onClick={() => onConfigure({ key: propKey, name: propName, type: 'number' })}
      className={`glass-card-static w-full p-4 sm:p-5 text-left transition-all duration-200 ${
        isAlarm
          ? 'border border-red-500/40 bg-red-500/10 shadow-[0_0_20px_rgba(239,68,68,0.18)]'
          : 'hover:border hover:border-cyber-cyan/20'
      }`}
    >
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <Gauge className={`w-3.5 h-3.5 ${isAlarm ? 'text-red-300' : 'text-cyber-cyan'}`} />
            <h3 className={`text-sm font-semibold ${isAlarm ? 'text-red-200' : 'text-cyber-text'}`}>{propName}</h3>
          </div>
          <p className="text-[11px] text-cyber-dim font-mono break-all">{propKey}</p>
          <p className={`mt-2 text-xs ${isAlarm ? 'text-red-300' : 'text-cyber-muted'}`}>
            {rule ? getThresholdSummary(rule) : '点击设置报警阈值'}
          </p>
        </div>
        <div className={`text-2xl sm:text-3xl font-bold shrink-0 ${isAlarm ? 'text-red-300' : 'data-value animate-data-flash'}`}>
          {value !== undefined && value !== null ? value : '-'}
        </div>
      </div>
      {isAlarm ? (
        <div className="mt-3 flex items-center gap-2 text-xs text-red-300">
          <TriangleAlert className="h-3.5 w-3.5" />
          已超出阈值范围，系统会按规则发送邮件告警
        </div>
      ) : null}
    </motion.button>
  )
}

export default function DeviceDetailPage() {
  const { deviceId } = useParams()
  const navigate = useNavigate()
  const { currentDevice, fetchDevice, clearCurrent } = useDeviceStore()
  const {
    realtimeData,
    sendCommand,
    fetchCommands,
    commands,
    fetchHistory,
    historyData,
    clearRealtimeData,
    latestAlarms,
    setLatestAlarm,
    clearLatestAlarm,
  } = useDataStore()
  const { subscribe } = useWebSocket()
  const [tab, setTab] = useState('realtime')
  const [cmdLoading, setCmdLoading] = useState(false)
  const [alarmRules, setAlarmRules] = useState([])
  const [alarmSaving, setAlarmSaving] = useState(false)
  const [alarmTestingKey, setAlarmTestingKey] = useState('')
  const [alarmError, setAlarmError] = useState('')
  const [selectedProperty, setSelectedProperty] = useState(null)
  const [emailInput, setEmailInput] = useState('')
  const [emailSaving, setEmailSaving] = useState(false)
  const [emailDirty, setEmailDirty] = useState(false)
  const [emailFocused, setEmailFocused] = useState(false)
  const [alarmDialog, setAlarmDialog] = useState(null)
  const [alarmDialogOpen, setAlarmDialogOpen] = useState(false)

  useEffect(() => {
    fetchDevice(deviceId)
    fetchCommands(deviceId)
    return () => {
      clearCurrent()
      clearRealtimeData(deviceId)
      clearLatestAlarm(deviceId)
    }
  }, [deviceId, fetchDevice, fetchCommands, clearCurrent, clearLatestAlarm, clearRealtimeData])

  useEffect(() => {
    const loadAlarmRules = async () => {
      if (!deviceId) return
      try {
        const res = await alarmAPI.getRules(deviceId)
        setAlarmRules(res.data)
      } catch {
        setAlarmRules([])
      }
    }
    loadAlarmRules()
  }, [deviceId])

  useEffect(() => {
    if (emailDirty || emailFocused) {
      return
    }
    setEmailInput((currentDevice?.alert_emails || []).join('\n'))
  }, [currentDevice, emailDirty, emailFocused])

  useEffect(() => {
    if (!deviceId) return

    const timer = setInterval(() => {
      fetchDevice(deviceId)
    }, 3000)

    return () => clearInterval(timer)
  }, [deviceId, fetchDevice])

  useEffect(() => {
    if (currentDevice && currentDevice.shadow && !realtimeData[deviceId]) {
      useDataStore.getState().setRealtimeData(deviceId, currentDevice.shadow)
    }
  }, [currentDevice, deviceId, realtimeData])

  useEffect(() => {
    if (deviceId) subscribe(deviceId)
  }, [deviceId, subscribe])

  const latestAlarm = latestAlarms[deviceId]
  const isOnline = currentDevice?.status === 'online'
  const properties = currentDevice?.properties || []
  const actions = currentDevice?.actions || []
  const deviceData = isOnline ? { ...(currentDevice?.shadow || {}), ...realtimeData[deviceId] } : {}
  const alarmRuleMap = alarmRules.reduce((acc, rule) => {
    acc[rule.key] = rule
    return acc
  }, {})
  const firstAvailableAlarmRule = alarmRules.find((rule) => rule.enabled)
  const numericProperties = properties.filter((prop) => prop.type === 'number')

  useEffect(() => {
    const latestAlarm = latestAlarms[deviceId]
    if (!latestAlarm?.key) return
    if (!latestAlarm.is_test) {
      const muteUntil = Number(localStorage.getItem(buildAlarmMuteKey(deviceId, latestAlarm.key)) || 0)
      if (Date.now() < muteUntil) {
        return
      }
    }
    setAlarmDialog(latestAlarm)
    setAlarmDialogOpen(true)
  }, [deviceId, latestAlarms])

  useEffect(() => {
    if (tab === 'history') fetchHistory(deviceId)
  }, [tab, deviceId, fetchHistory])

  if (!currentDevice) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="cyber-spinner"></div>
      </div>
    )
  }

  const handleAction = async (key, value) => {
    setCmdLoading(true)
    try {
      await sendCommand(deviceId, { [key]: value })
      await fetchCommands(deviceId)
    } catch {}
    setCmdLoading(false)
  }

  const handleOpenAlarm = (property) => {
    setSelectedProperty(property)
    setAlarmError('')
  }

  const handleCloseAlarm = () => {
    setSelectedProperty(null)
    setAlarmError('')
  }

  const handleSaveAlarmRule = async (key, thresholds) => {
    setAlarmSaving(true)
    setAlarmError('')
    try {
      const res = await alarmAPI.saveRule({
        device_id: deviceId,
        key,
        ...thresholds,
        enabled: true,
      })
      setAlarmRules((prev) => [res.data, ...prev.filter((rule) => rule.key !== key)])
    } catch (error) {
      setAlarmError(error.response?.data?.detail || '阈值保存失败')
    } finally {
      setAlarmSaving(false)
    }
  }

  const handleTestAlarm = async (key) => {
    setAlarmTestingKey(key)
    setAlarmError('')
    try {
      const rawValue = deviceData[key]
      const numericValue = rawValue === undefined || rawValue === null || rawValue === '' ? undefined : Number(rawValue)
      const res = await alarmAPI.testAlarm({
        device_id: deviceId,
        key,
        value: Number.isFinite(numericValue) ? numericValue : undefined,
      })
      setLatestAlarm(deviceId, {
        ...res.data,
        key,
        threshold: alarmRuleMap[key]?.threshold,
        min_threshold: alarmRuleMap[key]?.min_threshold,
        max_threshold: alarmRuleMap[key]?.max_threshold,
        is_test: true,
      })
    } catch (error) {
      setAlarmError(error.response?.data?.detail || '测试预警发送失败')
    } finally {
      setAlarmTestingKey('')
    }
  }

  const handleSaveAlertEmails = async () => {
    setEmailSaving(true)
    setAlarmError('')
    try {
      await deviceAPI.update(deviceId, { alert_emails: parseEmailInput(emailInput) })
      setEmailDirty(false)
      await fetchDevice(deviceId)
    } catch (error) {
      setAlarmError(error.response?.data?.detail || '告警邮箱保存失败')
    } finally {
      setEmailSaving(false)
    }
  }

  const handleConfirmAlarmDialog = () => {
    if (alarmDialog && !alarmDialog.is_test && alarmDialog.key) {
      localStorage.setItem(buildAlarmMuteKey(deviceId, alarmDialog.key), String(Date.now() + ALARM_ACK_WINDOW_MS))
    }
    setAlarmDialogOpen(false)
    setAlarmDialog(null)
    clearLatestAlarm(deviceId)
  }

  const handleCloseAlarmDialog = () => {
    setAlarmDialogOpen(false)
    setAlarmDialog(null)
  }

  const renderProperty = (prop) => {
    const value = deviceData[prop.key]
    switch (prop.type) {
      case 'number':
        return (
          <NumberDisplay
            key={prop.key}
            propKey={prop.key}
            propName={prop.name}
            value={value}
            rule={alarmRuleMap[prop.key]}
            isAlarm={isAlarmTriggered(alarmRuleMap[prop.key], value)}
            onConfigure={handleOpenAlarm}
          />
        )
      case 'boolean':
        return <BooleanSwitch key={prop.key} propKey={prop.key} propName={prop.name} value={!!value} onToggle={handleAction} />
      case 'string':
        return <StringDisplay key={prop.key} propKey={prop.key} propName={prop.name} value={value} />
      default:
        return <StringDisplay key={prop.key} propKey={prop.key} propName={prop.name} value={String(value ?? '')} />
    }
  }

  const tabs = [
    { key: 'realtime', label: '实时数据', icon: Wifi },
    { key: 'alarm', label: '邮箱告警', icon: Mail },
    { key: 'charts', label: '数据图表', icon: Terminal },
    { key: 'history', label: '历史数据', icon: History },
    { key: 'commands', label: '指令记录', icon: Send },
  ]

  return (
    <div>
      <div className="flex items-start gap-3 sm:gap-4 mb-6">
        <button onClick={() => navigate('/')} className="shrink-0 p-2 rounded-lg border border-transparent hover:border-cyber-cyan/20 hover:bg-cyber-cyan/5 transition-all duration-200">
          <ArrowLeft className="w-5 h-5 text-cyber-muted" />
        </button>
        <div className="flex-1 min-w-0">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
            <h1 className="text-lg sm:text-xl font-bold text-cyber-text tracking-wide break-words">{currentDevice.name}</h1>
            {isOnline ? (
              <span className="badge-online self-start"><Wifi className="w-3 h-3 mr-1" /> 在线</span>
            ) : (
              <span className="badge-offline self-start"><WifiOff className="w-3 h-3 mr-1" /> 离线</span>
            )}
          </div>
          <p className="text-sm text-cyber-dim mt-0.5 font-mono text-xs break-all">
            {currentDevice.product_name && <span className="text-cyber-muted">{currentDevice.product_name} · </span>}{deviceId}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-cyber-border px-3 py-1 text-xs text-cyber-muted">
              已配置阈值 {alarmRules.length} 项
            </span>
            <span className="rounded-full border border-cyber-border px-3 py-1 text-xs text-cyber-muted">
              告警邮箱 {(currentDevice.alert_emails || []).length || 1} 个
            </span>
            <button
              type="button"
              onClick={() => firstAvailableAlarmRule && handleTestAlarm(firstAvailableAlarmRule.key)}
              disabled={!firstAvailableAlarmRule || alarmTestingKey === firstAvailableAlarmRule.key}
              className="inline-flex items-center gap-2 rounded-full border border-cyber-purple/30 bg-cyber-purple/10 px-3 py-1 text-xs font-medium text-cyber-purple transition hover:bg-cyber-purple/20 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <BellRing className="h-3.5 w-3.5" />
              {alarmTestingKey === firstAvailableAlarmRule?.key ? '测试中...' : '测试预警'}
            </button>
          </div>
        </div>
      </div>

      {latestAlarm ? (
        <div className={`mb-6 rounded-xl border px-4 py-3 ${latestAlarm.is_test ? 'border-cyber-purple/30 bg-cyber-purple/10 text-cyber-purple' : 'border-red-500/30 bg-red-500/10 text-red-300'}`}>
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="text-sm font-semibold">{latestAlarm.is_test ? '测试预警已触发' : '设备告警已触发'}</div>
              <div className="mt-1 text-sm break-words">{latestAlarm.message}</div>
            </div>
            <button type="button" onClick={() => clearLatestAlarm(deviceId)} className="text-xs text-cyber-muted transition hover:text-cyber-text">关闭</button>
          </div>
        </div>
      ) : null}

      <div className="glass-card-static rounded-xl p-1 mb-6 overflow-x-auto">
        <div className="flex space-x-1 w-max min-w-full">
          {tabs.map((t) => {
            const Icon = t.icon
            const active = tab === t.key
            return (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={`flex items-center whitespace-nowrap px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm transition-all duration-200 ${
                  active
                    ? 'bg-cyber-cyan/10 text-cyber-cyan border border-cyber-cyan/20 shadow-glow-cyan font-medium'
                    : 'text-cyber-muted hover:text-cyber-text border border-transparent'
                }`}
              >
                <Icon className="w-3.5 h-3.5 mr-1.5" />
                {t.label}
              </button>
            )
          })}
        </div>
      </div>

      {tab === 'realtime' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }}>
          {properties.length > 0 && (
            <div className="mb-6">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-1 h-4 bg-cyber-cyan rounded-full" />
                <h2 className="text-xs font-semibold text-cyber-muted uppercase tracking-widest">属性</h2>
              </div>
              <p className="mb-4 text-xs text-cyber-dim">点击数值卡片即可动态设置报警阈值；超过阈值后卡片会变红，并由后端发送邮件告警。</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {properties.map(renderProperty)}
              </div>
            </div>
          )}
          {actions.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-4">
                <div className="w-1 h-4 bg-cyber-purple rounded-full" />
                <h2 className="text-xs font-semibold text-cyber-muted uppercase tracking-widest">控制</h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {actions.map((action) => (
                  <BooleanSwitch
                    key={action.key}
                    propKey={action.key}
                    propName={action.name}
                    value={!!deviceData[action.key]}
                    onToggle={handleAction}
                  />
                ))}
              </div>
            </div>
          )}
        </motion.div>
      )}

      {tab === 'alarm' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
          <div className="glass-card-static p-4 sm:p-5">
            <div className="mb-4 flex items-center gap-2">
              <div className="w-1 h-4 bg-cyber-purple rounded-full" />
              <h2 className="text-xs font-semibold text-cyber-muted uppercase tracking-widest">邮箱告警</h2>
            </div>
            <p className="mb-3 text-sm text-cyber-dim">在这里维护当前设备的告警接收邮箱。支持多个邮箱，使用换行、逗号或空格分隔。留空时默认发送到你的账号邮箱。</p>
            <textarea
              value={emailInput}
              onChange={(e) => {
                setEmailInput(e.target.value)
                setEmailDirty(true)
              }}
              onFocus={() => setEmailFocused(true)}
              onBlur={() => setEmailFocused(false)}
              rows={4}
              className="cyber-input min-h-[120px] w-full resize-y"
              placeholder="example1@qq.com&#10;example2@qq.com"
            />
            <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-cyber-dim">当前生效邮箱：{parseEmailInput(emailInput).length ? parseEmailInput(emailInput).join('、') : '默认账号邮箱'}</p>
              <button
                type="button"
                onClick={handleSaveAlertEmails}
                disabled={emailSaving}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-cyber-cyan/30 bg-cyber-cyan/10 px-4 py-2 text-sm font-medium text-cyber-cyan transition hover:bg-cyber-cyan/20 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Save className="h-4 w-4" />
                {emailSaving ? '保存中...' : '保存告警邮箱'}
              </button>
            </div>
          </div>

          <div className="glass-card-static p-4 sm:p-5">
            <div className="mb-4 flex items-center gap-2">
              <div className="w-1 h-4 bg-cyber-cyan rounded-full" />
              <h2 className="text-xs font-semibold text-cyber-muted uppercase tracking-widest">阈值规则</h2>
            </div>
            <p className="mb-4 text-sm text-cyber-dim">每个数值属性都支持配置“不低于”和“不超过”阈值。超出范围后会变红并推送邮件。</p>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {numericProperties.map((prop) => {
                const rule = alarmRuleMap[prop.key]
                const value = deviceData[prop.key]
                const alarmed = isAlarmTriggered(rule, value)
                return (
                  <div key={prop.key} className={`rounded-xl border p-4 ${alarmed ? 'border-red-500/40 bg-red-500/10' : 'border-cyber-border bg-white/[0.02]'}`}>
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className={`text-sm font-semibold ${alarmed ? 'text-red-200' : 'text-cyber-text'}`}>{prop.name}</div>
                        <div className="mt-1 text-xs font-mono text-cyber-dim break-all">{prop.key}</div>
                      </div>
                      <div className={`text-xl font-bold ${alarmed ? 'text-red-300' : 'text-cyber-text'}`}>{value ?? '-'}</div>
                    </div>
                    <div className="mt-3 text-xs text-cyber-muted">{rule ? getThresholdSummary(rule) : '未设置阈值范围'}</div>
                    <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                      <button
                        type="button"
                        onClick={() => handleOpenAlarm(prop)}
                        className="rounded-lg border border-cyber-cyan/30 bg-cyber-cyan/10 px-3 py-2 text-sm font-medium text-cyber-cyan transition hover:bg-cyber-cyan/20"
                      >
                        设置阈值范围
                      </button>
                      <button
                        type="button"
                        onClick={() => handleTestAlarm(prop.key)}
                        disabled={!rule || alarmTestingKey === prop.key}
                        className="rounded-lg border border-cyber-purple/30 bg-cyber-purple/10 px-3 py-2 text-sm font-medium text-cyber-purple transition hover:bg-cyber-purple/20 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {alarmTestingKey === prop.key ? '发送中...' : '测试预警'}
                      </button>
                    </div>
                  </div>
                )
              })}
              {numericProperties.length === 0 ? <p className="text-cyber-dim text-sm">当前设备没有可配置阈值的数值型属性。</p> : null}
            </div>
          </div>
        </motion.div>
      )}

      {tab === 'charts' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {numericProperties
            .map((prop) => (
              <PropertyChart key={prop.key} deviceId={deviceId} propDef={prop} />
            ))}
          {numericProperties.length === 0 && (
            <p className="text-cyber-dim text-sm col-span-2 text-center py-10">无数值类型属性，无法展示图表</p>
          )}
        </motion.div>
      )}

      {tab === 'history' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card-static overflow-hidden">
          <div className="overflow-x-auto">
            <table className="cyber-table min-w-[560px]">
              <thead>
                <tr>
                  <th>时间</th>
                  <th>数据</th>
                </tr>
              </thead>
              <tbody>
                {historyData.length === 0 ? (
                  <tr><td colSpan={2} className="text-center py-10 text-cyber-dim">暂无历史数据</td></tr>
                ) : (
                  historyData.map((item) => (
                    <tr key={item.id}>
                      <td className="text-cyber-muted whitespace-nowrap font-mono text-xs">
                        {dayjs(item.created_at).format('YYYY-MM-DD HH:mm:ss')}
                      </td>
                      <td>
                        <code className="text-xs text-cyber-cyan/80 bg-cyber-cyan/[0.06] px-2 py-1 rounded font-mono break-all">
                          {JSON.stringify(item.data)}
                        </code>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </motion.div>
      )}

      {tab === 'commands' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card-static overflow-hidden">
          <div className="overflow-x-auto">
            <table className="cyber-table min-w-[560px]">
              <thead>
                <tr>
                  <th>时间</th>
                  <th>指令</th>
                  <th>状态</th>
                </tr>
              </thead>
              <tbody>
                {commands.length === 0 ? (
                  <tr><td colSpan={3} className="text-center py-10 text-cyber-dim">暂无指令记录</td></tr>
                ) : (
                  commands.map((cmd) => (
                    <tr key={cmd.id}>
                      <td className="text-cyber-muted whitespace-nowrap font-mono text-xs">
                        {dayjs(cmd.created_at).format('YYYY-MM-DD HH:mm:ss')}
                      </td>
                      <td>
                        <code className="text-xs text-cyber-purple/80 bg-cyber-purple/[0.06] px-2 py-1 rounded font-mono break-all">
                          {JSON.stringify(cmd.command)}
                        </code>
                      </td>
                      <td>
                        <span className={
                          cmd.status === 'success' ? 'badge-success' :
                          cmd.status === 'fail' ? 'badge-fail' : 'badge-pending'
                        }>
                          {cmd.status === 'success' ? '成功' : cmd.status === 'fail' ? '失败' : '等待中'}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </motion.div>
      )}
      <AlarmThresholdModal
        open={!!selectedProperty}
        deviceId={deviceId}
        property={selectedProperty}
        currentValue={selectedProperty ? deviceData[selectedProperty.key] : undefined}
        rule={selectedProperty ? alarmRuleMap[selectedProperty.key] : null}
        saving={alarmSaving}
        testing={selectedProperty ? alarmTestingKey === selectedProperty.key : false}
        error={alarmError}
        onClose={handleCloseAlarm}
        onSave={handleSaveAlarmRule}
        onTest={handleTestAlarm}
      />
      <AlarmAlertDialog
        alarm={alarmDialog}
        open={alarmDialogOpen}
        onConfirm={handleConfirmAlarmDialog}
        onClose={handleCloseAlarmDialog}
      />
    </div>
  )
}
