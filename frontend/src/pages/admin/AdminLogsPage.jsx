import { useEffect, useState } from 'react'
import { ScrollText, Filter, Search } from 'lucide-react'
import { motion } from 'framer-motion'
import { logAPI } from '../../api'
import dayjs from 'dayjs'

const LOG_TYPE_MAP = {
  data: { label: '数据', color: 'bg-cyber-cyan/10 text-cyber-cyan border border-cyber-cyan/20' },
  command: { label: '指令', color: 'bg-cyber-purple/10 text-cyber-purple border border-cyber-purple/20' },
  status: { label: '状态', color: 'bg-cyber-green/10 text-cyber-green border border-cyber-green/20' },
  operation: { label: '操作', color: 'bg-cyber-yellow/10 text-cyber-yellow border border-cyber-yellow/20' },
}

export default function AdminLogsPage() {
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState({ log_type: '', device_id: '' })

  const fetchLogs = async () => {
    setLoading(true)
    try {
      const params = {}
      if (filter.log_type) params.log_type = filter.log_type
      if (filter.device_id) params.device_id = filter.device_id
      const res = await logAPI.list(params)
      setLogs(res.data)
    } catch {}
    setLoading(false)
  }

  useEffect(() => { fetchLogs() }, [filter.log_type])

  const handleSearch = (e) => {
    e.preventDefault()
    fetchLogs()
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-cyber-text tracking-wide">系统日志</h1>
          <p className="text-sm text-cyber-muted mt-1">查看数据、指令、状态和操作日志</p>
        </div>
        <div className="glass-card-static px-4 py-2 text-xs text-cyber-muted">
          共 <span className="text-cyber-cyan font-bold">{logs.length}</span> 条记录
        </div>
      </div>

      {/* Filters */}
      <div className="glass-card-static p-4 mb-4">
        <form onSubmit={handleSearch} className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-cyber-dim" />
            <span className="text-xs text-cyber-muted uppercase tracking-wider">筛选</span>
          </div>
          <select
            value={filter.log_type}
            onChange={(e) => setFilter({ ...filter, log_type: e.target.value })}
            className="cyber-select"
          >
            <option value="">全部类型</option>
            <option value="data">数据日志</option>
            <option value="command">指令日志</option>
            <option value="status">状态日志</option>
            <option value="operation">操作日志</option>
          </select>
          <input
            placeholder="设备ID"
            value={filter.device_id}
            onChange={(e) => setFilter({ ...filter, device_id: e.target.value })}
            className="cyber-input w-48 text-xs py-1.5"
          />
          <button type="submit" className="cyber-btn-solid text-xs px-3 py-1.5 flex items-center">
            <Search className="w-3 h-3 mr-1" /> 搜索
          </button>
        </form>
      </div>

      {/* Log Table */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass-card-static overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="cyber-spinner"></div>
          </div>
        ) : logs.length === 0 ? (
          <div className="text-center py-20">
            <ScrollText className="w-14 h-14 mx-auto mb-4 text-cyber-dim opacity-40" />
            <p className="text-cyber-muted">暂无日志记录</p>
          </div>
        ) : (
          <div className="max-h-[calc(100vh-240px)] overflow-auto overscroll-contain">
            <table className="cyber-table min-w-[960px]">
              <thead className="sticky top-0 z-10 bg-cyber-surface/95 backdrop-blur">
                <tr>
                  <th className="w-44">时间</th>
                  <th className="w-24">类型</th>
                  <th className="w-36">设备ID</th>
                  <th>内容</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => {
                  const typeInfo = LOG_TYPE_MAP[log.log_type] || { label: log.log_type, color: 'bg-white/5 text-cyber-muted border border-cyber-border' }
                  return (
                    <tr key={log.id}>
                      <td className="text-cyber-muted whitespace-nowrap font-mono text-xs">
                        {dayjs(log.created_at).format('YYYY-MM-DD HH:mm:ss')}
                      </td>
                      <td>
                        <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium ${typeInfo.color}`}>
                          {typeInfo.label}
                        </span>
                      </td>
                      <td className="text-cyber-dim font-mono text-xs">{log.device_id || '-'}</td>
                      <td>
                        <code className="text-xs text-cyber-cyan/70 bg-cyber-cyan/[0.05] px-2 py-1 rounded font-mono break-all">
                          {JSON.stringify(log.content)}
                        </code>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </motion.div>
    </div>
  )
}
