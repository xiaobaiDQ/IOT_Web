import { useEffect, useState } from 'react'
import { Users, Trash2, Shield, ShieldOff, UserPlus } from 'lucide-react'
import { motion } from 'framer-motion'
import { deviceAPI, userAPI } from '../../api'
import useUserStore from '../../stores/userStore'

export default function AdminUsersPage() {
  const [users, setUsers] = useState([])
  const [devices, setDevices] = useState([])
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const [createError, setCreateError] = useState('')
  const [createSuccess, setCreateSuccess] = useState('')
  const [form, setForm] = useState({ username: '', email: '', password: '', device_ids: [] })
  const currentUser = useUserStore((s) => s.user)

  const fetchData = async () => {
    setLoading(true)
    try {
      const [userRes, deviceRes] = await Promise.all([userAPI.list(), deviceAPI.list()])
      setUsers(userRes.data)
      setDevices(deviceRes.data)
    } catch {}
    setLoading(false)
  }

  useEffect(() => { fetchData() }, [])

  const handleToggleRole = async (user) => {
    const newRole = user.role === 'admin' ? 'user' : 'admin'
    try {
      await userAPI.update(user.id, { role: newRole })
      fetchData()
    } catch {}
  }

  const handleToggleActive = async (user) => {
    try {
      await userAPI.update(user.id, { is_active: !user.is_active })
      fetchData()
    } catch {}
  }

  const handleDelete = async (user) => {
    if (!window.confirm(`确定删除用户 "${user.username}" 吗？`)) return
    try {
      await userAPI.delete(user.id)
      fetchData()
    } catch {}
  }

  const handleToggleDevice = (deviceId) => {
    setForm((prev) => ({
      ...prev,
      device_ids: prev.device_ids.includes(deviceId)
        ? prev.device_ids.filter((id) => id !== deviceId)
        : [...prev.device_ids, deviceId],
    }))
  }

  const handleCreateUser = async (e) => {
    e.preventDefault()
    setCreateError('')
    setCreateSuccess('')

    if (!form.username.trim() || !form.email.trim() || !form.password.trim()) {
      setCreateError('请填写完整的用户名、邮箱和密码')
      return
    }

    setCreating(true)
    try {
      await userAPI.create({
        username: form.username.trim(),
        email: form.email.trim(),
        password: form.password,
        device_ids: form.device_ids,
      })
      setCreateSuccess('使用者创建成功，并已完成设备分配')
      setForm({ username: '', email: '', password: '', device_ids: [] })
      await fetchData()
    } catch (err) {
      setCreateError(err.response?.data?.detail || '创建用户失败')
    }
    setCreating(false)
  }

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-6">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-cyber-text tracking-wide">用户管理</h1>
          <p className="text-xs sm:text-sm text-cyber-muted mt-1">管理平台用户与权限</p>
        </div>
        <div className="glass-card-static px-4 py-2 text-xs text-cyber-muted self-start sm:self-auto">
          共 <span className="text-cyber-cyan font-bold">{users.length}</span> 位用户
        </div>
      </div>

      <motion.form
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        onSubmit={handleCreateUser}
        className="glass-card-static p-5 mb-6"
      >
        <div className="flex items-center gap-2 mb-4">
          <div className="w-8 h-8 rounded-lg bg-cyber-cyan/10 border border-cyber-cyan/20 flex items-center justify-center">
            <UserPlus className="w-4 h-4 text-cyber-cyan" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-cyber-text">新增使用者</h2>
            <p className="text-xs text-cyber-muted mt-0.5">创建后角色固定为使用者，并可立即分配设备</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <input
            value={form.username}
            onChange={(e) => setForm((prev) => ({ ...prev, username: e.target.value }))}
            placeholder="用户名"
            className="cyber-input"
          />
          <input
            value={form.email}
            onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
            placeholder="邮箱"
            type="email"
            className="cyber-input"
          />
          <input
            value={form.password}
            onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))}
            placeholder="密码"
            type="password"
            className="cyber-input"
          />
        </div>

        <div className="mt-4">
          <div className="flex items-center justify-between mb-2">
            <label className="block text-xs font-medium text-cyber-muted uppercase tracking-wider">分配设备</label>
            <span className="text-[11px] text-cyber-dim">已选择 {form.device_ids.length} 台</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-56 overflow-y-auto pr-1">
            {devices.length === 0 ? (
              <div className="text-xs text-cyber-dim">暂无可分配设备</div>
            ) : (
              devices.map((device) => {
                const checked = form.device_ids.includes(device.id)
                return (
                  <label
                    key={device.id}
                    className={`flex items-start gap-3 rounded-lg border p-3 cursor-pointer transition-all duration-200 ${
                      checked
                        ? 'border-cyber-cyan/30 bg-cyber-cyan/10'
                        : 'border-cyber-border bg-white/[0.02] hover:border-cyber-cyan/20'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => handleToggleDevice(device.id)}
                      className="mt-1"
                    />
                    <div className="min-w-0">
                      <div className="text-sm text-cyber-text font-medium truncate">{device.name}</div>
                      <div className="text-[11px] text-cyber-dim font-mono truncate">{device.device_id}</div>
                    </div>
                  </label>
                )
              })
            )}
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mt-4">
          <div className="text-xs min-h-[20px] order-2 sm:order-1">
            {createError ? <span className="text-cyber-red">{createError}</span> : null}
            {!createError && createSuccess ? <span className="text-cyber-green">{createSuccess}</span> : null}
          </div>
          <button
            type="submit"
            disabled={creating}
            className="px-4 py-2 rounded-lg border border-cyber-cyan/30 bg-cyber-cyan/10 text-cyber-cyan hover:bg-cyber-cyan/15 transition-all duration-200 disabled:opacity-60 disabled:cursor-not-allowed w-full sm:w-auto order-1 sm:order-2"
          >
            {creating ? '创建中...' : '创建使用者'}
          </button>
        </div>
      </motion.form>

      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass-card-static overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="cyber-spinner"></div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="cyber-table min-w-[760px]">
              <thead>
                <tr>
                  <th>用户名</th>
                  <th>邮箱</th>
                  <th>角色</th>
                  <th>状态</th>
                  <th className="text-right">操作</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  (() => {
                    const isSelf = currentUser?.id === user.id
                    return (
                  <tr key={user.id}>
                    <td className="font-medium text-cyber-text">
                      <div className="flex items-center">
                        <div className="w-8 h-8 rounded-lg bg-cyber-cyan/10 border border-cyber-cyan/15 flex items-center justify-center mr-3">
                          <Users className="w-4 h-4 text-cyber-cyan" />
                        </div>
                        {user.username}
                      </div>
                    </td>
                    <td className="text-cyber-muted">{user.email}</td>
                    <td>
                      <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                        user.role === 'admin'
                          ? 'bg-cyber-purple/10 text-cyber-purple border-cyber-purple/20'
                          : 'bg-cyber-cyan/10 text-cyber-cyan border-cyber-cyan/20'
                      }`}>
                        {user.role === 'admin' ? '管理员' : '用户'}
                      </span>
                    </td>
                    <td>
                      <button onClick={() => handleToggleActive(user)} disabled={isSelf}>
                        <span className={`cursor-pointer ${user.is_active ? 'badge-online' : 'badge-fail'}`}>
                          {user.is_active ? '启用' : '禁用'}
                        </span>
                      </button>
                    </td>
                    <td className="text-right whitespace-nowrap">
                      <button
                        onClick={() => handleToggleRole(user)}
                        disabled={isSelf}
                        className="p-1.5 rounded-lg border border-transparent hover:border-cyber-purple/30 text-cyber-dim hover:text-cyber-purple transition-all duration-200 mr-1"
                        title={isSelf ? '不能修改自己的管理员角色' : user.role === 'admin' ? '设为用户' : '设为管理员'}
                      >
                        {user.role === 'admin' ? <ShieldOff className="w-4 h-4" /> : <Shield className="w-4 h-4" />}
                      </button>
                      <button
                        onClick={() => handleDelete(user)}
                        disabled={isSelf}
                        className="p-1.5 rounded-lg border border-transparent hover:border-cyber-red/30 text-cyber-dim hover:text-cyber-red transition-all duration-200"
                        title={isSelf ? '不能删除当前登录账号' : '删除用户'}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                    )
                  })()
                ))}
              </tbody>
            </table>
          </div>
        )}
      </motion.div>
    </div>
  )
}
