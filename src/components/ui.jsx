import { createPortal } from 'react-dom'
import { X, Loader2, ChevronLeft, ShieldAlert } from 'lucide-react'

const PORTAL_TARGET = () => (typeof document !== 'undefined' ? document.getElementById('app-shell') || document.body : null)

export function Btn({
  children,
  onClick,
  variant = 'primary',
  size = 'md',
  className = '',
  disabled,
  type = 'button',
  full,
  icon: Icon,
}) {
  const base =
    'inline-flex items-center justify-center gap-2 rounded-2xl font-bold transition active:scale-[0.98] disabled:opacity-50 disabled:active:scale-100'
  const sizes = { sm: 'px-3 py-2 text-[13px]', md: 'px-4 py-3 text-sm', lg: 'px-5 py-4 text-base' }
  const variants = {
    primary: 'kh-grad-primary text-white kh-shadow-orange hover:brightness-[1.04]',
    dark: 'kh-grad-navy text-white hover:brightness-[1.12]',
    soft: 'bg-primary/10 text-primary hover:bg-primary/15',
    ghost: 'bg-transparent text-secondary hover:bg-black/5',
    outline: 'border border-black/10 bg-white text-secondary hover:bg-black/[0.03]',
    danger: 'bg-red-50 text-red-600 hover:bg-red-100',
  }
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`${base} ${sizes[size]} ${variants[variant]} ${full ? 'w-full' : ''} ${className}`}
    >
      {Icon ? <Icon size={size === 'sm' ? 15 : 18} /> : null}
      {children}
    </button>
  )
}

export function Card({ children, className = '', onClick }) {
  return (
    <div onClick={onClick} className={`bg-white rounded-3xl soft-shadow ${className}`}>
      {children}
    </div>
  )
}

export function Field({ label, hint, children, required }) {
  return (
    <label className="block">
      <span className="block text-[13px] font-bold text-secondary/70 mb-1.5">
        {label} {required ? <span className="text-primary">*</span> : null}
      </span>
      {children}
      {hint ? <span className="block text-[11px] text-secondary/45 mt-1">{hint}</span> : null}
    </label>
  )
}

const inputCls =
  'w-full rounded-2xl border border-black/10 bg-white px-3.5 py-3 text-sm text-secondary placeholder:text-secondary/35 focus:border-primary focus:ring-2 focus:ring-primary/15 transition'

export function Input(props) {
  return <input {...props} className={`${inputCls} ${props.className || ''}`} />
}

export function Textarea(props) {
  return <textarea {...props} className={`${inputCls} min-h-[88px] resize-y ${props.className || ''}`} />
}

export function Select({ children, ...props }) {
  return (
    <select {...props} className={`${inputCls} appearance-none ${props.className || ''}`}>
      {children}
    </select>
  )
}

export function Badge({ children, color = '#172B3A', bg = '#F1F3F5', className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${className}`}
      style={{ color, background: bg }}
    >
      {children}
    </span>
  )
}

export function Spinner({ label }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-12 text-secondary/50">
      <Loader2 size={26} className="animate-spin" />
      {label ? <span className="text-xs font-semibold">{label}</span> : null}
    </div>
  )
}

export function EmptyState({ icon: Icon, title, body, action }) {
  return (
    <div className="flex flex-col items-center justify-center text-center px-6 py-14">
      <div className="w-16 h-16 rounded-3xl bg-primary/10 text-primary flex items-center justify-center mb-4">
        {Icon ? <Icon size={28} /> : <ShieldAlert size={28} />}
      </div>
      <h3 className="text-base font-extrabold text-secondary">{title}</h3>
      {body ? <p className="text-[13px] text-secondary/55 mt-1.5 max-w-xs leading-relaxed">{body}</p> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  )
}

export function Sheet({ open, onClose, title, children, wide, footer }) {
  useEffect(() => {
    if (!open) return
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose?.()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open, onClose])

  if (!open) return null
  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex items-end md:items-center justify-center"
      style={{ height: 'var(--visual-height, 100dvh)' }}
    >
      <div className="absolute inset-0 bg-secondary/50 backdrop-blur-[2px]" onClick={onClose} />
      <div
        className={`relative w-full ${wide ? 'max-w-2xl' : 'max-w-md'} bg-white rounded-t-3xl md:rounded-3xl anim-sheet overflow-hidden flex flex-col`}
        style={{ maxHeight: 'calc(var(--visual-height, 100dvh) - 1.5rem)' }}
      >
        <div className="flex items-center justify-between gap-3 px-5 pt-4 pb-3 border-b border-black/5 shrink-0">
          <h3 className="text-base font-extrabold text-secondary">{title}</h3>
          <button onClick={onClose} className="w-9 h-9 rounded-full bg-black/5 flex items-center justify-center text-secondary/60">
            <X size={18} />
          </button>
        </div>
        <div className="px-5 py-4 overflow-y-auto flex-1">{children}</div>
        {footer ? <div className="px-5 py-3 pb-[calc(env(safe-area-inset-bottom,0px)+0.75rem)] border-t border-black/5 shrink-0">{footer}</div> : null}
      </div>
    </div>,
    PORTAL_TARGET(),
  )
}

export function Toast({ toast }) {
  if (!toast) return null
  return createPortal(
    <div className="fixed inset-x-0 top-0 z-[80] flex justify-center px-4" style={{ paddingTop: 'calc(env(safe-area-inset-top,0px) + 12px)' }}>
      <div
        className={`anim-pop max-w-md w-full rounded-2xl px-4 py-3 text-sm font-bold text-white soft-shadow ${
          toast.type === 'error' ? 'bg-red-600' : toast.type === 'info' ? 'bg-secondary' : 'bg-emerald-600'
        }`}
      >
        {toast.message}
      </div>
    </div>,
    PORTAL_TARGET(),
  )
}

export function BackBtn({ onClick, label = 'رجوع' }) {
  return (
    <button onClick={onClick} className="inline-flex items-center gap-1 text-secondary/70 font-bold text-sm">
      <ChevronLeft size={18} className="rotate-180" />
      {label}
    </button>
  )
}

export function SectionTitle({ title, action, onAction }) {
  return (
    <div className="flex items-center justify-between mb-3 px-1">
      <h2 className="text-[15px] font-extrabold text-secondary">{title}</h2>
      {action ? (
        <button onClick={onAction} className="text-[12px] font-bold text-primary">
          {action}
        </button>
      ) : null}
    </div>
  )
}
