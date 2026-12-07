import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Store as StoreIcon, LayoutGrid, PackagePlus } from 'lucide-react'
import AppHeader from '../components/AppHeader'
import { StoreCard, CategoryIcon } from '../components/cards'
import { Spinner, EmptyState } from '../components/ui'
import { useLiveShared } from '../lib/useLive'
import { useApp } from '../context/AppContext'
import { CATEGORIES } from '../data/catalog'

export default function Discover() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const { city } = useApp()
  const [tab, setTab] = useState(params.get('tab') === 'stores' ? 'stores' : 'categories')
  const { data: stores, loading } = useLiveShared('stores', { order: '-createdAt' })
  const { data: products } = useLiveShared('products', { order: '-createdAt' })

  const list = useMemo(() => {
    const all = (stores || []).filter((s) => !s.suspended)
    if (!city?.governorate) return all
    return [...all].sort((a, b) => (a.governorate === city.governorate ? -1 : 1) - (b.governorate === city.governorate ? -1 : 1))
  }, [stores, city])

  const counts = useMemo(() => {
    const map = {}
    ;(products || []).forEach((p) => {
      map[p.category] = (map[p.category] || 0) + 1
    })
    return map
  }, [products])

  return (
    <div className="min-h-full bg-[#F7F5F2] pb-8">
      <AppHeader />

      <div className="max-w-6xl mx-auto w-full px-4 md:px-6 pt-4">
        <h1 className="text-xl font-extrabold">اكتشف</h1>
        <p className="text-[12.5px] text-secondary/50 mt-1">تصفّح الأقسام والمتاجر المتاحة على خِدمتي</p>

        <div className="mt-4 bg-white rounded-2xl p-1 flex soft-shadow">
          {[
            { id: 'categories', label: 'الأقسام', icon: LayoutGrid },
            { id: 'stores', label: 'المتاجر', icon: StoreIcon },
          ].map((t) => {
            const Icon = t.icon
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`flex-1 flex items-center justify-center gap-2 rounded-xl py-2.5 text-[12.5px] font-extrabold transition ${
                  tab === t.id ? 'bg-primary text-white' : 'text-secondary/55'
                }`}
              >
                <Icon size={15} /> {t.label}
              </button>
            )
          })}
        </div>

        {tab === 'categories' ? (
          <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {CATEGORIES.map((c) => (
              <button
                key={c.id}
                onClick={() => navigate(`/search?cat=${c.id}`)}
                className="bg-white rounded-3xl soft-shadow p-4 text-right flex items-center gap-3 hover:shadow-md transition"
              >
                <span className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0" style={{ background: `${c.tint}18`, color: c.tint }}>
                  <CategoryIcon name={c.icon} size={20} />
                </span>
                <span className="min-w-0">
                  <span className="block text-[12.5px] font-extrabold leading-tight line-clamp-2">{c.name}</span>
                  <span className="block text-[10.5px] text-secondary/40 mt-1">{counts[c.id] || 0} منتج</span>
                </span>
              </button>
            ))}
          </div>
        ) : (
          <div className="mt-4">
            {loading ? (
              <Spinner label="جارٍ تحميل المتاجر…" />
            ) : list.length ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {list.map((s) => (
                  <StoreCard key={s.id} store={s} onOpen={() => navigate(`/store/${s.id}`)} />
                ))}
              </div>
            ) : (
              <EmptyState
                icon={StoreIcon}
                title="لا توجد متاجر بعد"
                body="افتح متجرك الآن وأضف منتجاتك ليبدأ العملاء بالشراء منك."
              />
            )}
          </div>
        )}

        <button
          onClick={() => navigate('/wanted')}
          className="mt-6 w-full rounded-3xl bg-white soft-shadow p-4 flex items-center gap-3 text-right border border-primary/15"
        >
          <span className="w-11 h-11 rounded-2xl bg-primary text-white flex items-center justify-center shrink-0">
            <PackagePlus size={20} />
          </span>
          <span className="flex-1">
            <span className="block text-[13.5px] font-extrabold">طلبات خاصة من العملاء</span>
            <span className="block text-[11.5px] text-secondary/50 mt-0.5">شاهد ما يبحث عنه العملاء وقدّم عرضك</span>
          </span>
        </button>
      </div>
    </div>
  )
}
