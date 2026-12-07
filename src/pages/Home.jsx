import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, ArrowLeft, Sparkles, Store as StoreIcon, Flame, Tag, PackagePlus, MapPin, ShieldCheck, Truck } from 'lucide-react'
import AppHeader from '../components/AppHeader'
import { ProductCard, StoreCard, CategoryIcon } from '../components/cards'
import { SectionTitle, Spinner, EmptyState } from '../components/ui'
import { useLiveShared } from '../lib/useLive'
import { useApp } from '../context/AppContext'
import { CATEGORIES } from '../data/catalog'
import { money } from '../api'

const IMG_MARKET =
  '/images/gen-d9cc2a2d-1795795379214.webp'
const IMG_DELIVERY =
  '/images/gen-2cd3894d-1795795389998.webp'
const IMG_MERCHANT =
  '/images/gen-dd81f703-1795795401849.webp'

const PROMOS = [
  {
    title: 'عروض خاصة',
    sub: 'خصومات على منتجات مختارة من متاجر محافظتك',
    cta: 'تسوّق الآن',
    to: '/search',
    img: IMG_MARKET,
    veil: 'linear-gradient(100deg, rgba(138,58,8,0.92) 0%, rgba(244,119,33,0.72) 48%, rgba(244,119,33,0.12) 100%)',
    badge: 'توفير',
    bg: '#8A3A08',
  },
  {
    title: 'اطلب ما تريد',
    sub: 'لم تجد المنتج؟ يصل طلبك لتجارك ويأتيك بعرض',
    cta: 'أرسل طلبك',
    to: '/wanted',
    img: IMG_DELIVERY,
    veil: 'linear-gradient(100deg, rgba(10,21,29,0.94) 0%, rgba(23,43,58,0.78) 50%, rgba(23,43,58,0.15) 100%)',
    badge: 'طلب خاص',
    bg: '#0A151D',
  },
  {
    title: 'متجرك على خِدمتي',
    sub: 'أضف منتجاتك وصل لعملاء محافظتك مجاناً',
    cta: 'افتح متجراً',
    to: '/merchant',
    img: IMG_MERCHANT,
    veil: 'linear-gradient(100deg, rgba(11,74,55,0.94) 0%, rgba(32,164,119,0.74) 50%, rgba(32,164,119,0.12) 100%)',
    badge: 'للتجار',
    bg: '#0B4A37',
  },
]

export default function HomePage() {
  const navigate = useNavigate()
  const { city, addToCart } = useApp()
  const { data: products, loading: loadingProducts } = useLiveShared('products', { order: '-createdAt' })
  const { data: stores, loading: loadingStores } = useLiveShared('stores', { order: '-createdAt' })

  const nearbyStores = useMemo(() => {
    const list = (stores || []).filter((s) => !s.suspended)
    if (!city?.governorate) return list.slice(0, 8)
    const same = list.filter((s) => s.governorate === city.governorate)
    return (same.length ? same : list).slice(0, 8)
  }, [stores, city])

  const visibleProducts = useMemo(() => (products || []).filter((p) => p.available !== false), [products])

  const mostOrdered = useMemo(
    () => [...visibleProducts].sort((a, b) => (Number(b.sold) || 0) - (Number(a.sold) || 0)).slice(0, 8),
    [visibleProducts],
  )

  const deals = useMemo(
    () => visibleProducts.filter((p) => Number(p.oldPrice) > Number(p.price)).slice(0, 8),
    [visibleProducts],
  )

  const loading = loadingProducts || loadingStores

  return (
    <div className="min-h-full bg-[#F7F5F2]">
      <AppHeader />

      <div className="max-w-6xl mx-auto w-full px-4 md:px-6 pb-6">
        {/* البحث */}
        <button
          onClick={() => navigate('/search')}
          className="mt-3 w-full bg-white rounded-2xl soft-shadow px-4 py-3.5 flex items-center gap-3 text-right border border-black/[0.04] hover:border-primary/30 transition"
        >
          <span className="w-8 h-8 rounded-xl kh-grad-primary-soft flex items-center justify-center shrink-0">
            <Search size={16} className="text-primary" />
          </span>
          <span className="text-[13px] text-secondary/40 font-semibold flex-1">ما الذي تبحث عنه اليوم؟</span>
          <span className="text-[10.5px] font-extrabold text-primary bg-primary/10 rounded-full px-2.5 py-1">بحث</span>
        </button>

        {/* البنرات المصوّرة */}
        <div className="mt-4 flex gap-3 overflow-x-auto no-scrollbar -mx-4 px-4 md:mx-0 md:px-0 md:grid md:grid-cols-3">
          {PROMOS.map((p, i) => (
            <button
              key={p.title}
              onClick={() => navigate(p.to)}
              className="relative min-w-[280px] md:min-w-0 h-[168px] md:h-[172px] rounded-3xl overflow-hidden text-right anim-fade-up shrink-0 kh-shadow-lg group"
              style={{ animationDelay: `${i * 0.07}s` }}
            >
              <img
                src={p.img}
                alt=""
                className="absolute inset-0 w-full h-full object-cover scale-105 group-hover:scale-110 transition duration-700"
              />
              <span className="absolute inset-0" style={{ backgroundImage: p.veil }} />
              <span className="relative h-full flex flex-col justify-between p-4 text-white">
                <span className="inline-flex w-fit items-center gap-1 rounded-full bg-white/20 backdrop-blur-sm border border-white/25 px-2.5 py-1 text-[10px] font-extrabold">
                  <Sparkles size={11} /> {p.badge}
                </span>
                <span>
                  <span className="block text-[19px] font-extrabold leading-tight drop-shadow-sm">{p.title}</span>
                  <span className="block text-[11.5px] opacity-90 mt-1 leading-relaxed max-w-[190px]">{p.sub}</span>
                  <span className="inline-flex items-center gap-1 mt-2.5 bg-white text-secondary rounded-full px-3 py-1.5 text-[11px] font-extrabold">
                    {p.cta} <ArrowLeft size={12} className="text-primary" />
                  </span>
                </span>
              </span>
            </button>
          ))}
        </div>

        {/* شريط الثقة */}
        <div className="mt-3 flex gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 md:mx-0 md:px-0">
          {[
            { icon: ShieldCheck, text: 'متاجر موثّقة' },
            { icon: Truck, text: 'توصيل داخل المحافظة' },
            { icon: Tag, text: 'أسعار بالريال اليمني' },
            { icon: MapPin, text: `22 محافظة` },
          ].map((f) => {
            const Icon = f.icon
            return (
              <span
                key={f.text}
                className="shrink-0 inline-flex items-center gap-1.5 rounded-full bg-white border border-black/[0.05] px-3 py-1.5 text-[10.5px] font-bold text-secondary/60"
              >
                <Icon size={12} className="text-primary" /> {f.text}
              </span>
            )
          })}
        </div>

        {/* الأقسام */}
        <div className="mt-6">
          <SectionTitle title="الأقسام الرئيسية" action="عرض الكل" onAction={() => navigate('/discover')} />
          <div className="grid grid-cols-4 md:grid-cols-7 gap-2.5">
            {CATEGORIES.slice(0, 7).map((c) => (
              <button
                key={c.id}
                onClick={() => navigate(`/search?cat=${c.id}`)}
                className="bg-white rounded-2xl soft-shadow py-3 flex flex-col items-center gap-1.5 hover:bg-primary/[0.04] hover:-translate-y-0.5 transition border border-black/[0.03]"
              >
                <span
                  className="w-10 h-10 rounded-xl flex items-center justify-center"
                  style={{ background: `linear-gradient(140deg, ${c.tint}26, ${c.tint}12)`, color: c.tint }}
                >
                  <CategoryIcon name={c.icon} size={19} />
                </span>
                <span className="text-[10.5px] font-bold text-secondary/70 text-center leading-tight px-1 line-clamp-2">{c.name}</span>
              </button>
            ))}
          </div>
        </div>

        {/* المتاجر القريبة */}
        <div className="mt-6">
          <SectionTitle
            title={city?.governorate ? `متاجر قريبة منك في ${city.governorate}` : 'المتاجر على خِدمتي'}
            action={nearbyStores.length ? 'عرض الكل' : undefined}
            onAction={() => navigate('/discover?tab=stores')}
          />
          {loadingStores ? (
            <Spinner label="جارٍ تحميل المتاجر…" />
          ) : nearbyStores.length ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {nearbyStores.map((s) => (
                <StoreCard key={s.id} store={s} onOpen={() => navigate(`/store/${s.id}`)} />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={StoreIcon}
              title="لا توجد متاجر بعد"
              body="كن أول تاجر يفتح متجره على خِدمتي ويبيع لأهل محافظتك."
              action={
                <button onClick={() => navigate('/merchant')} className="kh-grad-primary kh-shadow-orange text-white rounded-2xl px-4 py-2.5 text-[12.5px] font-extrabold">
                  أنشئ متجرك مجاناً
                </button>
              }
            />
          )}
        </div>

        {/* اطلب ما تريد */}
        <button
          onClick={() => navigate('/wanted')}
          className="mt-6 w-full rounded-3xl bg-white soft-shadow p-4 flex items-center gap-3 text-right border border-primary/15 hover:border-primary/35 transition"
        >
          <span className="w-12 h-12 rounded-2xl kh-grad-primary text-white flex items-center justify-center shrink-0 kh-shadow-orange">
            <PackagePlus size={22} />
          </span>
          <span className="flex-1">
            <span className="block text-[14px] font-extrabold">اطلب ما تريد</span>
            <span className="block text-[11.5px] text-secondary/50 mt-0.5">لم تجد المنتج في التطبيق؟ اطرح طلبك ليصلك عرض من التجار</span>
          </span>
          <ArrowLeft size={18} className="text-primary" />
        </button>

        {/* الأكثر طلباً */}
        {mostOrdered.length ? (
          <div className="mt-6">
            <SectionTitle title="الأكثر طلباً" action="المزيد" onAction={() => navigate('/search?sort=popular')} />
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {mostOrdered.map((p) => (
                <ProductCard key={p.id} product={p} onOpen={() => navigate(`/product/${p.id}`)} onAdd={(x) => addToCart(x, 1)} />
              ))}
            </div>
          </div>
        ) : null}

        {/* أفضل العروض */}
        {deals.length ? (
          <div className="mt-6">
            <SectionTitle title="أفضل العروض" action="المزيد" onAction={() => navigate('/search?deals=1')} />
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {deals.map((p) => (
                <ProductCard key={p.id} product={p} onOpen={() => navigate(`/product/${p.id}`)} onAdd={(x) => addToCart(x, 1)} />
              ))}
            </div>
          </div>
        ) : null}

        {loading ? <Spinner label="جارٍ تحميل السوق…" /> : null}

        <div className="mt-8 rounded-3xl kh-grad-navy text-white p-5 relative overflow-hidden kh-shadow-lg">
          <img src={IMG_MARKET} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover opacity-25" />
          <span className="absolute inset-0 kh-img-veil" />
          <span className="absolute -left-8 -bottom-10 w-32 h-32 rounded-full bg-primary/40 blur-2xl" />
          <div className="relative">
            <div className="flex items-center gap-2 text-[11px] font-extrabold text-primary">
              <Sparkles size={14} /> خِدمتي
            </div>
            <h3 className="mt-2 text-lg font-extrabold">كل ما تحتاجه… في مكان واحد</h3>
            <p className="text-[12px] text-white/65 mt-1 leading-relaxed max-w-md">
              تصفّح المتاجر المحلية، قارن الأسعار، اطلب ما تحتاجه، وتابع طلبك حتى استلامه من مكان واحد.
            </p>
            <div className="mt-3 flex flex-wrap gap-3 text-[11px] text-white/70">
              <span className="flex items-center gap-1"><MapPin size={12} className="text-primary" /> 22 محافظة يمنية</span>
              <span className="flex items-center gap-1"><Flame size={12} className="text-primary" /> عروض يومية</span>
              <span className="flex items-center gap-1"><Tag size={12} className="text-primary" /> أسعار بالريال اليمني</span>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                onClick={() => navigate('/merchant')}
                className="inline-flex items-center gap-2 rounded-2xl bg-white/10 border border-white/20 px-3.5 py-2.5 text-[11.5px] font-extrabold text-white hover:bg-white/20 transition"
              >
                <StoreIcon size={14} className="text-primary" /> افتح متجرك
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
