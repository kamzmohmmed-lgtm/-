import { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react'
import { auth } from '../lib/auth'
import { db } from '../lib/db'

const CART_KEY = 'khidmati_cart_v1'
const CITY_KEY = 'khidmati_city_v1'

const AppCtx = createContext(null)

export function useApp() {
  return useContext(AppCtx)
}

function readLocal(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

export function AppProvider({ children }) {
  const [user, setUser] = useState(() => auth.getCurrentUser())
  const [profile, setProfile] = useState(() => readLocal("khidmati_profile", null))
  const [profileLoading, setProfileLoading] = useState(true)
  const [city, setCity] = useState(() => readLocal(CITY_KEY, null))
  const [cart, setCart] = useState(() => readLocal(CART_KEY, []))
  const [toast, setToast] = useState(null)
  const toastTimer = useRef(null)

  useEffect(() => {
    const unsub = auth.onAuthChange((u) => setUser(u))
    return () => {
      if (typeof unsub === 'function') unsub()
    }
  }, [])

  useEffect(() => {
    let alive = true
    if (!user) {
      setProfile(null)
      setProfileLoading(false)
      return () => { alive = false }
    }
    const recKey = String(user.id || "me")
    const localProf = readLocal("khidmati_profile", null)
    const matchingLocal = localProf && (!localProf.id || String(localProf.id) === recKey) ? localProf : null
    setProfile(matchingLocal)
    setProfileLoading(true)
    db.get("profile", recKey)
      .then((row) => {
        if (!alive) return
        if (row) {
          const merged = { ...(matchingLocal || {}), ...row, id: recKey }
          setProfile(merged)
          try { localStorage.setItem("khidmati_profile", JSON.stringify(merged)) } catch {}
        }
      })
      .catch(() => {})
      .finally(() => {
        if (alive) setProfileLoading(false)
      })
    return () => { alive = false }
  }, [user?.id])

  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart))
    } catch {
      /* تجاهل */
    }
  }, [cart])

  const saveCity = useCallback((next) => {
    setCity(next)
    try {
      localStorage.setItem(CITY_KEY, JSON.stringify(next))
    } catch {
      /* تجاهل */
    }
  }, [])

  const notify = useCallback((message, type = 'success') => {
    setToast({ message, type, at: Date.now() })
    if (toastTimer.current) clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToast(null), 3200)
  }, [])

  const saveProfile = useCallback(
    async (patch) => {
      const next = { ...(profile || {}), ...patch }
      setProfile(next)
      try {
        localStorage.setItem("khidmati_profile", JSON.stringify(next))
        const curUser = auth.getCurrentUser()
        if (curUser) {
          const updatedUser = {
            ...curUser,
            ...(patch.name ? { name: patch.name, displayName: patch.name } : {}),
            ...(patch.phone ? { phone: patch.phone } : {}),
          }
          localStorage.setItem("khidmati_user", JSON.stringify(updatedUser))
          localStorage.setItem("khidmati_session", JSON.stringify({ user: updatedUser, profile: next, updatedAt: Date.now() }))
          setUser(updatedUser)
        }
      } catch {}

      const recKey = String(user?.id || "me");
      const cleanPatch = { ...next };
      delete cleanPatch._synced;
      try {
        const savedRow = await db.upsert("profile", cleanPatch, recKey);
        if (savedRow && (savedRow.id || savedRow.record_id)) {
          next._synced = true;
          notify("تم حفظ التعديل", "success");
        } else {
          next._synced = false;
          notify("محلي فقط - savedRow: " + JSON.stringify(savedRow) + " | key: " + recKey, "info");
        }
      } catch (err) {
        const msg = err?.message || err?.details || err?.hint || String(err);
        console.warn("saveProfile remote warning:", msg);
        notify("خطأ قاعدة البيانات: " + msg, "error");
      }
      return next
    },
    [profile, user?.id, notify],
  )

  const addToCart = useCallback(
    (product, qty = 1) => {
      setCart((prev) => {
        const idx = prev.findIndex((i) => i.id === product.id)
        if (idx >= 0) {
          const copy = [...prev]
          copy[idx] = { ...copy[idx], qty: copy[idx].qty + qty }
          return copy
        }
        return [
          ...prev,
          {
            id: product.id,
            name: product.name,
            price: Number(product.price) || 0,
            image: product.image || '',
            unit: product.unit || '',
            storeId: product.storeId,
            storeName: product.storeName || '',
            storeGroupId: product.storeGroupId || '',
            deliveryFee: Number(product.deliveryFee) || 0,
            qty,
          },
        ]
      })
      notify('تمت إضافة المنتج إلى السلة')
    },
    [notify],
  )

  const updateQty = useCallback((id, qty) => {
    setCart((prev) =>
      prev
        .map((i) => (i.id === id ? { ...i, qty: Math.max(0, qty) } : i))
        .filter((i) => i.qty > 0),
    )
  }, [])

  const removeFromCart = useCallback((id) => {
    setCart((prev) => prev.filter((i) => i.id !== id))
  }, [])

  const clearCart = useCallback(() => setCart([]), [])

  const cartCount = cart.reduce((a, i) => a + i.qty, 0)
  const cartTotal = cart.reduce((a, i) => a + i.qty * i.price, 0)

  const value = {
    user,
    profile,
    profileLoading,
    city,
    saveCity,
    cart,
    cartCount,
    cartTotal,
    addToCart,
    updateQty,
    removeFromCart,
    clearCart,
    notify,
    toast,
    saveProfile,
    isOwner: auth.isAppOwner(),
  }

  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>
}
