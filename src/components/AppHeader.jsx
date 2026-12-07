import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, MapPin, UserCircle2, X } from 'lucide-react'
import { createPortal } from 'react-dom'
import { useApp } from '../context/AppContext'
import { auth } from '../lib/auth'
import { db } from '../lib/db'
import { dateLabel } from '../api'
import Logo from './Logo'
import AuthModal from './AuthModal.jsx'
import { statusInfo } from '../data/catalog'
import { Btn } from './ui'

export default function AppHeader({ compact }) {
  const navigate = useNavigate()
  const { city, user, profile, notify } = useApp()
  const [bellOpen, setBellOpen] = useState(false)
  const [authModalOpen, setAuthModalOpen] = useState(false)
  const [updates, setUpdates] = useState([])

  useEffect(() => {
    if (!bellOpen) return
    db.selectShared('orders', {}, { order: '-updatedAt', limit: 8 })
      .then((rows) => setUpdates(rows || []))
      .catch(() => setUpdates([]))
  }, [bellOpen])

  function signIn() {
    setAuthModalOpen(true)
  }

  return (
    <>
      <header className="bg-white/90 backdrop-blur border-b border-black/5 sticky top-0 z-30 pt-[env(safe-area-inset-top,0px)]">
        <div className="px-4 md:px-6 py-2.5 flex items-center gap-3">
          <button onClick={() => navigate('/home')} className="flex items-center gap-2 shrink-0">
            <Logo className="w-9 h-9 object-contain" />
            {!compact ? <span className="text-[17px] font-extrabold kh-text-grad leading-none">خِدمتي</span> : null}
          </button>

          <button
            onClick={() => navigate('/location')}
            className="flex items-center gap-1 bg-[#F7F5F2] rounded-full px-3 py-1.5 text-[11.5px] font-bold text-secondary/70 min-w-0"
          >
            <MapPin size={13} className="text-primary shrink-0" />
            <span className="truncate max-w-[110px]">{city ? `${city.district} - ${city.governorate}` : 'اختر موقعك'}</span>
          </button>

          <div className="flex-1" />

          <button onClick={() => setBellOpen(true)} className="w-9 h-9 rounded-full bg-[#F7F5F2] flex items-center justify-center text-secondary/60 relative">
            <Bell size={17} />
            {updates.length ? <span className="absolute top-1.5 left-1.5 w-2 h-2 rounded-full bg-primary" /> : null}
          </button>

          {user ? (
            <button onClick={() => navigate('/account')} className="w-9 h-9 rounded-full overflow-hidden bg-primary/10 flex items-center justify-center">
              {profile?.avatar ? (
                <img src={profile.avatar} alt="" className="w-full h-full object-cover" />
              ) : (
                <span className="text-[13px] font-extrabold text-primary">
                  {(profile?.name || user.displayName || user.email || '؟').slice(0, 1)}
                </span>
              )}
            </button>
          ) : (
            <button onClick={signIn} className="flex items-center gap-1.5 bg-primary text-white rounded-full px-3 py-2 text-[11.5px] font-extrabold">
              <UserCircle2 size={15} /> دخول
            </button>
          )}
        </div>
      </header>
      <AuthModal open={authModalOpen} onClose={() => setAuthModalOpen(false)} onNotify={notify} />

      {bellOpen
        ? createPortal(
            <div className="fixed inset-0 z-[60] flex items-end md:items-center justify-center" style={{ height: 'var(--visual-height, 100dvh)' }}>
              <div className="absolute inset-0 bg-secondary/50" onClick={() => setBellOpen(false)} />
              <div className="relative w-full max-w-md bg-white rounded-t-3xl md:rounded-3xl max-h-[75%] flex flex-col anim-sheet">
                <div className="flex items-center justify-between px-5 py-4 border-b border-black/5">
                  <h3 className="font-extrabold">آخر التحديثات</h3>
                  <button onClick={() => setBellOpen(false)} className="w-8 h-8 rounded-full bg-black/5 flex items-center justify-center">
                    <X size={16} />
                  </button>
                </div>
                <div className="overflow-y-auto p-4 space-y-2">
                  {updates.length ? (
                    updates.map((o) => {
                      const st = statusInfo(o.status)
                      return (
                        <button
                          key={o.id}
                          onClick={() => {
                            setBellOpen(false)
                            navigate(`/order/${o.id}`)
                          }}
                          className="w-full text-right bg-[#F8F9FA] rounded-2xl p-3"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[12.5px] font-extrabold">طلب {o.orderNo}</span>
                            <span className="text-[10px] font-extrabold rounded-full px-2 py-0.5" style={{ color: st.color, background: st.bg }}>
                              {st.label}
                            </span>
                          </div>
                          <div className="text-[11px] text-secondary/45 mt-1">
                            {o.storeName} • {dateLabel(o.updatedAt || o.createdAt)}
                          </div>
                        </button>
                      )
                    })
                  ) : (
                    <p className="text-center text-xs text-secondary/40 py-8">لا توجد إشعارات بعد</p>
                  )}
                </div>
                <div className="p-4 border-t border-black/5">
                  <Btn full variant="outline" onClick={() => { setBellOpen(false); navigate('/orders') }}>
                    كل الطلبات
                  </Btn>
                </div>
              </div>
            </div>,
            document.getElementById('app-shell') || document.body,
          )
        : null}
    </>
  )
}
