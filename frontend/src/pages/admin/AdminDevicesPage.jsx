import { useEffect, useState } from 'react'
import { Cpu, Plus, Trash2, X, Save, Wifi, WifiOff } from 'lucide-react'
import { motion } from 'framer-motion'
import { deviceAPI, productAPI } from '../../api'

function DeviceFormModal({ products, onClose, onSaved }) {
  const [form, setForm] = useState({
    device_id: '',
    name: '',
    product_id: products[0]?.id || '',
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setError('')
    try {
      await deviceAPI.create(form)
      onSaved()
    } catch (err) {
      setError(err.response?.data?.detail || '创建失败')
    }
    setSaving(false)
  }

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="glass-card w-full max-w-md max-h-[90vh] overflow-y-auto shadow-glow-cyan-lg"
      >
        <div className="flex items-center justify-between px-4 sm:px-6 py-4 border-b border-cyber-border">
          <h2 className="text-lg font-bold text-cyber-text">添加设备</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg border border-transparent hover:border-cyber-cyan/20 text-cyber-dim hover:text-cyber-cyan transition-all">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-lg border border-cyber-red/30 bg-cyber-red/10 text-sm text-cyber-red">{error}</div>
          )}

          <div>
            <label className="block text-xs font-medium text-cyber-muted mb-1.5 uppercase tracking-wider">设备ID</label>
            <input value={form.device_id} onChange={(e) => setForm({ ...form, device_id: e.target.value })} className="cyber-input" placeholder="唯一设备标识符" required />
          </div>

          <div>
            <label className="block text-xs font-medium text-cyber-muted mb-1.5 uppercase tracking-wider">设备名称</label>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="cyber-input" placeholder="设备显示名称" required />
          </div>

          <div>
            <label className="block text-xs font-medium text-cyber-muted mb-1.5 uppercase tracking-wider">所属产品</label>
            <select value={form.product_id} onChange={(e) => setForm({ ...form, product_id: e.target.value })} className="cyber-input" required>
              {products.map((p) => (
                <option key={p.id} value={p.id}>{p.name} ({p.product_key})</option>
              ))}
            </select>
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="cyber-btn text-xs px-4 py-2 w-full sm:w-auto">取消</button>
            <button type="submit" disabled={saving} className="cyber-btn-solid text-xs px-4 py-2 flex items-center justify-center w-full sm:w-auto">
              <Save className="w-3.5 h-3.5 mr-1.5" />
              {saving ? '创建中...' : '创建'}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  )
}

export default function AdminDevicesPage() {
  const [devices, setDevices] = useState([])
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)

  const fetchData = async () => {
    setLoading(true)
    try {
      const [devRes, prodRes] = await Promise.all([deviceAPI.list(), productAPI.list()])
      setDevices(devRes.data)
      setProducts(prodRes.data)
    } catch {}
    setLoading(false)
  }

  useEffect(() => { fetchData() }, [])

  const getProductName = (productId) => {
    const p = products.find((pr) => pr.id === productId)
    return p ? p.name : '-'
  }

  const handleDelete = async (device) => {
    if (!window.confirm(`确定删除设备 "${device.name}" 吗？`)) return
    try {
      await deviceAPI.delete(device.device_id)
      fetchData()
    } catch {}
  }

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-6">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-cyber-text tracking-wide">设备管理</h1>
          <p className="text-xs sm:text-sm text-cyber-muted mt-1">查看和管理所有设备</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          disabled={products.length === 0}
          className="cyber-btn-solid flex items-center justify-center text-sm disabled:opacity-40 w-full sm:w-auto"
        >
          <Plus className="w-4 h-4 mr-1.5" /> 添加设备
        </button>
      </div>

      {products.length === 0 && !loading && (
        <div className="mb-4 p-3 rounded-lg border border-cyber-yellow/30 bg-cyber-yellow/10 text-sm text-cyber-yellow">
          请先创建产品后再添加设备
        </div>
      )}

      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass-card-static overflow-hidden">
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
          <div className="overflow-x-auto">
            <table className="cyber-table min-w-[720px]">
              <thead>
                <tr>
                  <th>设备名称</th>
                  <th>设备ID</th>
                  <th>产品</th>
                  <th>状态</th>
                  <th className="text-right">操作</th>
                </tr>
              </thead>
              <tbody>
                {devices.map((device) => (
                  <tr key={device.device_id}>
                    <td className="font-medium text-cyber-text">
                      <div className="flex items-center">
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center mr-3 border ${
                          device.status === 'online'
                            ? 'bg-cyber-cyan/10 border-cyber-cyan/20'
                            : 'bg-white/[0.03] border-cyber-border'
                        }`}>
                          <Cpu className={`w-4 h-4 ${device.status === 'online' ? 'text-cyber-cyan' : 'text-cyber-dim'}`} />
                        </div>
                        {device.name}
                      </div>
                    </td>
                    <td className="text-cyber-dim font-mono text-xs">{device.device_id}</td>
                    <td className="text-cyber-muted">{getProductName(device.product_id)}</td>
                    <td>
                      {device.status === 'online' ? (
                        <span className="badge-online"><Wifi className="w-3 h-3 mr-1" /> 在线</span>
                      ) : (
                        <span className="badge-offline"><WifiOff className="w-3 h-3 mr-1" /> 离线</span>
                      )}
                    </td>
                    <td className="text-right">
                      <button
                        onClick={() => handleDelete(device)}
                        className="p-1.5 rounded-lg border border-transparent hover:border-cyber-red/30 text-cyber-dim hover:text-cyber-red transition-all duration-200"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </motion.div>

      {showModal && (
        <DeviceFormModal
          products={products}
          onClose={() => setShowModal(false)}
          onSaved={() => { setShowModal(false); fetchData() }}
        />
      )}
    </div>
  )
}
