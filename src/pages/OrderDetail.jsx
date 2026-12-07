import { useMemo, useState, useRef } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  ChevronLeft,
  Download,
  Upload,
  CheckCircle2,
  Circle,
  Phone,
  MapPin,
  Star,
  Store as StoreIcon,
  Clock,
  Banknote,
  ShieldCheck,
  Copy,
  Smartphone,
  Landmark,
} from 'lucide-react'
import { db } from '../lib/db'
import { docs } from '../lib/docs'
import { download } from '../lib/download'
import { useLiveShared } from '../lib/useLive'
import { useApp } from '../context/AppContext'
import { Btn, EmptyState, Spinner, Sheet, Textarea, Field, Badge } from '../components/ui'
import { ImgBox } from '../components/cards'
import { money, dateLabel, uploadImage, copyText } from '../api'
import Logo from '../components/Logo'
import { ORDER_FLOW, PAYMENT_STATUS, statusInfo } from '../data/catalog'

const NEXT_STEP = {
  pending: { to: 'accepted', label: 'قبول الطلب' },
  accepted: { to: 'preparing', label: 'بدء التجهيز' },
  preparing: { to: 'ready', label: 'الطلب جاهز' },
  ready: { to: 'delivering', label: 'خرج للتوصيل' },
  delivering: { to: 'delivered', label: 'تم التسليم' },
}

export default function OrderDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user, notify, profile } = useApp()
  const { data: orders, loading } = useLiveShared('orders', { order: '-createdAt' })
  const order = useMemo(() => (orders || []).find((o) => o.id === id), [orders, id])

  const [busy, setBusy] = useState(false)
  const [reviewOpen, setReviewOpen] = useState(false)
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const invoiceRef = useRef(null)

  if (loading && !order) return <div className="min-h-full bg-white"><Spinner label="جارٍ تحميل الطلب…" /></div>
  if (!order)
    return (
      <div className="min-h-full bg-white">
        <EmptyState
          icon={StoreIcon}
          title="الطلب غير موجود"
          body="قد يكون الطلب قد حُذف، أو لا تملك صلاحية عرضه."
          action={<Btn onClick={() => navigate('/orders')}>طلباتي</Btn>}
        />
      </div>
    )

  const isMerchant = user && (order.storeOwnerId === user.id)
  const isCustomer = user && order.customerId === user.id
  const st = statusInfo(order.status)
  const pay = order.payment || {}
  const payInfo = PAYMENT_STATUS[pay.status] || PAYMENT_STATUS.unpaid
  const stepIndex = ORDER_FLOW.indexOf(order.status)

  async function setStatus(next) {
    setBusy(true)
    try {
      await db.updateShared('orders', order.id, { status: next })
      notify('تم تحديث حالة الطلب')
    } catch (e) {
      notify('تعذّر تحديث الحالة', 'error')
    } finally {
      setBusy(false)
    }
  }

  async function confirmPayment() {
    setBusy(true)
    try {
      await db.updateShared('orders', order.id, { payment: { ...pay, status: 'paid', confirmedAt: new Date().toISOString() } })
      notify('تم تأكيد استلام المبلغ')
    } catch (e) {
      notify('تعذّر تأكيد الدفع', 'error')
    } finally {
      setBusy(false)
    }
  }

  async function uploadProof(file) {
    if (!file) return
    setBusy(true)
    try {
      const url = await uploadImage(file)
      await db.updateShared('orders', order.id, { payment: { ...pay, status: 'proof_sent', proofUrl: url, proofAt: new Date().toISOString() } })
      notify('تم إرسال إثبات التحويل، بانتظار تأكيد التاجر')
    } catch (e) {
      notify('تعذّر رفع الإثبات', 'error')
    } finally {
      setBusy(false)
    }
  }

  async function downloadInvoice() {
    try {
      const file = await docs.pdfFromElement(invoiceRef.current, { size: 'A4', filename: `invoice-${order.invoiceNo || order.orderNo}.pdf` })
      await download.saveFile(file, `invoice-${order.invoiceNo || order.orderNo}.pdf`)
      notify('تم إنشاء الفاتورة')
    } catch (e) {
      notify('تعذّر إنشاء الفاتورة', 'error')
    }
  }

  async function submitReview() {
    setBusy(true)
    try {
      await db.insertShared('reviews', {
        storeId: order.storeId,
        orderId: order.id,
        rating,
        comment: comment.trim(),
        customerName: profile?.name || order.customerName || 'عميل',
      }, undefined, { visibleTo: 'public' })
      await db.updateShared('orders', order.id, { reviewed: true })
      setReviewOpen(false)
      notify('شكراً لتقييمك')
    } catch (e) {
      notify('تعذّر إرسال التقييم', 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="min-h-full bg-[#F7F5F2] pb-10">
      <div className="bg-white border-b border-black/5 pt-[env(safe-area-inset-top,0px)]">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center gap-2">
          <button onClick={() => navigate('/orders')} className="w-9 h-9 rounded-full bg-[#F7F5F2] flex items-center justify-center">
            <ChevronLeft size={17} className="rotate-180" />
          </button>
          <h1 className="text-[16px] font-extrabold flex-1">طلب {order.orderNo}</h1>
          <span className="text-[10.5px] font-extrabold rounded-full px-2 py-1" style={{ color: st.color, background: st.bg }}>{st.label}</span>
        </div>
      </div>

      <div className="max-w-3xl mx-auto w-full px-4 md:px-6 pt-4 space-y-3">
        {/* الحالة */}
        <div className="bg-white rounded-3xl soft-shadow p-4">
          <div className="flex items-center gap-2 mb-3">
            <Clock size={16} className="text-primary" />
            <h2 className="text-[14px] font-extrabold">حالة الطلب</h2>
          </div>
          <div className="space-y-2.5">
            {ORDER_FLOW.map((s, i) => {
              const info = statusInfo(s)
              const done = stepIndex >= i && stepIndex !== -1
              return (
                <div key={s} className="flex items-center gap-2.5">
                  {done ? <CheckCircle2 size={17} className="text-emerald-600 shrink-0" /> : <Circle size={17} className="text-secondary/20 shrink-0" />}
                  <span className={`text-[12.5px] font-bold ${done ? 'text-secondary' : 'text-secondary/40'}`}>{info.label}</span>
                </div>
              )
            })}
            {['rejected', 'cancelled'].includes(order.status) ? (
              <div className="mt-2 rounded-2xl bg-red-50 text-red-600 text-[12px] font-bold p-2.5">
                {order.status === 'rejected' ? `تم رفض الطلب${order.rejectReason ? `: ${order.rejectReason}` : ''}` : 'تم إلغاء الطلب'}
              </div>
            ) : null}
          </div>

          {isMerchant && NEXT_STEP[order.status] ? (
            <div className="mt-3 flex gap-2">
              <Btn full disabled={busy} onClick={() => setStatus(NEXT_STEP[order.status].to)}>
                {NEXT_STEP[order.status].label}
              </Btn>
              {order.status === 'pending' ? (
                <Btn variant="danger" disabled={busy} onClick={() => setStatus('rejected')}>
                  رفض
                </Btn>
              ) : null}
            </div>
          ) : null}
          {isCustomer && ['pending', 'accepted'].includes(order.status) ? (
            <button onClick={() => setStatus('cancelled')} className="mt-3 w-full text-[12px] font-bold text-red-500 py-2">
              إلغاء الطلب
            </button>
          ) : null}
        </div>

        {/* الدفع */}
        <div className="bg-white rounded-3xl soft-shadow p-4">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-[14px] font-extrabold flex items-center gap-2">
              <Banknote size={16} className="text-primary" /> الدفع
            </h2>
            <span className="text-[10.5px] font-extrabold rounded-full px-2 py-0.5" style={{ color: payInfo.color, background: payInfo.bg }}>{payInfo.label}</span>
          </div>
          <p className="text-[12px] text-secondary/60">{pay.method === 'transfer' ? 'تحويل بنكي / محفظة' : 'الدفع عند الاستلام'}</p>

          {pay.method === 'transfer' && pay.accountNumber ? (
            <div className="mt-2.5 rounded-2xl border border-primary/20 bg-[#FFF5ED] p-3 flex items-center gap-3">
              <span className="w-9 h-9 rounded-xl kh-grad-primary text-white flex items-center justify-center shrink-0">
                {/بنك|بنكي/.test(pay.accountLabel || '') ? <Landmark size={16} /> : <Smartphone size={16} />}
              </span>
              <div className="flex-1 min-w-0">
                <div className="text-[11.5px] font-extrabold text-secondary/70">حُوّل المبلغ إلى: {pay.accountLabel || 'حساب التحويل'}</div>
                <div dir="ltr" className="text-[13.5px] font-extrabold text-secondary tracking-wide text-right">{pay.accountNumber}</div>
                {pay.beneficiary ? <div className="text-[10.5px] text-secondary/45">باسم: {pay.beneficiary}</div> : null}
              </div>
              <button
                onClick={async () => {
                  const ok = await copyText(pay.accountNumber)
                  notify(ok ? 'تم نسخ رقم الحساب' : 'تعذّر النسخ', ok ? 'success' : 'error')
                }}
                className="w-9 h-9 rounded-xl bg-white border border-black/10 flex items-center justify-center text-primary shrink-0"
              >
                <Copy size={14} />
              </button>
            </div>
          ) : null}
          {pay.proofUrl ? (
            <a href={pay.proofUrl} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-[11.5px] font-bold text-primary">
              <ShieldCheck size={13} /> عرض إثبات التحويل المرفق
            </a>
          ) : null}

          {isCustomer && pay.method === 'transfer' && pay.status !== 'paid' ? (
            <label className="mt-3 flex items-center justify-center gap-2 rounded-2xl border border-dashed border-primary/40 bg-primary/5 py-3 text-[12px] font-extrabold text-primary cursor-pointer">
              <Upload size={15} /> إرفاق صورة إثبات التحويل
              <input type="file" accept="image/*" className="hidden" onChange={(e) => uploadProof(e.target.files?.[0])} />
            </label>
          ) : null}
          {isMerchant && pay.method === 'transfer' && pay.status !== 'paid' ? (
            <Btn full className="mt-3" disabled={busy} onClick={confirmPayment}>
              تأكيد استلام المبلغ
            </Btn>
          ) : null}
          {pay.method === 'transfer' ? (
            <p className="mt-2 text-[10.5px] text-secondary/40 leading-relaxed">
              إثبات التحويل لا يُعد تأكيداً نهائياً — يبقى الطلب بانتظار تحقق التاجر من وصول المبلغ.
            </p>
          ) : null}
        </div>

        {/* المنتجات */}
        <div className="bg-white rounded-3xl soft-shadow p-4">
          <h2 className="text-[14px] font-extrabold mb-2">المنتجات</h2>
          <div className="space-y-2">
            {(order.items || []).map((i) => (
              <div key={i.id} className="flex items-center justify-between text-[12.5px]">
                <span className="text-secondary/70 truncate">{i.name} <span className="text-secondary/40">× {i.qty}</span></span>
                <span className="font-extrabold">{money(i.price * i.qty)}</span>
              </div>
            ))}
          </div>
          <div className="h-px bg-black/5 my-2.5" />
          <div className="flex justify-between text-[12px] text-secondary/55 py-0.5"><span>المجموع الفرعي</span><span>{money(order.subtotal)}</span></div>
          <div className="flex justify-between text-[12px] text-secondary/55 py-0.5"><span>التوصيل</span><span>{Number(order.deliveryFee) ? money(order.deliveryFee) : 'مجاني'}</span></div>
          <div className="flex justify-between text-[13.5px] font-extrabold pt-1.5"><span>الإجمالي</span><span className="text-primary">{money(order.total)}</span></div>
        </div>

        {/* العنوان + المتجر */}
        <div className="bg-white rounded-3xl soft-shadow p-4 space-y-2">
          <h2 className="text-[14px] font-extrabold flex items-center gap-2"><MapPin size={16} className="text-primary" /> عنوان التوصيل</h2>
          <p className="text-[12px] text-secondary/60 leading-relaxed">
            {order.address?.governorate} - {order.address?.district}<br />
            {order.address?.street}
            {order.address?.landmark ? <><br />علامة مميزة: {order.address.landmark}</> : null}
            {order.address?.notes ? <><br />ملاحظات: {order.address.notes}</> : null}
          </p>
          <a href={`tel:${order.customerPhone}`} className="inline-flex items-center gap-1 text-[12px] font-extrabold text-primary">
            <Phone size={13} /> {order.customerPhone}
          </a>
          <div className="h-px bg-black/5 my-1" />
          <p className="text-[12px] text-secondary/60">المتجر: <span className="font-extrabold text-secondary">{order.storeName}</span></p>
          <p className="text-[11.5px] text-secondary/45">{dateLabel(order.createdAt)}</p>
        </div>

        {isCustomer && order.status === 'delivered' && !order.reviewed ? (
          <Btn full variant="dark" icon={Star} onClick={() => setReviewOpen(true)}>قيّم تجربتك مع المتجر</Btn>
        ) : null}

        <Btn full variant="outline" icon={Download} onClick={downloadInvoice}>تحميل الفاتورة PDF</Btn>

        {/* الفاتورة (تُصدَّر كما هي) */}
        <div className="overflow-hidden rounded-3xl">
          <div ref={invoiceRef} dir="rtl" className="bg-white p-6" style={{ fontFamily: 'Cairo, sans-serif' }}>
            <div className="flex items-start justify-between gap-4 border-b-2 border-[#F47721] pb-4">
              <div className="flex items-center gap-3">
                <Logo className="w-14 h-14 object-contain" alt="" />
                <div>
                  <div className="text-[20px] font-extrabold text-[#172B3A]">خِدمتي</div>
                  <div className="text-[11px] text-[#172B3A]/60">كل ما تحتاجه… في مكان واحد</div>
                </div>
              </div>
              <div className="text-left">
                <div className="text-[16px] font-extrabold text-[#172B3A]">فاتورة إلكترونية</div>
                <div className="text-[11px] text-[#172B3A]/60">رقم الفاتورة: {order.invoiceNo || order.orderNo}</div>
                <div className="text-[11px] text-[#172B3A]/60">رقم الطلب: {order.orderNo}</div>
                <div className="text-[11px] text-[#172B3A]/60">{dateLabel(order.createdAt)}</div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 py-4 text-[11.5px]">
              <div>
                <div className="font-extrabold text-[#172B3A] mb-1">بيانات العميل</div>
                <div className="text-[#172B3A]/70">{order.customerName}</div>
                <div className="text-[#172B3A]/70">{order.customerPhone}</div>
                <div className="text-[#172B3A]/70">{order.address?.governorate} - {order.address?.district}</div>
                <div className="text-[#172B3A]/70">{order.address?.street}</div>
              </div>
              <div>
                <div className="font-extrabold text-[#172B3A] mb-1">بيانات التاجر</div>
                <div className="text-[#172B3A]/70">{order.storeName}</div>
                <div className="text-[#172B3A]/70">حالة الطلب: {statusInfo(order.status).label}</div>
                <div className="text-[#172B3A]/70">طريقة الدفع: {pay.method === 'transfer' ? 'تحويل' : 'عند الاستلام'}</div>
                <div className="text-[#172B3A]/70">حالة الدفع: {payInfo.label}</div>
              </div>
            </div>

            <table className="w-full text-[11.5px]" style={{ borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: '#F47721', color: '#fff' }}>
                  <th style={{ padding: '8px', textAlign: 'right' }}>المنتج</th>
                  <th style={{ padding: '8px', textAlign: 'center' }}>الكمية</th>
                  <th style={{ padding: '8px', textAlign: 'center' }}>سعر الوحدة</th>
                  <th style={{ padding: '8px', textAlign: 'left' }}>الإجمالي</th>
                </tr>
              </thead>
              <tbody>
                {(order.items || []).map((i) => (
                  <tr key={i.id} style={{ borderBottom: '1px solid #EEE' }}>
                    <td style={{ padding: '8px', textAlign: 'right', color: '#172B3A' }}>{i.name}</td>
                    <td style={{ padding: '8px', textAlign: 'center', color: '#172B3A' }}>{i.qty}</td>
                    <td style={{ padding: '8px', textAlign: 'center', color: '#172B3A' }}>{money(i.price)}</td>
                    <td style={{ padding: '8px', textAlign: 'left', color: '#172B3A' }}>{money(i.price * i.qty)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="mt-4 flex justify-end">
              <div className="w-64 text-[12px]">
                <div className="flex justify-between py-1 text-[#172B3A]/70"><span>المجموع الفرعي</span><span>{money(order.subtotal)}</span></div>
                <div className="flex justify-between py-1 text-[#172B3A]/70"><span>التوصيل</span><span>{money(order.deliveryFee)}</span></div>
                <div className="flex justify-between py-2 border-t border-[#F47721] font-extrabold text-[#F47721] text-[13.5px]"><span>المبلغ النهائي</span><span>{money(order.total)}</span></div>
              </div>
            </div>

            <div className="mt-5 border-t border-[#EEE] pt-3 text-[10.5px] text-[#172B3A]/55 leading-relaxed">
              هذه فاتورة إلكترونية صادرة من تطبيق خِدمتي. للاستفسارات تواصل مع المتجر عبر بيانات الطلب.
            </div>
          </div>
        </div>
      </div>

      <Sheet open={reviewOpen} onClose={() => setReviewOpen(false)} title="تقييم المتجر">
        <div className="space-y-3">
          <div className="flex items-center justify-center gap-2">
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} onClick={() => setRating(n)}>
                <Star size={30} className={n <= rating ? 'text-[#F5A623]' : 'text-secondary/20'} fill={n <= rating ? '#F5A623' : 'none'} />
              </button>
            ))}
          </div>
          <Field label="ملاحظتك (اختياري)">
            <Textarea value={comment} onChange={(e) => setComment(e.target.value)} placeholder="كيف كانت تجربتك مع المتجر؟" />
          </Field>
          <Btn full disabled={busy} onClick={submitReview}>إرسال التقييم</Btn>
        </div>
      </Sheet>
    </div>
  )
}
