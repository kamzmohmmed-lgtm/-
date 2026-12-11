import { App as CapacitorApp } from "@capacitor/app";import { useEffect, useRef } from 'react'
import { HashRouter, Routes, Route, useLocation, useNavigate, Navigate } from 'react-router-dom'
import { Home as HomeIcon, Compass, ShoppingCart, ReceiptText, User, Store, ShieldCheck, Megaphone } from 'lucide-react'
import { AppProvider, useApp } from './context/AppContext'
import { Toast } from './components/ui'
import Logo from './components/Logo'

import Splash from './pages/Splash'
import LocationPage from './pages/Location'
import HomePage from './pages/Home'
import Discover from './pages/Discover'
import SearchPage from './pages/Search'
import ProductPage from './pages/Product'
import StorePage from './pages/Store'
import CartPage from './pages/Cart'
import Checkout from './pages/Checkout'
import OrdersPage from './pages/Orders'
import OrderDetail from './pages/OrderDetail'
import WantedPage from './pages/Wanted'
import FavoritesPage from './pages/Favorites'
import AccountPage from './pages/Account'
import MerchantPage from './pages/Merchant'
import AdminPage from './pages/Admin'
import PromoPage from './pages/Promo'

const NAV = [
  { to: '/home', label: 'الرئيسية', icon: HomeIcon },
  { to: '/discover', label: 'اكتشف', icon: Compass },
  { to: '/cart', label: 'السلة', icon: ShoppingCart },
  { to: '/orders', label: 'طلباتي', icon: ReceiptText },
  { to: '/account', label: 'حسابي', icon: User },
]

const NAV_ROUTES = NAV.map((n) => n.to)

function BottomNav() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { cartCount } = useApp()
  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur border-t border-black/5 pb-[env(safe-area-inset-bottom,0px)]">
      <div className="flex items-stretch justify-around px-1">
        {NAV.map((item) => {
          const active = pathname === item.to
          const Icon = item.icon
          return (
            <button
              key={item.to}
              onClick={() => navigate(item.to)}
              className={`flex-1 flex flex-col items-center gap-1 py-2.5 transition ${
                active ? 'text-primary' : 'text-secondary/45'
              }`}
            >
              <span className="relative">
                <Icon size={22} strokeWidth={active ? 2.4 : 1.9} />
                {item.to === '/cart' && cartCount > 0 ? (
                  <span className="absolute -top-1.5 -left-2 min-w-[17px] h-[17px] px-1 rounded-full bg-primary text-white text-[10px] font-extrabold flex items-center justify-center">
                    {cartCount}
                  </span>
                ) : null}
              </span>
              <span className="text-[10.5px] font-bold">{item.label}</span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}

function Sidebar() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { cartCount, profile, isOwner } = useApp()
  return (
    <aside className="hidden md:flex md:w-64 shrink-0 flex-col bg-secondary text-white p-5 gap-1">
      <div className="flex items-center gap-3 mb-6">
        <Logo className="w-11 h-11 object-contain bg-white rounded-2xl p-1" />
        <div>
          <div className="text-lg font-extrabold kh-text-grad leading-tight">خدمتي</div>
          <div className="text-[11px] text-white/50">كل ما تحتاجه… في مكان واحد</div>
        </div>
      </div>
      {NAV.map((item) => {
        const Icon = item.icon
        const active = pathname === item.to
        return (
          <button
            key={item.to}
            onClick={() => navigate(item.to)}
            className={`flex items-center gap-3 rounded-2xl px-3.5 py-3 text-sm font-bold transition ${
              active ? 'bg-primary text-white' : 'text-white/65 hover:bg-white/10 hover:text-white'
            }`}
          >
            <Icon size={19} />
            <span className="flex-1 text-right">{item.label}</span>
            {item.to === '/cart' && cartCount > 0 ? (
              <span className="bg-white/20 text-white text-[11px] font-extrabold rounded-full px-2 py-0.5">{cartCount}</span>
            ) : null}
          </button>
        )
      })}

      <div className="mt-6 pt-5 border-t border-white/10 space-y-1">
        <button
          onClick={() => navigate('/merchant')}
          className="w-full flex items-center gap-3 rounded-2xl px-3.5 py-3 text-sm font-bold text-white/65 hover:bg-white/10 hover:text-white transition"
        >
          <Store size={19} />
          <span className="flex-1 text-right">{profile?.role === 'merchant' ? 'لوحة التاجر' : 'أنشئ متجرك'}</span>
        </button>
        <button
          onClick={() => navigate('/promo')}
          className="w-full flex items-center gap-3 rounded-2xl px-3.5 py-3 text-sm font-bold text-white/65 hover:bg-white/10 hover:text-white transition"
        >
          <Megaphone size={19} />
          <span className="flex-1 text-right">صور ترويجية</span>
        </button>
        {isOwner ? (
          <button
            onClick={() => navigate('/admin')}
            className="w-full flex items-center gap-3 rounded-2xl px-3.5 py-3 text-sm font-bold text-white/65 hover:bg-white/10 hover:text-white transition"
          >
            <ShieldCheck size={19} />
            <span className="flex-1 text-right">لوحة الإدارة</span>
          </button>
        ) : null}
      </div>
    </aside>
  )
}

function ScrollReset({ scrollRef }) {
  const { pathname } = useLocation()
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0
  }, [pathname])
  return null
}

function Shell() {
  const { pathname } = useLocation()
  const { toast } = useApp()
  const scrollRef = useRef(null)
  const showNav = NAV_ROUTES.includes(pathname)
  const navigate = useNavigate()

  useEffect(() => {
    let sub
    CapacitorApp.addListener('backButton', () => {
      const openModal = document.querySelector('[role="dialog"], [aria-modal="true"]')
      if (openModal) {
        openModal.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
        return
      }
      if (pathname !== '/home' && pathname !== '/') {
        if (window.history.state && window.history.state.idx > 0) {
          navigate(-1)
        } else {
          navigate('/home', { replace: true })
        }
        return
      }
      CapacitorApp.exitApp()
    }).then((handle) => {
      sub = handle
    })

    return () => {
      if (sub && typeof sub.remove === 'function') {
        sub.remove()
      }
    }
  }, [pathname, navigate])

  return (
    <div className="h-full w-full flex bg-[#F7F5F2] text-secondary">
      {showNav ? <Sidebar /> : null}
      <div className="flex-1 min-w-0 flex flex-col relative">
        <main
          ref={scrollRef}
          className={`flex-1 min-h-0 overflow-y-auto ${showNav ? 'pb-[calc(4.5rem+env(safe-area-inset-bottom,0px))] md:pb-0' : ''}`}
        >
          <ScrollReset scrollRef={scrollRef} />
          <Routes>
            <Route path="/" element={<Splash />} />
            <Route path="/location" element={<LocationPage />} />
            <Route path="/home" element={<HomePage />} />
            <Route path="/discover" element={<Discover />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/product/:id" element={<ProductPage />} />
            <Route path="/store/:id" element={<StorePage />} />
            <Route path="/cart" element={<CartPage />} />
            <Route path="/checkout" element={<Checkout />} />
            <Route path="/orders" element={<OrdersPage />} />
            <Route path="/order/:id" element={<OrderDetail />} />
            <Route path="/wanted" element={<WantedPage />} />
            <Route path="/favorites" element={<FavoritesPage />} />
            <Route path="/account" element={<AccountPage />} />
            <Route path="/merchant" element={<MerchantPage />} />
            <Route path="/admin" element={<AdminPage />} />
            <Route path="/promo" element={<PromoPage />} />
            <Route path="*" element={<Navigate to="/home" replace />} />
          </Routes>
        </main>
        {showNav ? <BottomNav /> : null}
      </div>
      <Toast toast={toast} />
    </div>
  )
}

export default function App() {
  useEffect(() => {
    document.documentElement.lang = 'ar'
    document.documentElement.dir = 'rtl'
  }, [])

  return (
    <AppProvider>
      <HashRouter>
        <Shell />
      </HashRouter>
    </AppProvider>
  )
}
