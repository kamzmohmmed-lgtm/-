import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ReceiptText, LogIn, ChevronLeft } from 'lucide-react'
import AppHeader from '../components/AppHeader'
import AuthModal from '../components/AuthModal.jsx'
import { Btn, EmptyState, Spinner } from '../components/ui'
import { db } from '../lib/db'
import { useLiveShared } from '../lib/useLive'
import { useApp } from '../context/AppContext'
import { money, shortDate } from '../api'
import { statusInfo } from '../data/catalog'

export default function OrdersPage() {
  const navigate = useNavigate()
  const { user, notify } = useApp()
  const [authModalOpen, setAuthModalOpen] = useState(false)
  const [customerClearedIds, setCustomerClearedIds] = useState([])

  async function hideOrderForCustomerOnly(orderObj) {
    if (!orderObj?.id) return
    setCustomerClearedIds((prev) => (prev.includes(orderObj.id) ? prev : [...prev, orderObj.id]))
    try {
      if (typeof db?.updateShared === 'function') {
        await db.updateShared('orders', orderObj.id, { hiddenForCustomer: true })
      }
    } catch (_) {}
    notify?.('تم مسح الطلب من طلباتك')
  }
  const [tab, setTab] = useState('current')
  const { data: orders, loading } = useLiveShared('orders', { order: '-createdAt' })

  const mine = useMemo(() => {
    if (!user?.id && !user?.phone) return []
    return (orders || []).filter((o) => {
      if (o?.hiddenForCustomer || customerClearedIds.includes(o.id)) return false
      const byId = user?.id && (o.customerId === user.id || o.userId === user.id)
      const byPhone = user?.phone && o.customerPhone && String(o.customerPhone).trim() === String(user.phone).trim()
      return Boolean(byId || byPhone)
    })
  }, [orders, user])

  const current = mine.filter((o) => !['delivered', 'rejected', 'cancelled'].includes(o.status))
  const past = mine.filter((o) => ['delivered', 'rejected', 'cancelled'].includes(o.status))
  const list = tab === 'current' ? current : past

  if (!user)
    return (
      <div className="min-h-full bg-[#F7F5F2]">
        <AppHeader />
        <div className="max-w-md mx-auto">
          <EmptyState
            icon={LogIn}
            title="سجّل الدخول لمتابعة طلباتك"
            body="طلباتك وفواتيرك وحالة التوصيل تُحفظ في حسابك حتى تتابعها من أي جهاز."
            action={<Btn onClick={() => setAuthModalOpen(true)} icon={LogIn}>تسجيل الدخول / إنشاء حساب</Btn>}
          />
        </div>
        <AuthModal open={authModalOpen} onClose={() => setAuthModalOpen(false)} onNotify={notify} />
      </div>
    )

  return (
    <div className="min-h-full bg-[#F7F5F2] pb-8">
      <AppHeader />
      <div className="max-w-3xl mx-auto w-full px-4 md:px-6 pt-4">
        <h1 className="text-xl font-extrabold">طلباتي</h1>

        <div className="mt-3 bg-white rounded-2xl p-1 flex soft-shadow">
          <button
            onClick={() => setTab('current')}
            className={`flex-1 py-2 rounded-xl text-xs font-extrabold transition ${tab === 'current' ? 'bg-primary text-white' : 'text-secondary/65'}`}
          >
            الحالية ({current.length})
          </button>
          <button
            onClick={() => setTab('past')}
            className={`flex-1 py-2 rounded-xl text-xs font-extrabold transition ${tab === 'past' ? 'bg-primary text-white' : 'text-secondary/65'}`}
          >
            السابقة ({past.length})
          </button>
        </div>

        {loading ? (
          <div className="py-12 flex justify-center"><Spinner /></div>
        ) : list.length === 0 ? (
          <EmptyState
            icon={ReceiptText}
            title={tab === 'current' ? 'لا توجد طلبات حالية' : 'لا توجد طلبات سابقة'}
            body="عند إتمام أي طلب ستظهر حالته وتفاصيله هنا مباشرة."
            action={<Btn onClick={() => navigate('/home')}>تصفح المتاجر</Btn>}
          />
        ) : (
          <div className="mt-4 space-y-3">
            {list.map((o) => {
              const st = statusInfo(o.status)
              return (
                <button
                  key={o.id}
                  onClick={() => navigate(`/order/${o.id}`)}
                  className="w-full bg-white rounded-2xl soft-shadow p-4 text-right flex items-center gap-3 active:scale-[0.99] transition"
                >
                  <div className="w-11 h-11 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                    <ReceiptText size={20} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-extrabold text-sm truncate">{o.storeName || 'طلب متجر'}</span>
                      <span className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full ${st.cls}`}>{st.label}</span>
                    </div>
                    <div className="mt-1 flex items-center justify-between text-xs text-secondary/60">
                      <span>{shortDate(o.createdAt)}</span>
                      <span className="font-bold text-secondary">{money(o.total || o.subtotal || 0)}</span>
                    </div>
                  </div>
                  <ChevronLeft size={16} className="text-secondary/30 shrink-0" />
                </button>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
