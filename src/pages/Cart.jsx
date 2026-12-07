import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { Trash2, Minus, Plus, ShoppingCart, Store as StoreIcon, ArrowLeft } from 'lucide-react'
import AppHeader from '../components/AppHeader'
import { Btn, EmptyState } from '../components/ui'
import { useApp } from '../context/AppContext'
import { ImgBox } from '../components/cards'
import { money } from '../api'

export default function CartPage() {
  const navigate = useNavigate()
  const { cart, updateQty, removeFromCart, cartTotal } = useApp()

  const groups = useMemo(() => {
    const map = new Map()
    cart.forEach((item) => {
      const key = item.storeId
      if (!map.has(key)) map.set(key, { storeId: key, storeName: item.storeName, deliveryFee: item.deliveryFee, items: [] })
      map.get(key).items.push(item)
    })
    return [...map.values()]
  }, [cart])

  const deliveryTotal = groups.reduce((a, g) => a + (Number(g.deliveryFee) || 0), 0)
  const grand = cartTotal + deliveryTotal

  if (!cart.length)
    return (
      <div className="min-h-full bg-[#F7F5F2]">
        <AppHeader />
        <div className="max-w-3xl mx-auto px-4">
          <EmptyState
            icon={ShoppingCart}
            title="سلتك فارغة"
            body="ابدأ بتصفّح المتاجر والمنتجات القريبة منك، وأضف ما تحتاجه إلى السلة."
            action={
              <Btn onClick={() => navigate('/home')} icon={ArrowLeft}>
                تصفّح المنتجات
              </Btn>
            }
          />
        </div>
      </div>
    )

  return (
    <div className="min-h-full bg-[#F7F5F2] pb-40">
      <AppHeader />
      <div className="max-w-3xl mx-auto w-full px-4 md:px-6 pt-4">
        <h1 className="text-xl font-extrabold">سلة المشتريات</h1>
        <p className="text-[12px] text-secondary/50 mt-1">{cart.length} منتج من {groups.length} متجر</p>

        <div className="mt-4 space-y-3">
          {groups.map((g) => (
            <div key={g.storeId} className="bg-white rounded-3xl soft-shadow overflow-hidden">
              <button onClick={() => navigate(`/store/${g.storeId}`)} className="w-full px-4 py-3 flex items-center gap-2 border-b border-black/5 text-right">
                <StoreIcon size={16} className="text-primary" />
                <span className="flex-1 text-[13px] font-extrabold truncate">{g.storeName}</span>
                <span className="text-[11px] text-secondary/40">
                  {Number(g.deliveryFee) ? `توصيل ${money(g.deliveryFee)}` : 'توصيل مجاني'}
                </span>
              </button>
              <div className="divide-y divide-black/5">
                {g.items.map((item) => (
                  <div key={item.id} className="p-3 flex items-center gap-3">
                    <ImgBox src={item.image} alt={item.name} className="w-16 h-16 shrink-0" rounded="rounded-xl" />
                    <div className="flex-1 min-w-0">
                      <div className="text-[12.5px] font-extrabold truncate">{item.name}</div>
                      <div className="text-[11.5px] text-primary font-extrabold mt-0.5">{money(item.price)}</div>
                      <div className="flex items-center gap-2 mt-1.5">
                        <button onClick={() => updateQty(item.id, item.qty - 1)} className="w-7 h-7 rounded-lg bg-[#F7F5F2] flex items-center justify-center">
                          <Minus size={13} />
                        </button>
                        <span className="text-[12.5px] font-extrabold w-6 text-center">{item.qty}</span>
                        <button onClick={() => updateQty(item.id, item.qty + 1)} className="w-7 h-7 rounded-lg bg-[#F7F5F2] flex items-center justify-center">
                          <Plus size={13} />
                        </button>
                      </div>
                    </div>
                    <button onClick={() => removeFromCart(item.id)} className="w-9 h-9 rounded-xl bg-red-50 text-red-500 flex items-center justify-center shrink-0">
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-4 bg-white rounded-3xl soft-shadow p-4">
          <div className="flex items-center justify-between text-[12.5px] text-secondary/60 py-1">
            <span>إجمالي المنتجات</span>
            <span className="font-extrabold text-secondary">{money(cartTotal)}</span>
          </div>
          <div className="flex items-center justify-between text-[12.5px] text-secondary/60 py-1">
            <span>تكلفة التوصيل</span>
            <span className="font-extrabold text-secondary">{deliveryTotal ? money(deliveryTotal) : 'مجاني'}</span>
          </div>
          <div className="h-px bg-black/5 my-2" />
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-extrabold">المبلغ الإجمالي</span>
            <span className="text-lg font-extrabold text-primary">{money(grand)}</span>
          </div>
          <p className="text-[10.5px] text-secondary/40 mt-2 leading-relaxed">
            الطلبات من عدة متاجر تُقسَم إلى طلبات فرعية، ولكل متجر فاتورة وتكلفة توصيل مستقلة.
          </p>
        </div>
      </div>

      <div className="fixed bottom-0 left-0 right-0 z-30 bg-white border-t border-black/5 px-4 py-3 pb-[calc(env(safe-area-inset-bottom,0px)+0.75rem)] md:pb-3">
        <div className="max-w-3xl mx-auto flex items-center gap-3">
          <div className="leading-tight">
            <div className="text-[10.5px] text-secondary/45">الإجمالي</div>
            <div className="text-[15px] font-extrabold text-primary">{money(grand)}</div>
          </div>
          <Btn full size="lg" onClick={() => navigate('/checkout')} icon={ArrowLeft}>
            إتمام الطلب
          </Btn>
        </div>
      </div>
    </div>
  )
}
