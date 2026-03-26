import { useEffect, useState } from 'react'
import { Users, Trash2, Shield, ShieldOff } from 'lucide-react'
import { motion } from 'framer-motion'
import { userAPI } from '../../api'

export default function AdminUsersPage() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)

  const fetchUsers = async () => {
    setLoading(true)
    try {
      const res = await userAPI.list()
      setUsers(res.data)
    } catch {}
    setLoading(false)
  }

  useEffect(() => { fetchUsers() }, [])

  const handleToggleRole = async (user) => {
    const newRole = user.role === 'admin' ? 'user' : 'admin'
    try {
      await userAPI.update(user.id, { role: newRole })
      fetchUsers()
    } catch {}
  }

  const handleToggleActive = async (user) => {
    try {
      await userAPI.update(user.id, { is_active: !user.is_active })
      fetchUsers()
    } catch {}
  }

  const handleDelete = async (user) => {
    if (!window.confirm(`确定删除用户 "${user.username}" 吗？`)) return
    try {
      await userAPI.delete(user.id)
      fetchUsers()
    } catch {}
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-cyber-text tracking-wide">用户管理</h1>
          <p className="text-sm text-cyber-muted mt-1">管理平台用户与权限</p>
        </div>
        <div className="glass-card-static px-4 py-2 text-xs text-cyber-muted">
          共 <span className="text-cyber-cyan font-bold">{users.length}</span> 位用户
        </div>
      </div>

      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass-card-static overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="cyber-spinner"></div>
          </div>
        ) : (
          <table className="cyber-table">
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
                    <button onClick={() => handleToggleActive(user)}>
                      <span className={`cursor-pointer ${user.is_active ? 'badge-online' : 'badge-fail'}`}>
                        {user.is_active ? '启用' : '禁用'}
                      </span>
                    </button>
                  </td>
                  <td className="text-right">
                    <button
                      onClick={() => handleToggleRole(user)}
                      className="p-1.5 rounded-lg border border-transparent hover:border-cyber-purple/30 text-cyber-dim hover:text-cyber-purple transition-all duration-200 mr-1"
                      title={user.role === 'admin' ? '设为用户' : '设为管理员'}
                    >
                      {user.role === 'admin' ? <ShieldOff className="w-4 h-4" /> : <Shield className="w-4 h-4" />}
                    </button>
                    <button
                      onClick={() => handleDelete(user)}
                      className="p-1.5 rounded-lg border border-transparent hover:border-cyber-red/30 text-cyber-dim hover:text-cyber-red transition-all duration-200"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </motion.div>
    </div>
  )
}
