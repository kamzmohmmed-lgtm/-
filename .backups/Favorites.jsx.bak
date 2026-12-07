import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Heart, LogIn } from 'lucide-react'
import AppHeader from '../components/AppHeader'
import { ProductCard } from '../components/cards'
import { Btn, EmptyState, Spinner } from '../components/ui'
import { useLive } from '../lib/useLive'
import { useLiveShared } from '../lib/useLive'
import { useApp } from '../context/AppContext'
import { auth } from '../lib/auth'

export default function FavoritesPage() {
  const navigate = useNavigate()
  const { user, addToCart } = useApp()
  const { data: favs, loading } = useLive('favorites')
  const { data: products } = useLiveShared('products', { order: '-createdAt' })
  const [items, setItems] = useState([])

  const favIds = useMemo(() => new Set((favs || []).map((f) => f.productId || f.id)), [favs])

  useEffect(() => {
    const map = (products || []).filter((p) => favIds.has(p.id))
    setItems(map)
  }, [products, favIds])

  if (!user)
    return (
      <div className="min-h-full bg-[#F7F5F2]">
        <AppHeader />
        <div className="max-w-md mx-auto">
          <EmptyState
            icon={LogIn}
            title="سجّل الدخول لعرض مفضلتك"
            body="احفظ المنتجات التي تعجبك لتجدها بسرعة في أي وقت."
            action={<Btn onClick={() => auth.signIn()} icon={LogIn}>تسجيل الدخول</Btn>}
          />
        </div>
      </div>
    )

  return (
    <div className="min-h-full bg-[#F7F5F2] pb-8">
      <AppHeader />
      <div className="max-w-5xl mx-auto w-full px-4 md:px-6 pt-4">
        <h1 className="text-xl font-extrabold">المفضلة</h1>
        <p className="text-[12px] text-secondary/50 mt-1">{items.length} منتج محفوظ</p>

        <div className="mt-4">
          {loading ? (
            <Spinner label="جارٍ التحميل…" />
          ) : items.length ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {items.map((p) => (
                <ProductCard key={p.id} product={p} onOpen={() => navigate(`/product/${p.id}`)} onAdd={(x) => addToCart(x, 1)} />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={Heart}
              title="لا توجد منتجات في المفضلة"
              body="اضغط على أيقونة القلب في صفحة أي منتج لحفظه هنا."
              action={<Btn onClick={() => navigate('/home')}>تصفّح المنتجات</Btn>}
            />
          )}
        </div>
      </div>
    </div>
  )
}
