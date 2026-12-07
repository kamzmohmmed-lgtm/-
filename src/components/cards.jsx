import { useState } from 'react'
import {
  ShoppingBasket,
  Smartphone,
  Shirt,
  Sofa,
  Plug,
  Car,
  Pill,
  UtensilsCrossed,
  HardHat,
  Wrench,
  Gift,
  BookOpen,
  Package,
  Star,
  MapPin,
  Plus,
  Store as StoreIcon,
} from 'lucide-react'
import { money, fmt } from '../api'

const ICONS = { ShoppingBasket, Smartphone, Shirt, Sofa, Plug, Car, Pill, UtensilsCrossed, HardHat, Wrench, Gift, BookOpen, Package }

export function CategoryIcon({ name, size = 20 }) {
  const Cmp = ICONS[name] || Package
  return <Cmp size={size} />
}

/** صورة مع حالة تحميل وبديل أنيق عند الفشل */
export function ImgBox({ src, alt, className = '', rounded = 'rounded-2xl', fallbackIcon: Fallback = Package }) {
  const [state, setState] = useState(src ? 'loading' : 'error')
  return (
    <div className={`relative overflow-hidden ${rounded} bg-[#F1F3F5] ${className}`}>
      {state === 'loading' ? (
        <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-[#EEF1F4] to-[#E3E8ED]">
          <div className="w-5 h-5 rounded-full border-2 border-secondary/20 border-t-secondary/60 animate-spin" />
        </div>
      ) : null}
      {state === 'error' ? (
        <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-[#FFF1E6] to-[#FDE3CE] text-primary/60">
          <Fallback size={Math.min(34, 24)} />
        </div>
      ) : null}
      {src ? (
        <img
          src={src}
          alt={alt || ''}
          onLoad={() => setState('ready')}
          onError={() => setState('error')}
          className={`w-full h-full object-cover transition-opacity duration-300 ${state === 'ready' ? 'opacity-100' : 'opacity-0'}`}
        />
      ) : null}
    </div>
  )
}

export function StarRow({ rating = 0, count, size = 12 }) {
  return (
    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-secondary/60">
      <Star size={size} className="text-[#F5A623]" fill="#F5A623" />
      {fmt(rating || 0)}
      {typeof count === 'number' ? <span className="text-secondary/35">({fmt(count)})</span> : null}
    </span>
  )
}

export function ProductCard({ product, onOpen, onAdd, horizontal }) {
  const soldOut = (Number(product.stock) || 0) <= 0 || product.available === false
  const oldPrice = Number(product.oldPrice) || 0
  const hasDiscount = oldPrice > Number(product.price)

  if (horizontal) {
    return (
      <button onClick={onOpen} className="w-full text-right bg-white rounded-2xl soft-shadow p-2.5 flex gap-3 items-stretch">
        <ImgBox src={product.image} alt={product.name} className="w-24 h-24 shrink-0" fallbackIcon={Package} />
        <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
          <div>
            <div className="flex items-start justify-between gap-2">
              <h3 className="text-[13.5px] font-extrabold leading-snug line-clamp-2">{product.name}</h3>
              {product.demo ? (
                <span className="shrink-0 text-[9px] font-bold text-secondary/45 bg-black/5 rounded-full px-1.5 py-0.5">تجريبي</span>
              ) : null}
            </div>
            <p className="text-[11.5px] text-secondary/50 mt-0.5 truncate">{product.storeName}</p>
          </div>
          <div className="flex items-end justify-between gap-2">
            <div>
              <span className="text-[15px] font-extrabold text-primary">{money(product.price)}</span>
              {product.unit ? <span className="text-[11px] text-secondary/45 mr-1">/ {product.unit}</span> : null}
            </div>
            {soldOut ? (
              <span className="text-[10.5px] font-bold text-red-500">غير متوفر</span>
            ) : (
              <span onClick={(e) => { e.stopPropagation(); onAdd && onAdd(product) }} className="w-8 h-8 rounded-xl bg-primary text-white flex items-center justify-center">
                <Plus size={16} />
              </span>
            )}
          </div>
        </div>
      </button>
    )
  }

  return (
    <button onClick={onOpen} className="text-right bg-white rounded-3xl soft-shadow overflow-hidden flex flex-col w-full">
      <div className="relative">
        <ImgBox src={product.image} alt={product.name} className="w-full aspect-square" rounded="rounded-none" fallbackIcon={Package} />
        {hasDiscount ? (
          <span className="absolute top-2 right-2 bg-primary text-white text-[10px] font-extrabold rounded-full px-2 py-1">
            خصم {fmt(Math.round(((oldPrice - Number(product.price)) / oldPrice) * 100))}%
          </span>
        ) : null}
        {soldOut ? (
          <span className="absolute inset-0 bg-white/65 flex items-center justify-center text-[11px] font-extrabold text-secondary/70">غير متوفر</span>
        ) : null}
      </div>
      <div className="p-2.5 flex-1 flex flex-col">
        <h3 className="text-[12.5px] font-extrabold leading-snug line-clamp-2 min-h-[34px]">{product.name}</h3>
        <p className="text-[10.5px] text-secondary/45 mt-1 truncate flex items-center gap-1">
          <StoreIcon size={11} /> {product.storeName}
        </p>
        <div className="mt-2 flex items-end justify-between gap-1">
          <div className="leading-tight">
            <div className="text-[13.5px] font-extrabold text-primary">{money(product.price)}</div>
            {hasDiscount ? <div className="text-[10px] text-secondary/35 line-through">{money(oldPrice)}</div> : null}
          </div>
          {!soldOut && onAdd ? (
            <span
              onClick={(e) => {
                e.stopPropagation()
                onAdd(product)
              }}
              className="w-7 h-7 rounded-lg bg-primary/10 text-primary flex items-center justify-center"
            >
              <Plus size={15} />
            </span>
          ) : null}
        </div>
      </div>
    </button>
  )
}

export function StoreCard({ store, onOpen }) {
  return (
    <button onClick={onOpen} className="text-right bg-white rounded-3xl soft-shadow overflow-hidden w-full">
      <ImgBox src={store.logo} alt={store.name} className="w-full h-28" rounded="rounded-none" fallbackIcon={StoreIcon} />
      <div className="p-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-[13.5px] font-extrabold truncate">{store.name}</h3>
          {store.demo ? (
            <span className="shrink-0 text-[9px] font-bold text-secondary/45 bg-black/5 rounded-full px-1.5 py-0.5">تجريبي</span>
          ) : null}
        </div>
        <p className="text-[11px] text-secondary/50 mt-0.5 flex items-center gap-1 truncate">
          <MapPin size={11} /> {store.district || ''}{store.district ? ' - ' : ''}{store.governorate || ''}
        </p>
        <div className="mt-2 flex items-center justify-between">
          <StarRow rating={store.rating} count={store.ratingCount} />
          {Number(store.deliveryFee) ? (
            <span className="text-[10.5px] text-secondary/45">توصيل {money(store.deliveryFee)}</span>
          ) : (
            <span className="text-[10.5px] text-emerald-600 font-bold">توصيل مجاني</span>
          )}
        </div>
      </div>
    </button>
  )
}
