import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ShieldCheck,
  Store as StoreIcon,
  Package,
  ReceiptText,
  BadgeCheck,
  Ban,
  ShoppingBag,
  Wallet,
  Plus,
  Copy,
  Pencil,
  Power,
  Landmark,
  Smartphone,
  Info,
} from 'lucide-react'
import AppHeader from '../components/AppHeader'
import { Btn, EmptyState, Spinner, Badge, Sheet, Field, Input, Select, Textarea } from '../components/ui'
import { ImgBox } from '../components/cards'
import { useApp } from '../context/AppContext'
import { useLiveShared } from '../lib/useLive'
import { db } from '../lib/db'
import {
  money,
  fmt,
  shortDate,
  addPaymentAccount,
  updatePaymentAccount,
  copyText,
} from '../api'
import { statusInfo, categoryName } from '../data/catalog'

const KIND_LABEL = { wallet: 'محفظة إلكترونية', bank: 'حساب بنكي', other: 'أخرى' }

const EMPTY_FORM = { label: '', kind: 'wallet', accountNumber: '', beneficiary: '', note: '' }

export default function AdminPage() {
  const navigate = useNavigate()
  const { isOwner, notify } = useApp()
  const [tab, setTab] = useState('stores')
  const { data: stores, loading: loadingStores } = useLiveShared('stores', { order: '-createdAt' })
  const { data: products } = useLiveShared('products', { order: '-createdAt' })
  const { data: orders } = useLiveShared('orders', { order: '-createdAt' })
  const { data: accounts, loading: loadingAccounts } = useLiveShared('payment_accounts', { order: 'createdAt' })

  const [sheetOpen, setSheetOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)

  const stats = useMemo(() => {
    const delivered = (orders || []).filter((o) => o.status === 'delivered')
    return {
      stores: (stores || []).length,
      products: (products || []).length,
      orders: (orders || []).length,
      revenue: delivered.reduce((a, o) => a + (Number(o.total) || 0), 0),
    }
  }, [stores, products, orders])

  if (!isOwner)
    return (
      <div className="min-h-full bg-[#F7F5F2]">
        <AppHeader />
        <div className="max-w-md mx-auto">
          <EmptyState
            icon={ShieldCheck}
            title="لوحة الإدارة"
            body="هذه الصفحة مخصّصة لمالك التطبيق فقط."
            action={<Btn onClick={() => navigate('/home')}>الرئيسية</Btn>}
          />
        </div>
      </div>
    )

  async function setStoreField(store, patch) {
    try {
      await db.updateShared('stores', store.id, patch)
      notify('تم التحديث')
    } catch (e) {
      notify('تعذّر التحديث', 'error')
    }
  }

  function openAdd() {
    setEditing(null)
    setForm(EMPTY_FORM)
    setSheetOpen(true)
  }

  function openEdit(acc) {
    setEditing(acc)
    setForm({
      label: acc.label || '',
      kind: acc.kind || 'wallet',
      accountNumber: acc.accountNumber || '',
      beneficiary: acc.beneficiary || '',
      note: acc.note || '',
    })
    setSheetOpen(true)
  }

  async function saveAccount() {
    if (saving) return
    if (!form.label.trim() || !form.accountNumber.trim()) {
      notify('اكتب اسم الحساب ورقمه', 'error')
      return
    }
    setSaving(true)
    try {
      if (editing) {
        await updatePaymentAccount(editing.id, {
          label: form.label.trim(),
          kind: form.kind,
          accountNumber: form.accountNumber.trim(),
          beneficiary: form.beneficiary.trim(),
          note: form.note.trim(),
        })
        notify('تم تحديث الحساب')
      } else {
        await addPaymentAccount(form)
        notify('تمت إضافة الحساب — سيظهر لكل عميل يختار التحويل')
      }
      setSheetOpen(false)
      setForm(EMPTY_FORM)
      setEditing(null)
    } catch (e) {
      notify('تعذّر حفظ الحساب، حاول مرة أخرى', 'error')
    } finally {
      setSaving(false)
    }
  }

  async function toggleAccount(acc) {
    try {
      await updatePaymentAccount(acc.id, { active: acc.active === false })
      notify(acc.active === false ? 'تم تفعيل الحساب' : 'تم إيقاف الحساب — لن يظهر للعملاء')
    } catch (e) {
      notify('تعذّر التحديث', 'error')
    }
  }

  async function copyNumber(acc) {
    const ok = await copyText(acc.accountNumber || '')
    notify(ok ? 'تم نسخ رقم الحساب' : 'تعذّر النسخ، حدّد الرقم يدوياً', ok ? 'success' : 'error')
  }

  const tabs = [
    { id: 'stores', label: 'المتاجر' },
    { id: 'orders', label: 'الطلبات' },
    { id: 'accounts', label: 'حسابات الدفع' },
  ]

  return (
    <div className="min-h-full bg-[#F7F5F2] pb-8">
      <AppHeader />
      <div className="max-w-5xl mx-auto w-full px-4 md:px-6 pt-4">
        <div className="flex items-center gap-2">
          <span className="w-10 h-10 rounded-2xl kh-grad-navy text-white flex items-center justify-center kh-shadow-lg">
            <ShieldCheck size={18} />
          </span>
          <div>
            <h1 className="text-lg font-extrabold">لوحة الإدارة</h1>
            <p className="text-[11.5px] text-secondary/45">إدارة المتاجر والطلبات وحسابات الدفع</p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-2.5">
          {[
            { label: 'المتاجر', value: stats.stores, icon: StoreIcon, grad: 'kh-grad-primary' },
            { label: 'المنتجات', value: stats.products, icon: Package, grad: 'kh-grad-navy' },
            { label: 'الطلبات', value: stats.orders, icon: ReceiptText, grad: 'kh-grad-green' },
            { label: 'مبيعات مكتملة', value: money(stats.revenue), icon: ShoppingBag, grad: 'kh-grad-sun' },
          ].map((s) => {
            const Icon = s.icon
            return (
              <div key={s.label} className="bg-white rounded-2xl soft-shadow p-3 overflow-hidden relative">
                <span className={`absolute -left-5 -top-6 w-16 h-16 rounded-full ${s.grad} opacity-10`} />
                <span className={`w-8 h-8 rounded-xl ${s.grad} text-white flex items-center justify-center`}>
                  <Icon size={15} />
                </span>
                <div className="text-[16px] font-extrabold mt-1.5 truncate">{typeof s.value === 'number' ? fmt(s.value) : s.value}</div>
                <div className="text-[10.5px] text-secondary/45">{s.label}</div>
              </div>
            )
          })}
        </div>

        <div className="mt-4 bg-white rounded-2xl p-1 flex soft-shadow gap-1">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex-1 rounded-xl py-2.5 text-[12px] font-extrabold transition ${
                tab === t.id ? 'kh-grad-primary text-white kh-shadow-orange' : 'text-secondary/55'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === 'stores' ? (
          <div className="mt-3 space-y-2">
            {loadingStores ? (
              <Spinner label="جارٍ التحميل…" />
            ) : (stores || []).length ? (
              stores.map((s) => (
                <div key={s.id} className="bg-white rounded-2xl soft-shadow p-3 flex items-center gap-3">
                  <ImgBox src={s.logo} alt={s.name} className="w-12 h-12 shrink-0" rounded="rounded-xl" fallbackIcon={StoreIcon} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[12.5px] font-extrabold truncate">{s.name}</span>
                      {s.verified ? <Badge color="#14795A" bg="#E8F8F1">موثّق</Badge> : <Badge color="#B45309" bg="#FEF3C7">غير موثّق</Badge>}
                      {s.suspended ? <Badge color="#B91C1C" bg="#FEE2E2">موقوف</Badge> : null}
                    </div>
                    <p className="text-[10.5px] text-secondary/45 mt-0.5">{categoryName(s.category)} • {s.governorate} • {shortDate(s.createdAt)}</p>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <button
                      onClick={() => setStoreField(s, { verified: !s.verified })}
                      className={`w-8 h-8 rounded-lg flex items-center justify-center ${s.verified ? 'bg-emerald-50 text-emerald-600' : 'bg-[#F7F5F2] text-secondary/50'}`}
                    >
                      <BadgeCheck size={15} />
                    </button>
                    <button
                      onClick={() => setStoreField(s, { suspended: !s.suspended })}
                      className={`w-8 h-8 rounded-lg flex items-center justify-center ${s.suspended ? 'bg-red-50 text-red-500' : 'bg-[#F7F5F2] text-secondary/50'}`}
                    >
                      <Ban size={15} />
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <EmptyState icon={StoreIcon} title="لا توجد متاجر" body="لم يقم أي تاجر بإنشاء متجر بعد." />
            )}
          </div>
        ) : null}

        {tab === 'orders' ? (
          <div className="mt-3 space-y-2">
            {(orders || []).length ? (
              orders.map((o) => {
                const st = statusInfo(o.status)
                return (
                  <button key={o.id} onClick={() => navigate(`/order/${o.id}`)} className="w-full text-right bg-white rounded-2xl soft-shadow p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12.5px] font-extrabold">{o.orderNo}</span>
                      <span className="text-[10.5px] font-extrabold rounded-full px-2 py-0.5" style={{ color: st.color, background: st.bg }}>{st.label}</span>
                    </div>
                    <p className="text-[11px] text-secondary/50 mt-1">{o.storeName} • {o.customerName} • {shortDate(o.createdAt)}</p>
                    <p className="text-[12.5px] font-extrabold text-primary mt-1">{money(o.total)}</p>
                  </button>
                )
              })
            ) : (
              <EmptyState icon={ReceiptText} title="لا توجد طلبات" body="ستظهر هنا كل طلبات المنصة لمتابعتها." />
            )}
          </div>
        ) : null}

        {tab === 'accounts' ? (
          <div className="mt-3">
            <div className="rounded-2xl kh-grad-navy text-white p-4 relative overflow-hidden">
              <span className="absolute -left-8 -bottom-10 w-28 h-28 rounded-full bg-primary/30 blur-2xl" />
              <div className="relative flex items-start gap-3">
                <span className="w-10 h-10 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
                  <Wallet size={18} className="text-primary" />
                </span>
                <div className="flex-1">
                  <h2 className="text-[14px] font-extrabold">حسابات استلام الأموال</h2>
                  <p className="text-[11.5px] text-white/60 leading-relaxed mt-1">
                    اكتب رقم الحساب مرة واحدة فقط — سيظهر لكل عميل يختار «تحويل بنكي / محفظة» في صفحة الدفع، مع زر نسخ.
                    أنت من يؤكد وصول المبلغ لاحقاً من صفحة الطلب.
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between">
              <span className="text-[12px] font-extrabold text-secondary/60">
                {(accounts || []).filter((a) => a.active !== false).length} حساب مفعّل
              </span>
              <Btn size="sm" icon={Plus} onClick={openAdd}>إضافة حساب</Btn>
            </div>

            <div className="mt-2 space-y-2">
              {loadingAccounts ? (
                <Spinner label="جارٍ التحميل…" />
              ) : (accounts || []).length ? (
                accounts.map((a) => {
                  const off = a.active === false
                  return (
                    <div key={a.id} className={`bg-white rounded-2xl soft-shadow p-3.5 ${off ? 'opacity-60' : ''}`}>
                      <div className="flex items-start gap-3">
                        <span className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${off ? 'bg-secondary/10 text-secondary/40' : 'kh-grad-primary-soft text-primary'}`}>
                          {a.kind === 'bank' ? <Landmark size={17} /> : <Smartphone size={17} />}
                        </span>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-[13px] font-extrabold truncate">{a.label || 'حساب'}</span>
                            <Badge color="#33506A" bg="#F3F6F9">{KIND_LABEL[a.kind] || KIND_LABEL.other}</Badge>
                            {off ? <Badge color="#B91C1C" bg="#FEE2E2">موقوف</Badge> : null}
                          </div>
                          <button
                            onClick={() => copyNumber(a)}
                            dir="ltr"
                            className="mt-1 inline-flex items-center gap-1.5 text-[14px] font-extrabold tracking-wide text-secondary"
                          >
                            {a.accountNumber}
                            <Copy size={13} className="text-primary" />
                          </button>
                          {a.beneficiary ? (
                            <p className="text-[11px] text-secondary/50 mt-0.5">باسم: {a.beneficiary}</p>
                          ) : null}
                          {a.note ? <p className="text-[10.5px] text-secondary/40 mt-0.5 leading-relaxed">{a.note}</p> : null}
                        </div>
                        <div className="flex flex-col gap-1.5">
                          <button
                            onClick={() => openEdit(a)}
                            className="w-8 h-8 rounded-lg bg-[#F7F5F2] text-secondary/60 flex items-center justify-center"
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            onClick={() => toggleAccount(a)}
                            className={`w-8 h-8 rounded-lg flex items-center justify-center ${off ? 'bg-emerald-50 text-emerald-600' : 'bg-[#F7F5F2] text-secondary/50'}`}
                          >
                            <Power size={14} />
                          </button>
                        </div>
                      </div>
                    </div>
                  )
                })
              ) : (
                <div className="bg-white rounded-2xl soft-shadow">
                  <EmptyState
                    icon={Wallet}
                    title="لم تُضف أي حساب بعد"
                    body="أضف محفظتك أو حسابك البنكي هنا، وليكن رقماً واحداً على الأقل حتى يستطيع العملاء الدفع بالتحويل."
                    action={<Btn icon={Plus} onClick={openAdd}>إضافة أول حساب</Btn>}
                  />
                </div>
              )}
            </div>

            <p className="mt-3 flex items-start gap-1.5 text-[10.5px] text-secondary/45 leading-relaxed bg-white rounded-2xl p-3">
              <Info size={13} className="text-primary shrink-0 mt-0.5" />
              الإيقاف يخفي الحساب عن العملاء فقط، ولا يحذفه. أرقام الحسابات معلومات عامة يقصد إظهارها للمشترين — لا تضع فيها
              كلمات مرور أو أرقام بطاقات سرية.
            </p>
          </div>
        ) : null}
      </div>

      <Sheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={editing ? 'تعديل حساب' : 'إضافة حساب استلام'}
        footer={
          <Btn full size="lg" disabled={saving} onClick={saveAccount}>
            {saving ? 'جارٍ الحفظ…' : editing ? 'حفظ التعديلات' : 'إضافة الحساب'}
          </Btn>
        }
      >
        <div className="space-y-3">
          <Field label="اسم المحفظة أو البنك" required hint="مثال: محفظة جيب، بنك التضامن، الكريمي">
            <Input value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} placeholder="اسم الحساب كما سيراه العميل" />
          </Field>
          <Field label="النوع">
            <Select value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })}>
              <option value="wallet">محفظة إلكترونية</option>
              <option value="bank">حساب بنكي</option>
              <option value="other">أخرى</option>
            </Select>
          </Field>
          <Field label="رقم الحساب" required hint="اكتب الرقم فقط — سيُعرض للعميل مع زر نسخ">
            <Input
              value={form.accountNumber}
              onChange={(e) => setForm({ ...form, accountNumber: e.target.value })}
              placeholder="مثال: 77xxxxxxx"
              dir="ltr"
              inputMode="numeric"
            />
          </Field>
          <Field label="اسم المستفيد (اختياري)">
            <Input value={form.beneficiary} onChange={(e) => setForm({ ...form, beneficiary: e.target.value })} placeholder="الاسم المسجّل على الحساب" />
          </Field>
          <Field label="ملاحظة للعميل (اختياري)">
            <Textarea
              value={form.note}
              onChange={(e) => setForm({ ...form, note: e.target.value })}
              placeholder="مثال: أرسل المبلغ ثم أرفق صورة التحويل في صفحة الطلب"
            />
          </Field>
        </div>
      </Sheet>
    </div>
  )
}
