import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ChevronLeft, Phone, MapPin, Truck, Clock, Store as StoreIcon, Search, ExternalLink } from 'lucide-react'
import { db } from '../lib/db'
import { useLiveShared } from '../lib/useLive'
import { useApp } from '../context/AppContext'
import { ImgBox, StarRow, ProductCard } from '../components/cards'
import { Spinner, EmptyState, Badge } from '../components/ui'
import { money, fmt, shortDate } from '../api'
import { categoryName } from '../data/catalog'

export default function StorePage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { addToCart } = useApp()
  const [store, setStore] = useState(null)
  const [loading, setLoading] = useState(true)
  const [term, setTerm] = useState('')
  const { data: products } = useLiveShared('products', { filters: { storeId: id }, order: '-createdAt' })
  const { data: reviews } = useLiveShared('reviews', { filters: { storeId: id }, order: '-createdAt', limit: 20 })

  useEffect(() => {
    let alive = true
    setLoading(true)
    db.getShared('stores', id)
      .then((row) => alive && setStore(row))
      .catch(() => alive && setStore(null))
      .finally(() => alive && setLoading(false))
    return () => {
      alive = false
    }
  }, [id])

  const filtered = useMemo(
    () => (products || []).filter((p) => !term.trim() || String(p.name || '').includes(term.trim())),
    [products, term],
  )

  if (loading) return <div className="min-h-full bg-white"><Spinner label="جارٍ تحميل المتجر…" /></div>
  if (!store)
    return (
      <div className="min-h-full bg-white">
        <EmptyState
          icon={StoreIcon}
          title="المتجر غير موجود"
          body="قد يكون المتجر قد أُغلق أو تغيّر رابطه."
          action={
            <button onClick={() => navigate('/home')} className="bg-primary text-white rounded-2xl px-4 py-2.5 text-[12.5px] font-extrabold">
              الرئيسية
            </button>
          }
        />
      </div>
    )

  const hasCoords =
    (store.locationEnabled !== false && store.location_enabled !== false) &&
    Number.isFinite(Number(store.lat)) &&
    Number.isFinite(Number(store.lng)) &&
    !Number.isNaN(store.lat) &&
    !Number.isNaN(store.lng)

  return (
    <div className="min-h-full bg-[#F7F5F2] pb-10">
      <div className="relative">
        <ImgBox src={store.cover} alt={store.name} className="w-full h-40 md:h-56" rounded="rounded-none" fallbackIcon={StoreIcon} />
        <button
          onClick={() => navigate(-1)}
          className="absolute top-[calc(env(safe-area-inset-top,0px)+12px)] right-3 w-10 h-10 rounded-full bg-white/90 backdrop-blur flex items-center justify-center soft-shadow"
        >
          <ChevronLeft size={18} className="rotate-180" />
        </button>
      </div>

      <div className="max-w-5xl mx-auto w-full px-4 md:px-6">
        <div className="bg-white rounded-3xl soft-shadow p-4 -mt-8 relative">
          <div className="flex items-start gap-3">
            <ImgBox src={store.logo} alt={store.name} className="w-16 h-16 shrink-0" rounded="rounded-2xl" fallbackIcon={StoreIcon} />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-[16px] font-extrabold">{store.name}</h1>
                {store.verified ? <Badge color="#15803D" bg="#DCFCE7">موثّق</Badge> : null}
                {store.demo ? <Badge color="#6B7280" bg="#F3F4F6">بيانات تجريبية</Badge> : null}
              </div>
              <div className="flex items-center gap-2 mt-1 flex-wrap">
                <StarRow rating={store.rating} count={store.ratingCount} size={13} />
                <span className="text-[11px] text-secondary/45 flex items-center gap-1">
                  <MapPin size={11} /> {store.district ? `${store.district} - ` : ''}{store.governorate}
                </span>
              </div>
              <p className="text-[11.5px] text-secondary/45 mt-1">{categoryName(store.category)} • {fmt(products?.length || 0)} منتج</p>
            </div>
          </div>

          {store.description ? <p className="mt-3 text-[12.5px] text-secondary/60 leading-relaxed">{store.description}</p> : null}

          <div className="mt-3 grid grid-cols-2 gap-2">
            <div className="bg-[#F8F9FA] rounded-2xl p-3 flex items-center gap-2">
              <Truck size={16} className="text-primary" />
              <div>
                <div className="text-[10.5px] text-secondary/45">التوصيل</div>
                <div className="text-[12px] font-extrabold">{Number(store.deliveryFee) ? money(store.deliveryFee) : 'مجاني'}</div>
              </div>
            </div>
            <div className="bg-[#F8F9FA] rounded-2xl p-3 flex items-center gap-2">
              <Clock size={16} className="text-primary" />
              <div>
                <div className="text-[10.5px] text-secondary/45">مدة التوصيل</div>
                <div className="text-[12px] font-extrabold">{store.deliveryTime || 'حسب المنطقة'}</div>
              </div>
            </div>
          </div>

          <div className="mt-2.5 bg-[#F8F9FA] rounded-2xl p-3 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[10.5px] text-secondary/45">مكان المتجر</div>
              <div className="text-[12px] font-extrabold truncate">
                {[store.governorate, store.district, store.locationNote].filter(Boolean).join(' - ') || 'غير محدد'}
              </div>
            </div>
            {hasCoords ? (
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${Number(store.lat)},${Number(store.lng)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0 bg-primary text-white rounded-xl px-3 py-2 flex items-center gap-1.5 text-[11.5px] font-extrabold"
              >
                <MapPin size={14} />
                <span>خرائط جوجل</span>
                <ExternalLink size={12} />
              </a>
            ) : null}
          </div>

          {store.phone ? (
            <a
              href={`tel:${store.phone}`}
              className="mt-2 w-full bg-primary/10 text-primary rounded-2xl py-2.5 flex items-center justify-center gap-2 text-[12.5px] font-extrabold"
            >
              <Phone size={15} /> اتصال بالمتجر
            </a>
          ) : null}
        </div>

        <div className="mt-4 bg-white rounded-2xl soft-shadow px-3.5 py-2.5 flex items-center gap-2">
          <Search size={16} className="text-primary" />
          <input
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder="ابحث داخل هذا المتجر…"
            className="flex-1 bg-transparent text-[13px] font-semibold placeholder:text-secondary/35"
          />
        </div>

        <div className="mt-4">
          {filtered.length ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {filtered.map((p) => (
                <ProductCard key={p.id} product={p} onOpen={() => navigate(`/product/${p.id}`)} onAdd={(x) => addToCart(x, 1)} />
              ))}
            </div>
          ) : (
            <EmptyState icon={StoreIcon} title="لا توجد منتجات" body="لم يقم هذا المتجر بإضافة منتجات مطابقة بعد." />
          )}
        </div>

        {reviews && reviews.length ? (
          <div className="mt-6">
            <h2 className="text-[15px] font-extrabold mb-2 px-1">تقييمات العملاء</h2>
            <div className="space-y-2">
              {reviews.map((r) => (
                <div key={r.id} className="bg-white rounded-2xl soft-shadow p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[12.5px] font-extrabold">{r.customerName || 'عميل'}</span>
                    <StarRow rating={r.rating} />
                  </div>
                  {r.comment ? <p className="text-[12px] text-secondary/60 mt-1.5 leading-relaxed">{r.comment}</p> : null}
                  <p className="text-[10.5px] text-secondary/35 mt-1">{shortDate(r.createdAt)}</p>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  )
}
