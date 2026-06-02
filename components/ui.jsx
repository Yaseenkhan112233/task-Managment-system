export const inputClassName =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100'

export const cardClassName = 'rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm'

export function PageHeader({ title, subtitle, action, compact = false }) {
  return (
    <div
      className={
        compact
          ? 'flex shrink-0 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between'
          : 'mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between'
      }
    >
      <div>
        <h1
          className={
            compact
              ? 'text-xl font-bold tracking-tight text-slate-900'
              : 'text-2xl font-bold tracking-tight text-slate-900'
          }
        >
          {title}
        </h1>
        {subtitle && (
          <p className={`text-slate-500 ${compact ? 'text-xs' : 'mt-1 text-sm'}`}>{subtitle}</p>
        )}
      </div>
      {action}
    </div>
  )
}

export function StatCard({ label, value, trend, icon, iconBg, compact = false }) {
  return (
    <div className={`${cardClassName} ${compact ? 'p-4' : ''}`}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
          <p className={`font-bold text-slate-900 ${compact ? 'mt-1 text-2xl' : 'mt-2 text-3xl'}`}>{value}</p>
          {trend && (
            <p className="mt-1 flex items-center gap-1 text-xs font-medium text-emerald-600">{trend}</p>
          )}
        </div>
        <div className={`flex items-center justify-center rounded-xl ${compact ? 'h-9 w-9' : 'h-11 w-11'} ${iconBg}`}>
          {icon}
        </div>
      </div>
    </div>
  )
}

export function StatusToast({ message, onClose }) {
  if (!message) return null
  return (
    <div className="fixed bottom-6 right-6 z-50 max-w-sm rounded-lg border border-blue-200 bg-white px-4 py-3 text-sm text-slate-700 shadow-lg">
      <div className="flex items-start justify-between gap-3">
        <span>{message}</span>
        {onClose && (
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-600">
            ×
          </button>
        )}
      </div>
    </div>
  )
}
