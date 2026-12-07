import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronLeft, MapPin, Banknote, Landmark, ShieldCheck, LogIn, Smartphone, Copy, Check, Wallet } from 'lucide-react'
import { db } from '../lib/db'
import { auth } from '../lib/auth'
import { useLiveShared } from '../lib/useLive'
import { useApp } from '../context/AppContext'
import { Btn, Field, Input, Select, Textarea, Spinner, EmptyState, Badge } from '../components/ui'
import { GOVERNORATES, districtsOf } from '../data/yemen'
import { PAYMENT_METHODS } from '../data/catalog'
import { money, orderNumber, invoiceNumber, copyText } from '../api'

const PAY_ICONS = { Banknote, Landmark }

export default function Checkout() {
  const navigate = useNavigate()
  const { cart, cartTotal, clearCart, user, profile, city, saveProfile, notify } = useApp()

  const [name, setName] = useState(profile?.name || user?.displayName || '')
  const [phone, setPhone] = useState(profile?.phone || '')
  const [gov, setGov] = useState(profile?.governorate || city?.governorate || '')
  const [district, setDistrict] = useState(profile?.district || city?.district || '')
  const [street, setStreet] = useState(profile?.street || '')
  const [landmark, setLandmark] = useState('')
  const [notes, setNotes] = useState('')
  const [method, setMethod] = useState('cod')
  const [accountId, setAccountId] = useState('')
  const [copiedId, setCopiedId] = useState('')
  const [placing, setPlacing] = useState(false)

  // حسابات الاستلام التي أضافها مالك التطبيق — يراها كل الزبائن
  const { data: accountRows } = useLiveShared('payment_accounts', { order: 'createdAt' })
  const accounts = useMemo(() => (accountRows || []).filter((a) => a.active !== false && a.accountNumber), [accountRows])
  const chosenAccount = useMemo(() => accounts.find((a) => a.id === accountId) || null, [accounts, accountId])
  const transferAvailable = accounts.length > 0

  const groups = useMemo(() => {
    const map = new Map()
    cart.forEach((item) => {
      if (!map.has(item.storeId)) map.set(item.storeId, { storeId: item.storeId, storeName: item.storeName, deliveryFee: Number(item.deliveryFee) || 0, items: [] })
      map.get(item.storeId).items.push(item)
    })
    return [...map.values()]
  }, [cart])

  const deliveryTotal = groups.reduce((a, g) => a + g.deliveryFee, 0)
  const grand = cartTotal + deliveryTotal
  const valid =
    name.trim() &&
    phone.trim().length >= 9 &&
    gov &&
    district.trim() &&
    street.trim() &&
    (method !== 'transfer' || Boolean(chosenAccount))

  if (!user)
    return (
      <div className="min-h-full bg-white">
        <div className="max-w-md mx-auto">
          <div className="px-4 pt-[calc(env(safe-area-inset-top,0px)+1rem)]">
            <button onClick={() => navigate(-1)} className="inline-flex items-center gap-1 text-[12.5px] font-bold text-secondary/60">
              <ChevronLeft size={16} className="rotate-180" /> رجوع
            </button>
          </div>
          <EmptyState
            icon={LogIn}
            title="سجّل الدخول لإتمام الطلب"
            body="نحتاج حساباً لحفظ طلبك وعنوانك ومتابعة حالة التوصيل والفاتورة."
            action={
              <Btn onClick={() => auth.signIn()} icon={LogIn}>
                تسجيل الدخول
              </Btn>
            }
          />
        </div>
      </div>
    )

  if (!cart.length)
    return (
      <div className="min-h-full bg-white">
        <EmptyState icon={MapPin} title="لا يوجد شيء لإتمامه" body="سلتك فارغة حالياً." action={<Btn onClick={() => navigate('/home')}>تصفّح المنتجات</Btn>} />
      </div>
    )

  async function placeOrder() {
    if (!valid || placing) return
    setPlacing(true)
    try {
      // بيانات مجموعة كل متجر (لصلاحيات قراءة الطلب من التاجر)
      const ids = groups.map((g) => g.storeId)
      const storeRows = await db.selectShared('stores', { id: { in: ids } })
      const storeMap = new Map(storeRows.map((s) => [s.id, s]))

      const created = []
      for (const g of groups) {
        const store = storeMap.get(g.storeId) || {}
        const subtotal = g.items.reduce((a, i) => a + i.price * i.qty, 0)
        const payload = {
          orderNo: orderNumber(),
          invoiceNo: invoiceNumber(),
          customerId: user.id,
          customerName: name.trim(),
          customerPhone: phone.trim(),
          storeId: g.storeId,
          storeName: g.storeName || store.name || '',
          storeOwnerId: store.ownerId || '',
          items: g.items.map((i) => ({ id: i.id, name: i.name, price: i.price, qty: i.qty, unit: i.unit || '' })),
          subtotal,
          deliveryFee: g.deliveryFee,
          total: subtotal + g.deliveryFee,
          status: 'pending',
          payment: {
            method,
            status: 'unpaid',
            proofUrl: null,
            accountId: method === 'transfer' ? chosenAccount?.id || '' : '',
            accountLabel: method === 'transfer' ? chosenAccount?.label || '' : '',
            accountNumber: method === 'transfer' ? chosenAccount?.accountNumber || '' : '',
            beneficiary: method === 'transfer' ? chosenAccount?.beneficiary || '' : '',
          },
          address: { governorate: gov, district: district.trim(), street: street.trim(), landmark: landmark.trim(), notes: notes.trim() },
        }
        const row = await db.insertShared('orders', payload, undefined, {
          groupId: store.groupId || 'key:khidmati-stores',
          visibleTo: 'creator-and-admin',
        })
        created.push(row)
        // تحديث المخزون والمبيعات
        for (const i of g.items) {
          try {
            await db.incrementShared('products', i.id, 'sold', i.qty)
            await db.incrementShared('products', i.id, 'stock', -i.qty)
          } catch {
            /* لا نوقف الطلب بسبب تحديث العداد */
          }
        }
      }

      try {
        await saveProfile({
          name: name.trim(),
          phone: phone.trim(),
          governorate: gov,
          district: district.trim(),
          street: street.trim(),
        })
      } catch {
        /* تجاهل */
      }

      clearCart()
      notify('تم إرسال طلبك إلى التاجر')
      navigate(created.length === 1 ? `/order/${created[0].id}` : '/orders', { replace: true })
    } catch (e) {
      notify('تعذّر إرسال الطلب، حاول مرة أخرى', 'error')
    } finally {
      setPlacing(false)
    }
  }

  return (
    <div className="min-h-full bg-[#F7F5F2] pb-32">
      <div className="bg-white border-b border-black/5 pt-[env(safe-area-inset-top,0px)]">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center gap-2">
          <button onClick={() => navigate(-1)} className="w-9 h-9 rounded-full bg-[#F7F5F2] flex items-center justify-center">
            <ChevronLeft size={17} className="rotate-180" />
          </button>
          <h1 className="text-[16px] font-extrabold">تأكيد الطلب</h1>
        </div>
      </div>

      <div className="max-w-3xl mx-auto w-full px-4 md:px-6 pt-4 space-y-3">
        <div className="bg-white rounded-3xl soft-shadow p-4 space-y-3">
          <h2 className="text-[14px] font-extrabold flex items-center gap-2">
            <MapPin size={16} className="text-primary" /> بيانات التوصيل
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="الاسم الكامل" required>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="الاسم كما سيظهر للتاجر" />
            </Field>
            <Field label="رقم الهاتف" required hint="للتواصل عند التوصيل">
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="7xxxxxxxx" inputMode="tel" />
            </Field>
            <Field label="المحافظة" required>
              <Select value={gov} onChange={(e) => { setGov(e.target.value); setDistrict('') }}>
                <option value="">اختر المحافظة</option>
                {GOVERNORATES.map((g) => (
                  <option key={g.name} value={g.name}>{g.name}</option>
                ))}
              </Select>
            </Field>
            <Field label="المدينة / المديرية" required>
              <Input value={district} onChange={(e) => setDistrict(e.target.value)} placeholder="اكتب المدينة أو المديرية" list="districts" />
              <datalist id="districts">
                {districtsOf(gov).map((d) => (
                  <option key={d} value={d} />
                ))}
              </datalist>
            </Field>
          </div>
          <Field label="الشارع / أقرب معلم" required hint="مثال: شارع حدة، مقابل مسجد النور">
            <Input value={street} onChange={(e) => setStreet(e.target.value)} placeholder="الشارع أو أقرب معلم معروف" />
          </Field>
          <Field label="علامة مميزة (اختياري)">
            <Input value={landmark} onChange={(e) => setLandmark(e.target.value)} placeholder="مثال: بجوار صيدلية الشفاء" />
          </Field>
          <Field label="ملاحظات للطلب (اختياري)">
            <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="أي تفاصيل إضافية للتاجر أو المندوب" />
          </Field>
        </div>

        <div className="bg-white rounded-3xl soft-shadow p-4">
          <h2 className="text-[14px] font-extrabold mb-3">طريقة الدفع</h2>
          <div className="space-y-2">
            {PAYMENT_METHODS.map((m) => {
              const Icon = PAY_ICONS[m.icon] || Banknote
              const active = method === m.id
              return (
                <button
                  key={m.id}
                  onClick={() => {
                    if (m.id === 'transfer' && !transferAvailable) return
                    setMethod(m.id)
                  }}
                  className={`w-full text-right rounded-2xl border p-3 flex items-center gap-3 transition ${m.id === 'transfer' && !transferAvailable ? 'opacity-45' : ''} ${
                    active ? 'border-primary bg-primary/5' : 'border-black/10 bg-white'
                  }`}
                >
                  <span className={`w-10 h-10 rounded-xl flex items-center justify-center ${active ? 'bg-primary text-white' : 'bg-[#F7F5F2] text-secondary/50'}`}>
                    <Icon size={18} />
                  </span>
                  <span className="flex-1">
                    <span className="block text-[12.5px] font-extrabold">{m.name}</span>
                    <span className="block text-[11px] text-secondary/50 mt-0.5">{m.note}</span>
                  </span>
                  <span className={`w-4 h-4 rounded-full border-2 ${active ? 'border-primary bg-primary' : 'border-black/20'}`} />
                </button>
              )
            })}
          </div>
          {method === 'transfer' ? (
            <div className="mt-3">
              {transferAvailable ? (
                <>
                  <p className="text-[11.5px] font-extrabold text-secondary/70 mb-2">اختر الحساب الذي ستُحوّل إليه:</p>
                  <div className="space-y-2">
                    {accounts.map((a) => {
                      const picked = accountId === a.id
                      const Icon = a.kind === 'bank' ? Landmark : Smartphone
                      const copied = copiedId === a.id
                      return (
                        <div
                          key={a.id}
                          className={`rounded-2xl border p-3 transition ${picked ? 'border-primary bg-primary/[0.06]' : 'border-black/10 bg-white'}`}
                        >
                          <button onClick={() => setAccountId(a.id)} className="w-full flex items-center gap-3 text-right">
                            <span className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${picked ? 'kh-grad-primary text-white' : 'bg-[#F7F5F2] text-secondary/50'}`}>
                              <Icon size={16} />
                            </span>
                            <span className="flex-1 min-w-0">
                              <span className="block text-[12.5px] font-extrabold truncate">{a.label || 'حساب'}</span>
                              <span dir="ltr" className="block text-[13px] font-extrabold text-secondary/70 tracking-wide text-right">{a.accountNumber}</span>
                              {a.beneficiary ? <span className="block text-[10.5px] text-secondary/45">باسم: {a.beneficiary}</span> : null}
                            </span>
                            <span className={`w-4 h-4 rounded-full border-2 shrink-0 ${picked ? 'border-primary bg-primary' : 'border-black/20'}`} />
                          </button>
                          <div className="mt-2 flex items-center justify-between gap-2">
                            <button
                              onClick={async () => {
                                const ok = await copyText(a.accountNumber)
                                if (ok) setCopiedId(a.id)
                                setTimeout(() => setCopiedId(''), 1800)
                              }}
                              className="inline-flex items-center gap-1 rounded-full bg-white border border-black/10 px-2.5 py-1 text-[10.5px] font-extrabold text-secondary/70"
                            >
                              {copied ? <Check size={12} className="text-emerald-600" /> : <Copy size={12} className="text-primary" />}
                              {copied ? 'تم النسخ' : 'نسخ الرقم'}
                            </button>
                            {a.note ? <span className="text-[10px] text-secondary/40 truncate">{a.note}</span> : null}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                  <p className="mt-2 text-[10.5px] text-secondary/45 leading-relaxed bg-white rounded-xl p-2.5 border border-black/5">
                    حوّل المبلغ ثم أرفق صورة إثبات التحويل من صفحة الطلب. يبقى الطلب «بانتظار تأكيد الدفع» حتى يتحقق التاجر من وصول المبلغ.
                  </p>
                </>
              ) : (
                <div className="rounded-2xl bg-[#FFF5ED] border border-primary/20 p-3 flex items-start gap-2">
                  <Wallet size={15} className="text-primary shrink-0 mt-0.5" />
                  <p className="text-[11px] text-secondary/60 leading-relaxed">
                    لم تُضف أي حسابات تحويل بعد، لذلك الدفع بالتحويل غير متاح حالياً. اختر «الدفع عند الاستلام» أو تواصل مع
                    المتجر.
                  </p>
                </div>
              )}
            </div>
          ) : null}
        </div>

        <div className="bg-white rounded-3xl soft-shadow p-4">
          <h2 className="text-[14px] font-extrabold mb-3">ملخص الطلب</h2>
          <div className="space-y-3">
            {groups.map((g) => (
              <div key={g.storeId} className="rounded-2xl bg-[#F8F9FA] p-3">
                <div className="text-[12px] font-extrabold mb-1.5">{g.storeName}</div>
                {g.items.map((i) => (
                  <div key={i.id} className="flex items-center justify-between text-[11.5px] text-secondary/60 py-0.5">
                    <span className="truncate">{i.name} × {i.qty}</span>
                    <span className="font-bold text-secondary">{money(i.price * i.qty)}</span>
                  </div>
                ))}
                <div className="flex items-center justify-between text-[11px] text-secondary/45 mt-1 pt-1 border-t border-black/5">
                  <span>التوصيل</span>
                  <span>{g.deliveryFee ? money(g.deliveryFee) : 'مجاني'}</span>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-3 flex items-center justify-between">
            <span className="text-[13px] font-extrabold">المبلغ النهائي</span>
            <span className="text-lg font-extrabold text-primary">{money(grand)}</span>
          </div>
          <p className="mt-2 text-[10.5px] text-secondary/40 flex items-center gap-1">
            <ShieldCheck size={12} className="text-emerald-600" /> كل التكاليف معروضة قبل التأكيد — لا رسوم مخفية.
          </p>
        </div>

        {placing ? <Spinner label="جارٍ إرسال الطلب…" /> : null}
      </div>

      <div className="fixed bottom-0 left-0 right-0 z-30 bg-white border-t border-black/5 px-4 py-3 pb-[calc(env(safe-area-inset-bottom,0px)+0.75rem)]">
        <div className="max-w-3xl mx-auto">
          <Btn full size="lg" disabled={!valid || placing} onClick={placeOrder}>
            {placing ? 'جارٍ الإرسال…' : `تأكيد الطلب • ${money(grand)}`}
          </Btn>
          {!valid ? (
            <p className="text-center text-[10.5px] text-secondary/40 mt-1.5">
              {method === 'transfer' && !chosenAccount ? 'اختر حساب التحويل لإتمام الطلب' : 'أكمل الاسم والهاتف والعنوان للمتابعة'}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  )
}
