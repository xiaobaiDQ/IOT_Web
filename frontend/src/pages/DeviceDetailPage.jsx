import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Wifi, WifiOff, Send, History, Terminal, Gauge, ToggleRight, Type } from 'lucide-react'
import { motion } from 'framer-motion'
import ReactECharts from 'echarts-for-react'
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
function NumberDisplay({ propKey, propName, value }) {
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass-card-static p-4 sm:p-5">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <Gauge className="w-3.5 h-3.5 text-cyber-cyan" />
            <h3 className="text-sm font-semibold text-cyber-text">{propName}</h3>
          </div>
          <p className="text-[11px] text-cyber-dim font-mono break-all">{propKey}</p>
        </div>
        <div className="text-2xl sm:text-3xl font-bold data-value animate-data-flash shrink-0">
          {value !== undefined && value !== null ? value : '-'}
        </div>
      </div>
    </motion.div>
  )
}

export default function DeviceDetailPage() {
  const { deviceId } = useParams()
  const navigate = useNavigate()
  const { currentDevice, fetchDevice, clearCurrent } = useDeviceStore()
  const { realtimeData, sendCommand, fetchCommands, commands, fetchHistory, historyData, clearRealtimeData } = useDataStore()
  const { subscribe } = useWebSocket()
  const [tab, setTab] = useState('realtime')
  const [cmdLoading, setCmdLoading] = useState(false)

  useEffect(() => {
    fetchDevice(deviceId)
    fetchCommands(deviceId)
    return () => {
      clearCurrent()
      clearRealtimeData(deviceId)
    }
  }, [deviceId, fetchDevice, fetchCommands, clearCurrent, clearRealtimeData])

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

  const isOnline = currentDevice.status === 'online'
  const properties = currentDevice.properties || []
  const actions = currentDevice.actions || []
  const deviceData = isOnline ? { ...currentDevice.shadow, ...realtimeData[deviceId] } : {}

  const handleAction = async (key, value) => {
    setCmdLoading(true)
    try {
      await sendCommand(deviceId, { [key]: value })
      await fetchCommands(deviceId)
    } catch {}
    setCmdLoading(false)
  }

  const renderProperty = (prop) => {
    const value = deviceData[prop.key]
    switch (prop.type) {
      case 'number':
        return <NumberDisplay key={prop.key} propKey={prop.key} propName={prop.name} value={value} />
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
        </div>
      </div>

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

      {tab === 'charts' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {properties
            .filter((p) => p.type === 'number')
            .map((prop) => (
              <PropertyChart key={prop.key} deviceId={deviceId} propDef={prop} />
            ))}
          {properties.filter((p) => p.type === 'number').length === 0 && (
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
    </div>
  )
}
