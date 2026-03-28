import { useEffect, useState } from 'react'
import { Bell, MailWarning, X } from 'lucide-react'

export default function AlarmThresholdModal({
  open,
  deviceId,
  property,
  currentValue,
  rule,
  saving,
  testing,
  error,
  onClose,
  onSave,
  onTest,
}) {
  const [minThreshold, setMinThreshold] = useState('')
  const [maxThreshold, setMaxThreshold] = useState('')

  useEffect(() => {
    if (!open) return
    setMinThreshold(rule?.min_threshold !== undefined && rule?.min_threshold !== null ? String(rule.min_threshold) : '')
    setMaxThreshold(rule?.max_threshold !== undefined && rule?.max_threshold !== null ? String(rule.max_threshold) : rule?.threshold !== undefined && rule?.threshold !== null ? String(rule.threshold) : '')
  }, [open, rule])

  if (!open || !property) return null

  const parsedMinThreshold = minThreshold === '' ? null : Number(minThreshold)
  const parsedMaxThreshold = maxThreshold === '' ? null : Number(maxThreshold)
  const canSave = (
    (minThreshold === '' || Number.isFinite(parsedMinThreshold)) &&
    (maxThreshold === '' || Number.isFinite(parsedMaxThreshold)) &&
    (minThreshold !== '' || maxThreshold !== '')
  )

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 px-4 backdrop-blur-sm" onClick={onClose}>
      <div className="w-full max-w-md glass-card-static border border-cyber-cyan/20 p-5" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <div className="mb-1 flex items-center gap-2">
              <Bell className="h-4 w-4 text-cyber-cyan" />
              <h3 className="text-base font-semibold text-cyber-text">设置报警阈值</h3>
            </div>
            <p className="text-sm text-cyber-muted break-all">{deviceId}</p>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg border border-cyber-border p-2 text-cyber-muted transition hover:border-cyber-cyan/30 hover:text-cyber-text">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4">
          <div className="rounded-xl border border-cyber-border bg-white/[0.02] p-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="text-sm font-medium text-cyber-text">{property.name || property.key}</div>
                <div className="mt-1 text-xs font-mono text-cyber-dim break-all">{property.key}</div>
              </div>
              <div className="text-right">
                <div className="text-xs text-cyber-muted">当前值</div>
                <div className="text-xl font-bold text-cyber-text">{currentValue ?? '-'}</div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-widest text-cyber-muted">不低于阈值</label>
              <input
                value={minThreshold}
                onChange={(e) => setMinThreshold(e.target.value)}
                type="number"
                step="any"
                className="cyber-input w-full"
                placeholder="低于该值告警"
              />
            </div>
            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-widest text-cyber-muted">不超过阈值</label>
              <input
                value={maxThreshold}
                onChange={(e) => setMaxThreshold(e.target.value)}
                type="number"
                step="any"
                className="cyber-input w-full"
                placeholder="高于该值告警"
              />
            </div>
          </div>
          {rule ? (
            <p className="text-xs text-cyber-dim">当前范围：下限 {rule.min_threshold ?? '-'} / 上限 {rule.max_threshold ?? rule.threshold ?? '-'}</p>
          ) : null}

          {error ? <div className="rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</div> : null}

          <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => onTest(property.key)}
              disabled={testing || !rule}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-cyber-purple/30 bg-cyber-purple/10 px-4 py-2 text-sm font-medium text-cyber-purple transition hover:bg-cyber-purple/20 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <MailWarning className="h-4 w-4" />
              {testing ? '发送中...' : '测试预警'}
            </button>
            <button
              type="button"
              onClick={() => onSave(property.key, { min_threshold: parsedMinThreshold, max_threshold: parsedMaxThreshold })}
              disabled={saving || !canSave}
              className="rounded-lg border border-cyber-cyan/30 bg-cyber-cyan/10 px-4 py-2 text-sm font-medium text-cyber-cyan transition hover:bg-cyber-cyan/20 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? '保存中...' : '保存阈值范围'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
