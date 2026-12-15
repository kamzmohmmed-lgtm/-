import AuthModal from '../components/AuthModal.jsx'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import {
  Store as StoreIcon,
  Plus,
  Package,
  ReceiptText,
  Settings,
  TrendingUp,
  LogIn,
  ImagePlus,
  Trash2,
  Pencil,
  Check,
  X,
  ShoppingBag,
  Wallet,
} from 'lucide-react'
import AppHeader from '../components/AppHeader'
import { Btn, Field, Input, Select, Sheet, Spinner, EmptyState, Badge, Textarea } from '../components/ui'
import { ImgBox } from '../components/cards'
import { useApp } from '../context/AppContext'
import { useLiveShared } from '../lib/useLive'
import { auth } from '../lib/auth'
import { db } from '../lib/db'
import { CATEGORIES, statusInfo, categoryName } from '../data/catalog'
import { GOVERNORATES } from '../data/yemen'
import { money, fmt, shortDate, uploadImage, ensureStoreGroup, fetchMyStore } from '../api'

export default function MerchantPage() {
  const [form, setForm] = useState({ locationEnabled: true, lat: null, lng: null });
  const navigate = useNavigate()
  const location = useLocation()
  const { user, profile, saveProfile, notify, city } = useApp()
  const [store, setStore] = useState(null)
  const [merchantClearedIds, setMerchantClearedIds] = useState([])

  async function hideOrderForMerchantOnly(orderObj) {
    if (!orderObj?.id) return
    setMerchantClearedIds((prev) => (prev.includes(orderObj.id) ? prev : [...prev, orderObj.id]))
    try {
      if (typeof db?.updateShared === 'function') {
        await db.updateShared('orders', orderObj.id, { hiddenForMerchant: true })
      }
    } catch (_) {}
    notify?.('تم مسح الطلب من قائمة المتجر')
  }
  const [deletingStore, setDeletingStore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('overview')
  const [busy, setBusy] = useState(false)

  const [formOpen, setFormOpen] = useState(false)
  const [locLoading, setLocLoading] = useState(false)
  const [locMsg, setLocMsg] = useState('')

  const captureStoreLocation = () => {
    if (!navigator.geolocation) {
      setLocMsg('المتصفح لا يدعم تحديد الموقع')
      return
    }
    setLocLoading(true)
    setLocMsg('جارٍ تحديد موقعك الحالي...')
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6))
        const lng = Number(pos.coords.longitude.toFixed(6))
        setForm((prev) => ({ ...prev, locationEnabled: true, lat, lng }))
        if (typeof setCoords === 'function') setCoords({ lat, lng });
        setLocMsg(`تم التقاط الموقع (${lat}, ${lng}) — اضغط حفظ التغييرات لتثبيته`)
        setLocLoading(false)
      },
      () => {
        setLocMsg('تعذّر الوصول للموقع — تأكد من تفعيل GPS ومنح الإذن للمتصفح')
        setLocLoading(false)
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    )
  }
  const [editing, setEditing] = useState(null)
  const [settingsOpen, setSettingsOpen] = useState(false)

  const { data: allOrders } = useLiveShared('orders', { order: '-createdAt' })
  const { data: allProducts } = useLiveShared('products', { order: '-createdAt' })

  // نموذج المتجر
  const [name, setName] = useState('')
  const [category, setCategory] = useState('food')
  const [gov, setGov] = useState(city?.governorate || '')
  const [district, setDistrict] = useState(city?.district || '')
  const [phone, setPhone] = useState('')
  const [deliveryFee, setDeliveryFee] = useState('0')
  const [deliveryTime, setDeliveryTime] = useState('1-2 يوم')
  const [description, setDescription] = useState('')
  const [locationNote, setLocationNote] = useState('')
  const [coords, setCoords] = useState(null)
  const [locating, setLocating] = useState(false)
  const autoLocationRanRef = useRef(false)
  const [logo, setLogo] = useState('')
  const [logoUploading, setLogoUploading] = useState(false)

  // نموذج المنتج
  const [pName, setPName] = useState('')
  const [pCategory, setPCategory] = useState('food')
  const [pPrice, setPPrice] = useState('')
  const [pOldPrice, setPOldPrice] = useState('')
  const [pUnit, setPUnit] = useState('قطعة')
  const [pStock, setPStock] = useState('1')
  const [pDesc, setPDesc] = useState('')
  const [pImage, setPImage] = useState('')
  const [pUploading, setPUploading] = useState(false)

  useEffect(() => {
    let alive = true
    if (!user) {
      setLoading(false)
      return () => { alive = false }
    }
    setLoading(true)
    fetchMyStore(user.id)
      .then((s) => {
        if (!alive) return
        setStore(s)
        if (s) {
          setName(s.name || '')
          setCategory(s.category || 'food')
          setGov(s.governorate || '')
          setDistrict(s.district || '')
          setPhone(s.phone || '')
          setDeliveryFee(String(s.deliveryFee ?? 0))
          setDeliveryTime(s.deliveryTime || '')
          setDescription(s.description || '')
          setLocationNote(s.locationNote || '')
          setCoords(typeof s.lat === 'number' && typeof s.lng === 'number' ? { lat: s.lat, lng: s.lng } : null)
          setLogo(s.logo || '')
        }
      })
      .catch(() => alive && setStore(null))
      .finally(() => alive && setLoading(false))
    return () => { alive = false }
  }, [user?.id])

  const myOrders = useMemo(() => (allOrders || []).filter((o) => !o?.hiddenForMerchant && !merchantClearedIds.includes(o.id) && o.storeId === store?.id), [allOrders, store])
  const myProducts = useMemo(() => (allProducts || []).filter((p) => p.storeId === store?.id), [allProducts, store])

  const stats = useMemo(() => {
    const pending = myOrders.filter((o) => o.status === 'pending').length
    const active = myOrders.filter((o) => ['accepted', 'preparing', 'ready', 'delivering'].includes(o.status)).length
    const done = myOrders.filter((o) => o.status === 'delivered')
    const cancelled = myOrders.filter((o) => ['rejected', 'cancelled'].includes(o.status)).length
    const revenue = done.reduce((a, o) => a + (Number(o.total) || 0), 0)
    return { pending, active, done: done.length, cancelled, revenue }
  }, [myOrders])

  const [authModalOpen, setAuthModalOpen] = useState(false)

  if (!user)
    return (
      <div className="min-h-full bg-[#F7F5F2]">
        <AppHeader />
        <div className="max-w-md mx-auto">
          <EmptyState
            icon={LogIn}
            title="سجّل الدخول لفتح متجرك"
            body="حساب واحد يمكنك استخدامه كعميل وتاجر — يمكنك إضافة متجرك في أي وقت."
            action={<Btn onClick={() => setAuthModalOpen(true)} icon={LogIn}>تسجيل الدخول</Btn>}
          />

      <AuthModal open={authModalOpen} onClose={() => setAuthModalOpen(false)} onNotify={notify} />
        </div>
      </div>
    )


  useEffect(() => {
    if (!settingsOpen && store) return
    if (coords || autoLocationRanRef.current) return
    autoLocationRanRef.current = true
    let alive = true
    ;(async () => {
      try {
        const pos = await maps.getCurrentLocation()
        if (!alive || !pos) return
        setCoords({ lat: pos.lat, lng: pos.lng })
        try {
          const geo = await maps.reverseGeocode(pos.lat, pos.lng)
          if (alive && geo?.displayName) {
            setLocationNote((prev) => prev.trim() || String(geo.displayName).split(',').slice(0, 3).join(' - ').trim())
          }
        } catch {
          /* تجاهل إذا تعذّر العكس الجغرافي */
        }
      } catch {
        /* تجاهل بهدوء إذا لم يمنح المستخدم صلاحية الموقع */
      }
    })()
    return () => {
      alive = false
    }
  }, [settingsOpen, store, coords])

  if (loading) return <div className="min-h-full bg-white"><Spinner label="جارٍ تحميل متجرك…" /></div>

  function withTimeout(promise, ms = 8000) {
    return Promise.race([
      promise,
      new Promise((_, reject) => setTimeout(() => reject(new Error('upload_timeout')), ms)),
    ])
  }
  async function fileToDataUrl(file, maxSize = 600, quality = 0.82) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onerror = () => reject(new Error('read_failed'))
      reader.onload = () => {
        const img = new Image()
        img.onerror = () => reject(new Error('img_failed'))
        img.onload = () => {
          const scale = Math.min(1, maxSize / Math.max(img.width || maxSize, img.height || maxSize))
          const canvas = document.createElement('canvas')
          canvas.width = Math.max(1, Math.round((img.width || maxSize) * scale))
          canvas.height = Math.max(1, Math.round((img.height || maxSize) * scale))
          const ctx = canvas.getContext('2d')
          if (!ctx) return reject(new Error('canvas_failed'))
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
          resolve(canvas.toDataURL('image/jpeg', quality))
        }
        img.src = String(reader.result || '')
      }
      reader.readAsDataURL(file)
    })
  }
  async function uploadLogo(file) {
    if (!file || logoUploading) return
    setLogoUploading(true)
    try {
      const url = await withTimeout(uploadImage(file), 8000)
      if (!url) throw new Error('empty_url')
      setLogo(url)
      notify('تم رفع الصورة')
    } catch {
      try {
        const compressed = await withTimeout(fileToDataUrl(file, 600, 0.82), 8000)
        setLogo(compressed)
        notify('تم تجهيز شعار المتجر')
      } catch {
        notify('تعذّر رفع الصورة — جرّب صورة بصيغة JPG أو PNG أصغر حجماً', 'error')
      }
    } finally {
      setLogoUploading(false)
    }
  }
  async function uploadProductImage(file) {
    if (!file || pUploading) return
    setPUploading(true)
    try {
      const url = await withTimeout(uploadImage(file), 8000)
      if (!url) throw new Error('empty_url')
      setPImage(url)
      notify('تم رفع صورة المنتج')
    } catch {
      try {
        const compressed = await withTimeout(fileToDataUrl(file, 800, 0.82), 8000)
        setPImage(compressed)
        notify('تم تجهيز صورة المنتج')
      } catch {
        notify('تعذّر رفع الصورة', 'error')
      }
    } finally {
      setPUploading(false)
    }
  }
  async function handleDetectStoreLocation() {
    if (locating) return
    setLocating(true)
    try {
      const pos = await maps.getCurrentLocation()
      setCoords({ lat: pos.lat, lng: pos.lng })
      try {
        const geo = await maps.reverseGeocode(pos.lat, pos.lng)
        if (geo?.displayName && !locationNote.trim()) {
          setLocationNote(String(geo.displayName).split(',').slice(0, 3).join(' - ').trim())
        }
      } catch {
        /* تجاهل فشل العكس الجغرافي */
      }
      notify('تم تحديد موقع المتجر بدقة')
    } catch {
      notify('تعذّر تحديد الموقع — فعّل خدمة الموقع أو اضغط على الخريطة', 'error')
    } finally {
      setLocating(false)
    }
  }
  async function resolveAutoCoords() {
    if (coords && typeof coords.lat === 'number' && typeof coords.lng === 'number') return coords
    try {
      const pos = await maps.getCurrentLocation()
      if (pos && typeof pos.lat === 'number' && typeof pos.lng === 'number') {
        const next = { lat: pos.lat, lng: pos.lng }
        setCoords(next)
        return next
      }
    } catch {
      /* تجاهل إذا لم تتوفر صلاحية الموقع */
    }
  return null
  }
  async function createStore() {
    const finalCoords = await resolveAutoCoords()
    if (!name.trim() || !gov) {
      notify('أدخل اسم المتجر والمحافظة', 'error')
      return
    }
    setBusy(true)
    try {
      const group = await ensureStoreGroup(name.trim(), user.id)
      const row = await db.insertShared(
        'stores',
        {
          name: name.trim(),
          category,
          governorate: gov,
          district: district.trim(),
          phone: phone.trim(),
          deliveryFee: Number(deliveryFee) || 0,
          deliveryTime: deliveryTime.trim(),
          description: description.trim(),
        locationNote: locationNote.trim(),
        lat: finalCoords?.lat ?? null,
        lng: finalCoords?.lng ?? null,
          logo,
          ownerId: user.id,
          groupId: group.id,
          verified: false,
          suspended: false,
          rating: 0,
          ratingCount: 0,
        },
        undefined,
        { groupId: group.id, visibleTo: 'public' },
      )
      setStore(row)
      await saveProfile({ role: 'merchant' })
      notify('تم إنشاء متجرك بنجاح')
    } catch (e) {
      notify('تعذّر إنشاء المتجر، حاول مرة أخرى', 'error')
    } finally {
      setBusy(false)
    }
  }
  async function saveStoreSettings() {
    setBusy(true)
    try {
      const nextLocationEnabled = form?.locationEnabled !== false
      const nextLat = nextLocationEnabled ? (coords?.lat ?? form?.lat ?? store?.lat ?? null) : null
      const nextLng = nextLocationEnabled ? (coords?.lng ?? form?.lng ?? store?.lng ?? null) : null
      await db.updateShared('stores', store.id, {
        name: name.trim(),
        category,
        governorate: gov,
        district: district.trim(),
        phone: phone.trim(),
        deliveryFee: Number(deliveryFee) || 0,
        deliveryTime: deliveryTime.trim(),
        description: description.trim(),
        locationNote: locationNote.trim(),
        locationEnabled: nextLocationEnabled,
        lat: nextLat,
        lng: nextLng,
        logo,
      })
      setStore({ ...store, name: name.trim(), category, governorate: gov, district: district.trim(), phone: phone.trim(), deliveryFee: Number(deliveryFee) || 0, deliveryTime, description, locationNote: locationNote.trim(), locationEnabled: form?.locationEnabled !== false, lat: form?.locationEnabled === false ? null : (coords?.lat ?? form?.lat ?? null), lng: form?.locationEnabled === false ? null : (coords?.lng ?? form?.lng ?? null), logo })
      setSettingsOpen(false)
      notify('تم تحديث بيانات المتجر')
    } catch (e) {
      notify('تعذّر تحديث المتجر', 'error')
    } finally {
      setBusy(false)
    }
  }
  function openProductForm(p) {
    setEditing(p || null)
    setPName(p?.name || '')
    setPCategory(p?.category || 'food')
    setPPrice(p ? String(p.price) : '')
    setPOldPrice(p?.oldPrice ? String(p.oldPrice) : '')
    setPUnit(p?.unit || 'قطعة')
    setPStock(p ? String(p.stock ?? 1) : '1')
    setPDesc(p?.description || '')
    setPImage(p?.image || '')
    setFormOpen(true)
  }
  async function saveProduct() {
    if (!pName.trim() || !pPrice) {
      notify('أدخل اسم المنتج والسعر', 'error')
      return
    }
    setBusy(true)
    try {
      const payload = {
        customerId: user?.id || null,
        customerPhone: user?.phone || null,
        storeId: store.id,
        storeName: store?.name,
        storeGroupId: store.groupId || '',
        storeOwnerId: user.id,
        storePhone: store?.phone || '',
        storeRating: store?.rating || 0,
        governorate: store?.governorate || '',
        deliveryFee: Number(store?.deliveryFee) || 0,
        name: pName.trim(),
        category: pCategory,
        price: Number(pPrice) || 0,
        oldPrice: Number(pOldPrice) || 0,
        unit: pUnit.trim(),
        stock: Number(pStock) || 0,
        description: pDesc.trim(),
        image: pImage,
        available: Number(pStock) > 0,
      }
  if (editing) {
        await db.updateShared('products', editing.id, payload)
        notify('تم تحديث المنتج')
      } else {
        await db.insertShared('products', { ...payload, sold: 0 }, undefined, { groupId: store.groupId || 'key:khidmati-stores', visibleTo: 'public' })
        notify('تمت إضافة المنتج — أصبح ظاهراً للعملاء')
      }
      setFormOpen(false)
    } catch (e) {
      notify('تعذّر حفظ المنتج', 'error')
    } finally {
      setBusy(false)
    }
  }
  async function deleteProduct(p) {
    if (!window.confirm(`حذف «${p.name}» نهائياً من متجرك؟`)) return
    try {
      await db.deleteShared('products', p.id)
      notify('تم حذف المنتج', 'info')
    } catch (e) {
      notify('تعذّر حذف المنتج', 'error')
    }
  }
  async function deleteStore() {
    if (!store?.id || !user?.id || deletingStore) return
    const isOwner =
      !store.ownerId ||
      String(store.ownerId) === String(user.id) ||
      String(store._createdBy || '') === String(user.id)
    if (!isOwner) {
      notify('لا تملك صلاحية مسح هذا المتجر', 'error')
      return
    }
  if (!window.confirm(`مسح متجر «${store?.name}» وجميع منتجاته نهائياً؟ لا يمكن التراجع عن هذا الإجراء.`)) return

    setDeletingStore(true)
    try {
      const linkedProducts = await db.selectShared('products', { storeId: store.id })
      for (const prod of linkedProducts || []) {
        if (prod?.id) {
          await db.deleteShared('products', prod.id)
        }
      }
      await db.deleteShared('stores', store.id)
      setStore(null)
      setSettingsOpen(false)
      if (typeof saveProfile === 'function' && profile?.role === 'merchant') {
        try { await saveProfile({ role: 'user' }) } catch {}
      }
      notify('تم مسح المتجر ومنتجاته بنجاح', 'info')
    } catch (e) {
      notify('تعذّر مسح المتجر — حاول مرة أخرى', 'error')
    } finally {
      setDeletingStore(false)
    }
  }
  async function toggleAvailable(p) {
    try {
      await db.updateShared('products', p.id, { available: !p.available })
    } catch (e) {
      notify('تعذّر تحديث حالة المنتج', 'error')
    }
  }
  async function updateOrder(o, status) {
    try {
      await db.updateShared('orders', o.id, { status })
      notify('تم تحديث حالة الطلب')
    } catch (e) {
      notify('تعذّر تحديث الطلب', 'error')
    }
  }
  const storeForm = (
    <div className="space-y-3">
      <label className="flex items-center gap-3 rounded-2xl border border-dashed border-primary/40 bg-primary/5 p-3 cursor-pointer">
        <span className="w-14 h-14 rounded-xl overflow-hidden bg-white flex items-center justify-center text-primary">
          {logo ? <img src={logo} alt="" className="w-full h-full object-cover" /> : <ImagePlus size={20} />}
        </span>
        <span className="text-[12px] font-extrabold text-primary">{logoUploading ? 'جارٍ رفع الشعار…' : logo ? 'تغيير شعار المتجر' : 'ارفع شعار المتجر'}</span>
        <input type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; uploadLogo(f) }} />
      </label>
      <Field label="اسم المتجر" required>
        <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="مثال: متجر الأمانة" />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="نوع النشاط">
          <Select value={category} onChange={(e) => setCategory(e.target.value)}>
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </Select>
        </Field>
        <Field label="رقم التواصل">
          <Input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" placeholder="7xxxxxxxx" />
        </Field>
        <Field label="المحافظة" required>
          <Select value={gov} onChange={(e) => setGov(e.target.value)}>
            <option value="">اختر</option>
            {GOVERNORATES.map((g) => (
              <option key={g.name} value={g.name}>{g.name}</option>
            ))}
          </Select>
        </Field>
        <Field label="المدينة / المديرية">
          <Input value={district} onChange={(e) => setDistrict(e.target.value)} />
        </Field>
        <Field label="تكلفة التوصيل (ريال)">
          <Input value={deliveryFee} onChange={(e) => setDeliveryFee(e.target.value)} inputMode="numeric" />
        </Field>
        <Field label="مدة التوصيل">
          <Input value={deliveryTime} onChange={(e) => setDeliveryTime(e.target.value)} placeholder="1-2 يوم" />
        </Field>
      </div>
      <Field label="وصف المتجر">
        <Textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="ماذا تبيع؟ وما يميز متجرك؟" />
      </Field>
    </div>
  )

  if (!store)
    return (
      <div className="min-h-full bg-[#F7F5F2] pb-8">
        <AppHeader />
        <div className="max-w-2xl mx-auto w-full px-4 md:px-6 pt-4">
          <div className="rounded-3xl bg-[#172B3A] text-white p-5 relative overflow-hidden">
            <div className="absolute -left-8 -bottom-10 w-32 h-32 rounded-full bg-primary/30 blur-2xl" />
            <div className="relative">
              <div className="flex items-center gap-2 text-[11px] font-extrabold text-primary"><StoreIcon size={14} /> لوحة التاجر</div>
              <h1 className="mt-1.5 text-xl font-extrabold">افتح متجرك على خِدمتي</h1>
              <p className="text-[12px] text-white/60 mt-1 leading-relaxed max-w-md">
                أضف منتجاتك بأسعارك، واستقبل الطلبات من عملاء محافظتك، وتابع مبيعاتك وفواتيرك من مكان واحد.
              </p>
            </div>
          </div>
          <div className="mt-3 bg-white rounded-3xl soft-shadow p-4">{storeForm}</div>
          <Btn full size="lg" className="mt-3" disabled={busy} onClick={createStore}>إنشاء المتجر</Btn>
          <p className="text-[10.5px] text-secondary/40 text-center mt-2">يمكنك تعديل كل البيانات لاحقاً من إعدادات المتجر.</p>
        </div>
      </div>
    )

  return (
    <div className="min-h-full bg-[#F7F5F2] pb-8">
      <AppHeader />
      <div className="max-w-4xl mx-auto w-full px-4 md:px-6 pt-4">
        <div className="bg-white rounded-3xl soft-shadow p-4 flex items-center gap-3">
          <ImgBox src={store?.logo} alt={store?.name} className="w-14 h-14 shrink-0" fallbackIcon={StoreIcon} />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-[15px] font-extrabold truncate">{store?.name}</h1>
              {store?.verified ? <Badge color="#15803D" bg="#DCFCE7">موثّق</Badge> : <Badge color="#B45309" bg="#FEF3C7">قيد التوثيق</Badge>}
            </div>
            <p className="text-[11.5px] text-secondary/45 mt-0.5">{categoryName(store?.category)} • {store?.district ? `${store?.district} - ` : ''}{store?.governorate}</p>
          </div>
          <button
            onClick={() => setSettingsOpen(true)}
            className="w-9 h-9 rounded-xl bg-[#F7F5F2] flex items-center justify-center text-secondary/60"
          >
            <Settings size={17} />
          </button>
        </div>

        <div className="mt-3 bg-white rounded-2xl p-1 flex soft-shadow overflow-x-auto no-scrollbar">
          {[
            { id: 'overview', label: 'نظرة عامة', icon: TrendingUp },
            { id: 'products', label: 'المنتجات', icon: Package },
            { id: 'orders', label: 'الطلبات', icon: ReceiptText },
          ].map((t) => {
            const Icon = t.icon
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`flex-1 min-w-[104px] flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-[12px] font-extrabold transition ${
                  tab === t.id ? 'bg-primary text-white' : 'text-secondary/55'
                }`}
              >
                <Icon size={14} /> {t.label}
              </button>
            )
          })}
        </div>

        {tab === 'overview' ? (
          <div className="mt-3 space-y-3">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
              {[
                { label: 'طلبات جديدة', value: stats.pending, icon: ShoppingBag, color: '#B45309' },
                { label: 'قيد التنفيذ', value: stats.active, icon: ReceiptText, color: '#1D4ED8' },
                { label: 'طلبات مكتملة', value: stats.done, icon: Check, color: '#15803D' },
                { label: 'ملغية', value: stats.cancelled, icon: X, color: '#B91C1C' },
              ].map((s) => {
                const Icon = s.icon
                return (
                  <div key={s.label} className="bg-white rounded-2xl soft-shadow p-3">
                    <Icon size={16} style={{ color: s.color }} />
                    <div className="text-[19px] font-extrabold mt-1">{fmt(s.value)}</div>
                    <div className="text-[10.5px] text-secondary/45">{s.label}</div>
                  </div>
                )
              })}
            </div>
            <div className="bg-white rounded-3xl soft-shadow p-4 flex items-center gap-3">
              <span className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center"><Wallet size={22} /></span>
              <div>
                <div className="text-[11px] text-secondary/45">إجمالي المبيعات المكتملة</div>
                <div className="text-lg font-extrabold text-secondary">{money(stats.revenue)}</div>
              </div>
            </div>
            <div className="bg-white rounded-3xl soft-shadow p-4">
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-[13.5px] font-extrabold">أحدث الطلبات</h2>
                <button onClick={() => setTab('orders')} className="text-[11.5px] font-extrabold text-primary">عرض الكل</button>
              </div>
              {myOrders.slice(0, 4).length ? (
                myOrders.slice(0, 4).map((o) => {
                  const st = statusInfo(o.status)
                  return (
                    <button key={o.id} onClick={() => navigate(`/order/${o.id}`)} className="w-full text-right flex items-center justify-between py-2 border-b border-black/5 last:border-0">
                      <span>
                        <span className="block text-[12px] font-extrabold">{o.orderNo}</span>
                        <span className="block text-[10.5px] text-secondary/45">{o.customerName} • {shortDate(o.createdAt)}</span>
                      </span>
                      <span className="text-[10.5px] font-extrabold rounded-full px-2 py-0.5" style={{ color: st.color, background: st.bg }}>{st.label}</span>
                    </button>
                  )
                })
              ) : (
                <p className="text-[11.5px] text-secondary/40 py-4 text-center">لا توجد طلبات بعد — أضف منتجاتك ليبدأ العملاء بالشراء.</p>
              )}
            </div>
          </div>
        ) : null}

        {tab === 'products' ? (
          <div className="mt-3">
            <Btn full icon={Plus} onClick={() => openProductForm(null)}>إضافة منتج جديد</Btn>
            <div className="mt-3 space-y-2">
              {myProducts.length ? (
                myProducts.map((p) => (
                  <div key={p.id} className="bg-white rounded-2xl soft-shadow p-3 flex items-center gap-3">
                    <ImgBox src={p.image} alt={p.name} className="w-14 h-14 shrink-0" rounded="rounded-xl" fallbackIcon={Package} />
                    <div className="flex-1 min-w-0">
                      <div className="text-[12.5px] font-extrabold truncate">{p.name}</div>
                      <div className="text-[11px] text-secondary/50 mt-0.5">{money(p.price)} • المخزون {fmt(p.stock)} {p.unit || ''}</div>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge color={p.available && Number(p.stock) > 0 ? '#15803D' : '#B91C1C'} bg={p.available && Number(p.stock) > 0 ? '#DCFCE7' : '#FEE2E2'}>
                          {p.available && Number(p.stock) > 0 ? 'متوفر' : 'غير متوفر'}
                        </Badge>
                        <button onClick={() => toggleAvailable(p)} className="text-[10.5px] font-extrabold text-primary">
                          {p.available ? 'إيقاف البيع' : 'تفعيل البيع'}
                        </button>
                      </div>
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <button onClick={() => openProductForm(p)} className="w-8 h-8 rounded-lg bg-[#F7F5F2] flex items-center justify-center text-secondary/60"><Pencil size={14} /></button>
                      <button onClick={() => deleteProduct(p)} className="w-8 h-8 rounded-lg bg-red-50 flex items-center justify-center text-red-500"><Trash2 size={14} /></button>
                    </div>
                  </div>
                ))
              ) : (
                <EmptyState icon={Package} title="لا توجد منتجات" body="أضف أول منتج ليظهر لعملائك في البحث وفي صفحة متجرك." />
              )}
            </div>
          </div>
        ) : null}

        {tab === 'orders' ? (
          <div className="mt-3 space-y-2">
            {myOrders.length ? (
              myOrders.map((o) => {
                const st = statusInfo(o.status)
                return (
                  <div key={o.id} className="bg-white rounded-2xl soft-shadow p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <button onClick={() => navigate(`/order/${o.id}`)} className="text-[12.5px] font-extrabold">{o.orderNo}</button>
                      <span className="text-[10.5px] font-extrabold rounded-full px-2 py-0.5" style={{ color: st.color, background: st.bg }}>{st.label}</span>
                    </div>
                    <p className="text-[11px] text-secondary/50 mt-1">{o.customerName} • {o.customerPhone}</p>
                    <p className="text-[11px] text-secondary/50">{o.address?.governorate} - {o.address?.district} • {o.address?.street}</p>
                    <div className="mt-2 flex items-center justify-between">
                      <span className="text-[13px] font-extrabold text-primary">{money(o.total)}</span>
                      <div className="flex gap-1.5">
                        {o.status === 'pending' ? (
                          <>
                            <Btn size="sm" onClick={() => updateOrder(o, 'accepted')}>قبول</Btn>
                            <Btn size="sm" variant="danger" onClick={() => updateOrder(o, 'rejected')}>رفض</Btn>
                          </>
                        ) : null}
                        {o.status === 'accepted' ? <Btn size="sm" variant="soft" onClick={() => updateOrder(o, 'preparing')}>تجهيز</Btn> : null}
                        {o.status === 'preparing' ? <Btn size="sm" variant="soft" onClick={() => updateOrder(o, 'ready')}>جاهز</Btn> : null}
                        {o.status === 'ready' ? <Btn size="sm" variant="soft" onClick={() => updateOrder(o, 'delivering')}>خرج للتوصيل</Btn> : null}
                        {o.status === 'delivering' ? <Btn size="sm" onClick={() => updateOrder(o, 'delivered')}>تم التسليم</Btn> : null}
                        <Btn size="sm" variant="outline" onClick={() => navigate(`/order/${o.id}`)}>تفاصيل</Btn>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault()
                      e.stopPropagation()
                      hideOrderForMerchantOnly(o)
                    }}
                    className="text-xs font-extrabold text-red-600 bg-red-50 px-3 py-1.5 rounded-xl"
                  >
                    مسح
                  </button>
                      </div>
                    </div>
                  </div>
                )
              })
            ) : (
              <EmptyState icon={ReceiptText} title="لا توجد طلبات" body="ستظهر هنا كل الطلبات التي يرسلها العملاء إلى متجرك." />
            )}
          </div>
        ) : null}
      </div>

      <Sheet open={settingsOpen} onClose={() => setSettingsOpen(false)} title="إعدادات المتجر" footer={<Btn full disabled={busy || deletingStore} onClick={saveStoreSettings}>حفظ التغييرات</Btn>}>
        {storeForm}
        {store ? (
          <div className="mt-5 pt-4 border-t border-black/10">
          <div className="bg-[#F8F9FA] rounded-2xl p-3.5 space-y-2.5 border border-black/5">
            <div className="flex items-center justify-between gap-2">
              <div>
          <div className="bg-[#F8F9FA] rounded-2xl p-3.5 space-y-2.5 border border-black/5">
            <div className="flex items-center justify-between gap-2">
              <div>
          <div className="bg-[#F8F9FA] rounded-2xl p-3.5 space-y-2.5 border border-black/5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-[12.5px] font-extrabold text-secondary">موقع المتجر على الخريطة</div>
                <div className="text-[11px] text-secondary/50">
                  {form.locationEnabled !== false
                    ? (typeof form.lat === 'number' && typeof form.lng === 'number'
                        ? 'مفعّل (' + form.lat + ', ' + form.lng + ')'
                        : 'مفعّل — لم يتم التقاط إحداثيات بعد')
                    : 'متوقف — لن يظهر زر خرائط جوجل للعملاء'}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  const next = !(form.locationEnabled !== false)
                  setForm((prev) => ({
                    ...prev,
                    locationEnabled: next,
                    lat: next ? prev.lat : null,
                    // سيتم مسح coords عند الضغط على زر الإيقاف إن أردت
                    lng: next ? prev.lng : null,
                  }))
                  if (!next && typeof setCoords === 'function') setCoords(null);
                  setLocMsg(next ? 'تم تفعيل خيار الموقع' : 'تم إيقاف خيار الموقع')
                }}
                className={
                  form.locationEnabled !== false
                    ? 'px-3 py-1.5 rounded-xl text-[11.5px] font-extrabold bg-emerald-600 text-white'
                    : 'px-3 py-1.5 rounded-xl text-[11.5px] font-extrabold bg-secondary/15 text-secondary'
                }
              >
                {form.locationEnabled !== false ? 'مفعّل (إيقاف)' : 'متوقف (تفعيل)'}
              </button>
            </div>

            {form.locationEnabled !== false ? (
              <div className="flex items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={captureStoreLocation}
                  disabled={locLoading}
                  className="bg-primary/10 text-primary rounded-xl px-3 py-2 text-[11.5px] font-extrabold"
                >
                  {locLoading ? 'جارٍ الالتقاط...' : 'تحديد موقعي الآن'}
                </button>
                {typeof form.lat === 'number' && typeof form.lng === 'number' ? (
                  <button
                    type="button"
                    onClick={() => {
                      setForm((prev) => ({ ...prev, lat: null, lng: null }))
                      if (typeof setCoords === 'function') setCoords(null);
                      setLocMsg('تم مسح الإحداثيات المحفوظة')
                    }}
                    className="text-[11px] font-bold text-red-600 px-2 py-1"
                  >
                    مسح الإحداثيات
                  </button>
                ) : null}
              </div>
            ) : null}

            {locMsg ? <div className="text-[11px] font-bold text-primary">{locMsg}</div> : null}
          </div>

            <button
              type="button"
              onClick={deleteStore}
              disabled={busy || deletingStore}
              className="w-full rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-[12.5px] font-extrabold text-red-700 disabled:opacity-50"
            >
              {deletingStore ? 'جارٍ مسح المتجر…' : 'مسح المتجر نهائياً'}
            </button>
          </div>
          </div>
          </div>
          </div>
          </div>
          </div>
          </div>
        ) : null}
      </Sheet>

      <Sheet
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'تعديل المنتج' : 'منتج جديد'}
        footer={<Btn full disabled={busy || pUploading} onClick={saveProduct}>{editing ? 'حفظ التعديلات' : 'إضافة المنتج'}</Btn>}
      >
        <div className="space-y-3">
          <label className="flex items-center gap-3 rounded-2xl border border-dashed border-primary/40 bg-primary/5 p-3 cursor-pointer">
            <span className="w-14 h-14 rounded-xl overflow-hidden bg-white flex items-center justify-center text-primary">
              {pImage ? <img src={pImage} alt="" className="w-full h-full object-cover" /> : <ImagePlus size={20} />}
            </span>
            <span className="text-[12px] font-extrabold text-primary">{pUploading ? 'جارٍ الرفع…' : pImage ? 'تغيير صورة المنتج' : 'ارفع صورة المنتج'}</span>
            <input type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; uploadProductImage(f) }} />
          </label>
          <Field label="اسم المنتج" required>
            <Input value={pName} onChange={(e) => setPName(e.target.value)} placeholder="مثال: أرز يمني فاخر" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="القسم">
              <Select value={pCategory} onChange={(e) => setPCategory(e.target.value)}>
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </Select>
            </Field>
            <Field label="الوحدة">
              <Input value={pUnit} onChange={(e) => setPUnit(e.target.value)} placeholder="كيلو / قطعة / كرتون" />
            </Field>
            <Field label="السعر (ريال)" required>
              <Input value={pPrice} onChange={(e) => setPPrice(e.target.value)} inputMode="numeric" />
            </Field>
            <Field label="السعر قبل الخصم">
              <Input value={pOldPrice} onChange={(e) => setPOldPrice(e.target.value)} inputMode="numeric" placeholder="اختياري" />
            </Field>
            <Field label="الكمية المتوفرة">
              <Input value={pStock} onChange={(e) => setPStock(e.target.value)} inputMode="numeric" />
            </Field>
          </div>
          <Field label="الوصف">
            <Textarea value={pDesc} onChange={(e) => setPDesc(e.target.value)} placeholder="المواصفات، الوزن، الجودة…" />
          </Field>
        </div>
      </Sheet>
    </div>
  )
}
