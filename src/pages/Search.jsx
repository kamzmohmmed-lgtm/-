import { useMemo, useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Search as SearchIcon, SlidersHorizontal, Store as StoreIcon, X } from 'lucide-react'
import AppHeader from '../components/AppHeader'
import { ProductCard, StoreCard } from '../components/cards'
import { Spinner, EmptyState, Sheet } from '../components/ui'
import { useLiveShared } from '../lib/useLive'
import { useApp } from '../context/AppContext'
import { CATEGORIES, categoryName } from '../data/catalog'

export function norm(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/ة/g, 'ه')
    .trim()
}

const SORTS = [
  { id: 'new', label: 'الأحدث' },
  { id: 'price_asc', label: 'الأقل سعراً' },
  { id: 'price_desc', label: 'الأعلى سعراً' },
  { id: 'popular', label: 'الأكثر طلباً' },
  { id: 'rating', label: 'الأعلى تقييماً' },
]

export default function SearchPage() {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const { addToCart } = useApp()
  const [term, setTerm] = useState(params.get('q') || '')
  const [cat, setCat] = useState(params.get('cat') || '')
  const [sort, setSort] = useState(params.get('sort') || 'new')
  const dealsOnly = params.get('deals') === '1'
  const [showFilters, setShowFilters] = useState(false)

  const { data: products, loading } = useLiveShared('products', { order: '-createdAt' })
  const { data: stores } = useLiveShared('stores', { order: '-createdAt' })

  useEffect(() => {
    const next = new URLSearchParams()
    if (term) next.set('q', term)
    if (cat) next.set('cat', cat)
    if (sort !== 'new') next.set('sort', sort)
    if (dealsOnly) next.set('deals', '1')
    setParams(next, { replace: true })
  }, [term, cat, sort, dealsOnly, setParams])

  const results = useMemo(() => {
    let list = (products || []).filter((p) => !p.hidden)
    if (term.trim()) {
      const q = norm(term)
      list = list.filter(
        (p) => norm(p.name).includes(q) || norm(p.storeName).includes(q) || norm(p.description).includes(q) || norm(categoryName(p.category)).includes(q),
      )
    }
    if (cat) list = list.filter((p) => p.category === cat)
    if (dealsOnly) list = list.filter((p) => Number(p.oldPrice) > Number(p.price))

    const sorted = [...list]
    if (sort === 'price_asc') sorted.sort((a, b) => Number(a.price) - Number(b.price))
    else if (sort === 'price_desc') sorted.sort((a, b) => Number(b.price) - Number(a.price))
    else if (sort === 'popular') sorted.sort((a, b) => (Number(b.sold) || 0) - (Number(a.sold) || 0))
    else if (sort === 'rating') sorted.sort((a, b) => (Number(b.rating) || 0) - (Number(a.rating) || 0))
    return sorted
  }, [products, term, cat, sort, dealsOnly])

  const matchedStores = useMemo(() => {
    if (!term.trim()) return []
    const q = norm(term)
    return (stores || []).filter((s) => norm(s.name).includes(q)).slice(0, 4)
  }, [stores, term])

  return (
    <div className="min-h-full bg-[#F7F5F2] pb-8">
      <AppHeader compact />

      <div className="max-w-5xl mx-auto w-full px-4 md:px-6 pt-3">
        <div className="flex items-center gap-2">
          <div className="flex-1 bg-white rounded-2xl soft-shadow px-3.5 py-2.5 flex items-center gap-2">
            <SearchIcon size={17} className="text-primary shrink-0" />
            <input
              autoFocus
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              placeholder="ابحث عن منتج، متجر، أو خدمة…"
              className="flex-1 bg-transparent text-[13px] font-semibold placeholder:text-secondary/35"
            />
            {term ? (
              <button onClick={() => setTerm('')} className="text-secondary/40">
                <X size={15} />
              </button>
            ) : null}
          </div>
          <button onClick={() => setShowFilters(true)} className="w-11 h-11 rounded-2xl bg-white soft-shadow flex items-center justify-center text-primary">
            <SlidersHorizontal size={18} />
          </button>
        </div>

        <div className="mt-3 flex gap-2 overflow-x-auto no-scrollbar pb-1">
          <button
            onClick={() => setCat('')}
            className={`shrink-0 rounded-full px-3.5 py-2 text-[12px] font-bold border transition ${
              !cat ? 'bg-secondary text-white border-secondary' : 'bg-white border-black/10 text-secondary/60'
            }`}
          >
            كل الأقسام
          </button>
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              onClick={() => setCat(cat === c.id ? '' : c.id)}
              className={`shrink-0 rounded-full px-3.5 py-2 text-[12px] font-bold border transition ${
                cat === c.id ? 'bg-secondary text-white border-secondary' : 'bg-white border-black/10 text-secondary/60'
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>

        {matchedStores.length ? (
          <div className="mt-4">
            <p className="text-[11.5px] font-extrabold text-secondary/50 mb-2 px-1">متاجر مطابقة</p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {matchedStores.map((s) => (
                <StoreCard key={s.id} store={s} onOpen={() => navigate(`/store/${s.id}`)} />
              ))}
            </div>
          </div>
        ) : null}

        <div className="mt-4 flex items-center justify-between px-1">
          <p className="text-[12px] font-bold text-secondary/50">
            {loading ? 'جارٍ البحث…' : `${results.length} نتيجة`}
            {dealsOnly ? ' • العروض فقط' : ''}
          </p>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="bg-transparent text-[12px] font-extrabold text-primary"
          >
            {SORTS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-3">
          {loading ? (
            <Spinner label="جارٍ تحميل المنتجات…" />
          ) : results.length ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {results.map((p) => (
                <ProductCard key={p.id} product={p} onOpen={() => navigate(`/product/${p.id}`)} onAdd={(x) => addToCart(x, 1)} />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={SearchIcon}
              title="لا توجد نتائج مطابقة"
              body="جرّب كلمة أخرى، أو أرسل طلباً خاصاً ليصلك عرض من التجار."
              action={
                <button onClick={() => navigate('/wanted')} className="bg-primary text-white rounded-2xl px-4 py-2.5 text-[12.5px] font-extrabold">
                  اطلب ما تريد
                </button>
              }
            />
          )}
        </div>
      </div>

      <Sheet open={showFilters} onClose={() => setShowFilters(false)} title="الترتيب والتصفية">
        <div className="space-y-4">
          <div>
            <p className="text-[12px] font-extrabold text-secondary/60 mb-2">ترتيب النتائج</p>
            <div className="grid grid-cols-2 gap-2">
              {SORTS.map((s) => (
                <button
                  key={s.id}
                  onClick={() => setSort(s.id)}
                  className={`rounded-2xl px-3 py-2.5 text-[12.5px] font-bold border ${
                    sort === s.id ? 'bg-primary text-white border-primary' : 'bg-white border-black/10 text-secondary/70'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="text-[12px] font-extrabold text-secondary/60 mb-2">تصفية سريعة</p>
            <button
              onClick={() => {
                if (dealsOnly) navigate('/search')
                else navigate('/search?deals=1')
                setShowFilters(false)
              }}
              className={`w-full rounded-2xl px-3 py-2.5 text-[12.5px] font-bold border ${
                dealsOnly ? 'bg-secondary text-white border-secondary' : 'bg-white border-black/10 text-secondary/70'
              }`}
            >
              المنتجات التي عليها خصم فقط
            </button>
          </div>
          <button
            onClick={() => {
              setCat('')
              setSort('new')
              setShowFilters(false)
            }}
            className="w-full text-[12px] font-bold text-secondary/45 py-2"
          >
            إعادة تعيين
          </button>
        </div>
      </Sheet>
    </div>
  )
}
