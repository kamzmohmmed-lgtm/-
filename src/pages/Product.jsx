import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Heart, Minus, Plus, Phone, Truck, ShieldCheck, Store as StoreIcon, ShoppingCart, MapPin, ChevronLeft } from 'lucide-react'
import { db } from '../lib/db'
import { auth } from '../lib/auth'
import { useLiveShared } from '../lib/useLive'
import { useApp } from '../context/AppContext'
import { ImgBox, StarRow, ProductCard } from '../components/cards'
import { Btn, Spinner, EmptyState, Badge, SectionTitle } from '../components/ui'
import { money, fmt } from '../api'
import { categoryName } from '../data/catalog'

export default function ProductPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { addToCart, notify, user } = useApp()
  const [product, setProduct] = useState(null)
  const [loading, setLoading] = useState(true)
  const [qty, setQty] = useState(1)
  const [fav, setFav] = useState(false)
  const { data: products } = useLiveShared('products', { order: '-createdAt' })

  useEffect(() => {
    let alive = true
    setLoading(true)
    db.getShared('products', id)
      .then((row) => alive && setProduct(row))
      .catch(() => alive && setProduct(null))
      .finally(() => alive && setLoading(false))
    return () => {
      alive = false
    }
  }, [id])

  useEffect(() => {
    if (!user || !id) return
    const favKey = `${user.id || 'anon'}_${id}`
    Promise.all([
      db.get('favorites', favKey).catch(() => null),
      db.get('favorites', id).catch(() => null),
    ])
      .then(([r1, r2]) => setFav(Boolean(r1 || r2)))
      .catch(() => setFav(false))
  }, [user?.id, id])

  async function toggleFav() {
    if (!user) {
      await auth.signIn()
      return
    }
    if (!id || !product) return
    const favKey = `${user.id || 'anon'}_${id}`
    try {
      if (fav) {
        await db.delete('favorites', favKey).catch(() => {})
        await db.delete('favorites', id).catch(() => {})
        setFav(false)
        notify('أُزيل من المفضلة', 'info')
      } else {
        const payload = {
          productId: id,
          userId: user.id,
          name: product.name,
          price: product.price,
          image: product.image,
          storeName: product.storeName,
        }
        await db.delete('favorites', favKey).catch(() => {})
        await db.insert('favorites', payload, favKey)
        setFav(true)
        notify('أُضيف إلى المفضلة')
      }
    } catch (e) {
      console.error('FAV_ERROR:', e)
      const msg = e?.message || e?.details || ''
      notify(msg ? `تعذّر تحديث المفضلة: ${msg}` : 'تعذّر تحديث المفضلة', 'error')
    }
  }

  if (loading) return <div className="min-h-full bg-white"><Spinner label="جارٍ تحميل المنتج…" /></div>
  if (!product)
    return (
      <div className="min-h-full bg-white">
        <EmptyState icon={StoreIcon} title="المنتج غير موجود" body="قد يكون المنتج قد حُذف أو تغيّر رابطه." action={<Btn onClick={() => navigate('/home')}>العودة للرئيسية</Btn>} />
      </div>
    )

  const soldOut = (Number(product.stock) || 0) <= 0 || product.available === false
  const related = (products || []).filter((p) => p.category === product.category && p.id !== product.id).slice(0, 6)

  return (
    <div className="min-h-full bg-[#F7F5F2] pb-28">
      <div className="relative bg-white">
        <ImgBox src={product.image} alt={product.name} className="w-full aspect-[4/3] md:aspect-[16/7]" rounded="rounded-none" fallbackIcon={StoreIcon} />
        <button onClick={() => navigate(-1)} className="absolute top-[calc(env(safe-area-inset-top,0px)+12px)] right-3 w-10 h-10 rounded-full bg-white/90 backdrop-blur flex items-center justify-center soft-shadow">
          <ChevronLeft size={18} className="rotate-180" />
        </button>
        <button onClick={toggleFav} className="absolute top-[calc(env(safe-area-inset-top,0px)+12px)] left-3 w-10 h-10 rounded-full bg-white/90 backdrop-blur flex items-center justify-center soft-shadow">
          <Heart
            size={18}
            className={fav ? 'text-[#F47721] transition-colors' : 'text-secondary/50 transition-colors'}
            color={fav ? '#F47721' : 'currentColor'}
            fill={fav ? '#F47721' : 'none'}
          />
        </button>
        {Number(product.oldPrice) > Number(product.price) ? (
          <span className="absolute bottom-3 right-3 bg-primary text-white text-[11px] font-extrabold rounded-full px-2.5 py-1">
            خصم {fmt(Math.round(((Number(product.oldPrice) - Number(product.price)) / Number(product.oldPrice)) * 100))}%
          </span>
        ) : null}
      </div>

      <div className="max-w-4xl mx-auto w-full px-4 md:px-6">
        <div className="bg-white rounded-3xl soft-shadow p-4 -mt-5 relative">
          <h1 className="text-[17px] font-extrabold leading-snug">{product.name}</h1>
          <div className="flex items-center gap-2 mt-1.5 flex-wrap">
            <Badge color="#172B3A" bg="#F1F3F5">{categoryName(product.category)}</Badge>
            {product.unit ? <Badge color="#0E7490" bg="#CFFAFE">{product.unit}</Badge> : null}
            {soldOut ? <Badge color="#B91C1C" bg="#FEE2E2">غير متوفر حالياً</Badge> : <Badge color="#15803D" bg="#DCFCE7">متوفر ({fmt(product.stock)} {product.unit || 'قطعة'})</Badge>}
            {product.demo ? <Badge color="#6B7280" bg="#F3F4F6">بيانات تجريبية</Badge> : null}
          </div>
          <div className="mt-3 flex items-end gap-2">
            <span className="text-2xl font-extrabold text-primary">{money(product.price)}</span>
            {Number(product.oldPrice) > Number(product.price) ? (
              <span className="text-[13px] text-secondary/35 line-through mb-1">{money(product.oldPrice)}</span>
            ) : null}
          </div>
          {product.description ? <p className="mt-3 text-[13px] text-secondary/65 leading-relaxed whitespace-pre-line">{product.description}</p> : null}
        </div>

        <button onClick={() => navigate(`/store/${product.storeId}`)} className="w-full mt-3 bg-white rounded-3xl soft-shadow p-4 flex items-center gap-3 text-right">
          <span className="w-11 h-11 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <StoreIcon size={20} />
          </span>
          <span className="flex-1 min-w-0">
            <span className="block text-[13.5px] font-extrabold truncate">{product.storeName}</span>
            <span className="flex items-center gap-2 mt-0.5">
              <StarRow rating={product.storeRating || 0} />
              <span className="text-[11px] text-secondary/45 flex items-center gap-1">
                <MapPin size={10} /> {product.governorate || 'اليمن'}
              </span>
            </span>
          </span>
          <ChevronLeft size={16} className="text-secondary/30" />
        </button>

        <div className="mt-3 grid grid-cols-2 gap-3">
          <div className="bg-white rounded-2xl soft-shadow p-3.5 flex items-center gap-2.5">
            <Truck size={18} className="text-primary" />
            <div>
              <div className="text-[11px] text-secondary/45">تكلفة التوصيل</div>
              <div className="text-[12.5px] font-extrabold">{Number(product.deliveryFee) ? money(product.deliveryFee) : 'مجاني / حسب المنطقة'}</div>
            </div>
          </div>
          <div className="bg-white rounded-2xl soft-shadow p-3.5 flex items-center gap-2.5">
            <ShieldCheck size={18} className="text-emerald-600" />
            <div>
              <div className="text-[11px] text-secondary/45">الاستبدال والاسترجاع</div>
              <div className="text-[12.5px] font-extrabold">{product.returnPolicy || 'حسب سياسة التاجر'}</div>
            </div>
          </div>
        </div>

        {product.storePhone ? (
          <a href={`tel:${product.storePhone}`} className="mt-3 w-full bg-white rounded-2xl soft-shadow p-3.5 flex items-center justify-center gap-2 text-[12.5px] font-extrabold text-secondary">
            <Phone size={15} className="text-primary" /> تواصل مع التاجر — {product.storePhone}
          </a>
        ) : null}

        {related.length ? (
          <div className="mt-6">
            <SectionTitle title="منتجات مشابهة" />
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {related.map((p) => (
                <ProductCard key={p.id} product={p} onOpen={() => navigate(`/product/${p.id}`)} onAdd={(x) => addToCart(x, 1)} />
              ))}
            </div>
          </div>
        ) : null}
      </div>

      <div className="fixed bottom-0 left-0 right-0 z-30 bg-white border-t border-black/5 px-4 py-3 pb-[calc(env(safe-area-inset-bottom,0px)+0.75rem)]">
        <div className="max-w-4xl mx-auto flex items-center gap-3">
          <div className="flex items-center gap-2 bg-[#F7F5F2] rounded-2xl px-2 py-1.5">
            <button onClick={() => setQty((q) => Math.max(1, q - 1))} className="w-8 h-8 rounded-xl bg-white flex items-center justify-center">
              <Minus size={14} />
            </button>
            <span className="w-7 text-center text-[13px] font-extrabold">{qty}</span>
            <button
              onClick={() => setQty((q) => Math.min(Number(product.stock) || 99, q + 1))}
              className="w-8 h-8 rounded-xl bg-white flex items-center justify-center"
            >
              <Plus size={14} />
            </button>
          </div>
          <Btn
            full
            size="lg"
            icon={ShoppingCart}
            disabled={soldOut}
            onClick={() => {
              addToCart(product, qty)
              navigate('/cart')
            }}
          >
            {soldOut ? 'غير متوفر' : 'أضف إلى السلة'}
          </Btn>
        </div>
      </div>
    </div>
  )
}
