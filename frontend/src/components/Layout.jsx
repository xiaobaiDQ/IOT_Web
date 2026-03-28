import { useState } from 'react'
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom'
import { LayoutDashboard, Cpu, Users, Package, ScrollText, LogOut, WifiOff, Activity, Menu, X } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import useUserStore from '../stores/userStore'
import useWsStore from '../stores/wsStore'
import useWebSocket from '../hooks/useWebSocket'

const navItems = [
  { path: '/', label: '设备总览', icon: Cpu },
]

const adminItems = [
  { path: '/admin/products', label: '产品管理', icon: Package },
  { path: '/admin/devices', label: '设备管理', icon: LayoutDashboard },
  { path: '/admin/users', label: '用户管理', icon: Users },
  { path: '/admin/logs', label: '系统日志', icon: ScrollText },
]

export default function Layout() {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, logout } = useUserStore()
  const connected = useWsStore((s) => s.connected)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  useWebSocket()

  const handleLogout = () => {
    setMobileNavOpen(false)
    logout()
    navigate('/login')
  }

  const isAdmin = user?.role === 'admin'

  const renderNavLink = (item) => {
    const Icon = item.icon
    const active = location.pathname === item.path

    return (
      <Link
        key={item.path}
        to={item.path}
        onClick={() => setMobileNavOpen(false)}
        className={`flex items-center mx-3 px-3 py-3 md:py-2.5 rounded-lg text-sm mb-1 transition-all duration-200 ${
          active
            ? 'bg-cyber-cyan/10 text-cyber-cyan border border-cyber-cyan/20 shadow-glow-cyan'
            : 'text-cyber-muted hover:text-cyber-text hover:bg-white/[0.03] border border-transparent'
        }`}
      >
        <Icon className="w-4 h-4 mr-3" />
        {item.label}
      </Link>
    )
  }

  return (
    <div className="flex h-screen overflow-hidden bg-cyber-bg bg-cyber-grid bg-grid-40">
      <aside className="hidden md:flex h-screen w-60 shrink-0 flex-col border-r border-cyber-border bg-cyber-surface/80 backdrop-blur-xl">
        {/* Logo */}
        <div className="h-16 flex items-center px-5 border-b border-cyber-border">
          <div className="w-8 h-8 rounded-lg bg-cyber-cyan/10 border border-cyber-cyan/20 flex items-center justify-center mr-3">
            <Activity className="w-4 h-4 text-cyber-cyan" />
          </div>
          <div>
            <span className="text-sm font-bold text-cyber-text tracking-wide">IOT</span>
            <span className="text-sm font-light text-cyber-cyan ml-1">Platform</span>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 py-5 overflow-y-auto">
          <div className="px-5 mb-3 text-[10px] font-semibold text-cyber-muted uppercase tracking-widest">监控</div>
          {navItems.map(renderNavLink)}

          {isAdmin && (
            <>
              <div className="px-5 mt-7 mb-3 text-[10px] font-semibold text-cyber-muted uppercase tracking-widest">管理</div>
              {adminItems.map(renderNavLink)}
            </>
          )}
        </nav>

        {/* Footer */}
        <div className="border-t border-cyber-border p-4">
          <div className="flex items-center mb-3">
            {connected ? (
              <div className="flex items-center">
                <span className="relative flex h-2 w-2 mr-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyber-green opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-cyber-green"></span>
                </span>
                <span className="text-xs text-cyber-green">实时连接</span>
              </div>
            ) : (
              <div className="flex items-center">
                <WifiOff className="w-3 h-3 mr-1.5 text-cyber-dim" />
                <span className="text-xs text-cyber-dim">未连接</span>
              </div>
            )}
          </div>
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm font-medium text-cyber-text">{user?.username}</div>
              <div className="text-[11px] text-cyber-muted">{user?.role === 'admin' ? '管理员' : '用户'}</div>
            </div>
            <button
              onClick={handleLogout}
              className="p-2 rounded-lg border border-transparent hover:border-cyber-red/30 text-cyber-dim hover:text-cyber-red transition-all duration-200"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      <div className="flex-1 flex min-w-0 min-h-0 flex-col overflow-hidden">
        <div className="md:hidden sticky top-0 z-30 border-b border-cyber-border bg-cyber-surface/85 backdrop-blur-xl">
          <div className="h-14 px-4 flex items-center justify-between">
            <div className="min-w-0">
              <div className="text-sm font-semibold text-cyber-text truncate">{user?.username || 'IOT Platform'}</div>
              <div className="text-[11px] text-cyber-muted">{connected ? '实时连接' : '未连接'}</div>
            </div>
            <button
              onClick={() => setMobileNavOpen(true)}
              className="p-2 rounded-lg border border-cyber-cyan/20 bg-cyber-cyan/5 text-cyber-cyan"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>

        <AnimatePresence>
          {mobileNavOpen && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setMobileNavOpen(false)}
                className="md:hidden fixed inset-0 z-40 bg-black/60"
              />
              <motion.aside
                initial={{ x: -320 }}
                animate={{ x: 0 }}
                exit={{ x: -320 }}
                transition={{ duration: 0.25, ease: 'easeOut' }}
                className="md:hidden fixed left-0 top-0 bottom-0 z-50 w-72 max-w-[84vw] flex flex-col border-r border-cyber-border bg-cyber-surface/95 backdrop-blur-xl"
              >
                <div className="h-16 flex items-center justify-between px-4 border-b border-cyber-border">
                  <div className="flex items-center min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-cyber-cyan/10 border border-cyber-cyan/20 flex items-center justify-center mr-3">
                      <Activity className="w-4 h-4 text-cyber-cyan" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-cyber-text tracking-wide">IOT Platform</div>
                      <div className="text-[11px] text-cyber-muted truncate">{user?.role === 'admin' ? '管理员' : '用户'}</div>
                    </div>
                  </div>
                  <button
                    onClick={() => setMobileNavOpen(false)}
                    className="p-2 rounded-lg border border-transparent hover:border-cyber-cyan/20 text-cyber-dim hover:text-cyber-cyan"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <nav className="flex-1 py-5 overflow-y-auto">
                  <div className="px-5 mb-3 text-[10px] font-semibold text-cyber-muted uppercase tracking-widest">监控</div>
                  {navItems.map(renderNavLink)}

                  {isAdmin && (
                    <>
                      <div className="px-5 mt-7 mb-3 text-[10px] font-semibold text-cyber-muted uppercase tracking-widest">管理</div>
                      {adminItems.map(renderNavLink)}
                    </>
                  )}
                </nav>

                <div className="border-t border-cyber-border p-4">
                  <div className="flex items-center mb-3">
                    {connected ? (
                      <div className="flex items-center">
                        <span className="relative flex h-2 w-2 mr-2">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyber-green opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-cyber-green"></span>
                        </span>
                        <span className="text-xs text-cyber-green">实时连接</span>
                      </div>
                    ) : (
                      <div className="flex items-center">
                        <WifiOff className="w-3 h-3 mr-1.5 text-cyber-dim" />
                        <span className="text-xs text-cyber-dim">未连接</span>
                      </div>
                    )}
                  </div>
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center justify-center gap-2 p-3 rounded-lg border border-cyber-red/20 text-cyber-red"
                  >
                    <LogOut className="w-4 h-4" />
                    退出登录
                  </button>
                </div>
              </motion.aside>
            </>
          )}
        </AnimatePresence>

        <main className="flex-1 min-w-0 min-h-0 overflow-y-auto overflow-x-hidden">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="min-h-full p-4 sm:p-6"
          >
            <Outlet />
          </motion.div>
        </main>
      </div>
    </div>
  )
}
