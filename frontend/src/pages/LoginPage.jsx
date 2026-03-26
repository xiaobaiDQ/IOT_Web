import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { Activity, Lock, User, Mail } from 'lucide-react'
import { motion } from 'framer-motion'
import useUserStore from '../stores/userStore'

function ParticleBackground() {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    let animId
    let particles = []
    const resize = () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight }
    resize()
    window.addEventListener('resize', resize)

    for (let i = 0; i < 80; i++) {
      particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        vx: (Math.random() - 0.5) * 0.4,
        vy: (Math.random() - 0.5) * 0.4,
        r: Math.random() * 1.5 + 0.5,
      })
    }

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      particles.forEach((p, i) => {
        p.x += p.vx; p.y += p.vy
        if (p.x < 0) p.x = canvas.width
        if (p.x > canvas.width) p.x = 0
        if (p.y < 0) p.y = canvas.height
        if (p.y > canvas.height) p.y = 0
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
        ctx.fillStyle = 'rgba(0, 245, 255, 0.25)'
        ctx.fill()
        for (let j = i + 1; j < particles.length; j++) {
          const dx = p.x - particles[j].x, dy = p.y - particles[j].y
          const dist = Math.sqrt(dx * dx + dy * dy)
          if (dist < 120) {
            ctx.beginPath()
            ctx.moveTo(p.x, p.y)
            ctx.lineTo(particles[j].x, particles[j].y)
            ctx.strokeStyle = `rgba(0, 245, 255, ${0.08 * (1 - dist / 120)})`
            ctx.lineWidth = 0.5
            ctx.stroke()
          }
        }
      })
      animId = requestAnimationFrame(draw)
    }
    draw()
    return () => { cancelAnimationFrame(animId); window.removeEventListener('resize', resize) }
  }, [])

  return <canvas ref={canvasRef} className="fixed inset-0 z-0 pointer-events-none" />
}

export default function LoginPage() {
  const navigate = useNavigate()
  const { login, register, loading } = useUserStore()
  const [isRegister, setIsRegister] = useState(false)
  const [form, setForm] = useState({ username: '', email: '', password: '' })
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (isRegister) {
      const res = await register(form.username, form.email, form.password)
      if (res.success) {
        setIsRegister(false)
        setError('')
      } else {
        setError(res.error)
      }
    } else {
      const res = await login(form.username, form.password)
      if (res.success) {
        navigate('/')
      } else {
        setError(res.error)
      }
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden"
      style={{ background: 'radial-gradient(ellipse at 30% 20%, #0f1d32 0%, #0b1220 50%, #020617 100%)' }}>
      <ParticleBackground />

      {/* Decorative rings */}
      <div className="absolute w-[600px] h-[600px] rounded-full border border-cyber-cyan/[0.04] top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none" />
      <div className="absolute w-[800px] h-[800px] rounded-full border border-cyber-purple/[0.03] top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 30, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className="w-full max-w-md z-10 px-4"
      >
        <div className="glass-card hud-corner p-8 shadow-glow-cyan-lg">
          {/* Logo */}
          <div className="flex flex-col items-center mb-8">
            <div className="w-16 h-16 rounded-2xl bg-cyber-cyan/10 border border-cyber-cyan/20 flex items-center justify-center mb-4 shadow-glow-cyan animate-pulse-glow">
              <Activity className="w-8 h-8 text-cyber-cyan" />
            </div>
            <h1 className="text-2xl font-bold text-cyber-text tracking-wider">
              IOT <span className="text-cyber-cyan font-light">Platform</span>
            </h1>
            <p className="text-xs text-cyber-muted mt-1 tracking-widest uppercase">物联网管理平台</p>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-lg border border-cyber-red/30 bg-cyber-red/10 text-sm text-cyber-red">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-cyber-muted mb-1.5 uppercase tracking-wider">用户名</label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-cyber-dim" />
                <input
                  type="text"
                  value={form.username}
                  onChange={(e) => setForm({ ...form, username: e.target.value })}
                  className="cyber-input pl-10"
                  placeholder="请输入用户名"
                  required
                />
              </div>
            </div>

            {isRegister && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
                <label className="block text-xs font-medium text-cyber-muted mb-1.5 uppercase tracking-wider">邮箱</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-cyber-dim" />
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="cyber-input pl-10"
                    placeholder="请输入邮箱"
                    required
                  />
                </div>
              </motion.div>
            )}

            <div>
              <label className="block text-xs font-medium text-cyber-muted mb-1.5 uppercase tracking-wider">密码</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-cyber-dim" />
                <input
                  type="password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="cyber-input pl-10"
                  placeholder="请输入密码"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full cyber-btn-solid py-3 text-sm font-semibold tracking-wider uppercase"
            >
              {loading ? (
                <span className="flex items-center justify-center">
                  <span className="cyber-spinner w-4 h-4 mr-2" /> 处理中
                </span>
              ) : isRegister ? '注 册' : '登 录'}
            </button>
          </form>

          <div className="mt-6 text-center">
            <button
              onClick={() => { setIsRegister(!isRegister); setError('') }}
              className="text-xs text-cyber-muted hover:text-cyber-cyan transition-colors duration-200"
            >
              {isRegister ? '已有账号？去登录' : '没有账号？去注册'}
            </button>
          </div>

          {/* Decorative bottom line */}
          <div className="mt-6 flex items-center gap-2">
            <div className="flex-1 h-px bg-gradient-to-r from-transparent via-cyber-cyan/20 to-transparent" />
            <span className="text-[10px] text-cyber-dim uppercase tracking-widest">Secure Access</span>
            <div className="flex-1 h-px bg-gradient-to-r from-transparent via-cyber-cyan/20 to-transparent" />
          </div>
        </div>
      </motion.div>
    </div>
  )
}
