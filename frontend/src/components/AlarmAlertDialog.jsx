import { BellRing, CheckCircle2 } from 'lucide-react'

export default function AlarmAlertDialog({ alarm, open, onConfirm, onClose }) {
  if (!open || !alarm) return null

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/75 px-4 backdrop-blur-sm">
      <div className={`w-full max-w-lg rounded-2xl border p-5 shadow-2xl ${alarm.is_test ? 'border-cyber-purple/40 bg-slate-950/95' : 'border-red-500/40 bg-slate-950/95'}`}>
        <div className="mb-4 flex items-start gap-3">
          <div className={`rounded-xl p-3 ${alarm.is_test ? 'bg-cyber-purple/15 text-cyber-purple' : 'bg-red-500/15 text-red-300'}`}>
            <BellRing className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-base font-semibold text-cyber-text">{alarm.is_test ? '测试预警已发送' : '设备告警提醒'}</h3>
            <p className="mt-1 text-sm text-cyber-muted break-all">{alarm.message}</p>
          </div>
        </div>

        <div className="mb-4 rounded-xl border border-cyber-border bg-white/[0.03] p-4 text-sm text-cyber-muted">
          <div>监测项：<span className="text-cyber-text">{alarm.key}</span></div>
          <div className="mt-1">当前值：<span className="text-cyber-text">{alarm.value ?? '-'}</span></div>
          <div className="mt-1">阈值范围：<span className="text-cyber-text">下限 {alarm.min_threshold ?? '-'} / 上限 {alarm.max_threshold ?? alarm.threshold ?? '-'}</span></div>
          {!alarm.is_test ? <div className="mt-2 text-xs text-cyber-dim">确认后 5 分钟内不会重复弹出同一监测项的告警窗口。</div> : <div className="mt-2 text-xs text-cyber-dim">测试预警不会进入 5 分钟静默，可重复触发。</div>}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-cyber-border px-4 py-2 text-sm text-cyber-muted transition hover:border-cyber-cyan/30 hover:text-cyber-text"
          >
            关闭
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition ${alarm.is_test ? 'border border-cyber-purple/30 bg-cyber-purple/10 text-cyber-purple hover:bg-cyber-purple/20' : 'border border-red-500/30 bg-red-500/10 text-red-200 hover:bg-red-500/20'}`}
          >
            <CheckCircle2 className="h-4 w-4" />
            {alarm.is_test ? '我知道了' : '确认并静默 5 分钟'}
          </button>
        </div>
      </div>
    </div>
  )
}
