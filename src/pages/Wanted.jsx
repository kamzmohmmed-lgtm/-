import AuthModal from '../components/AuthModal.jsx'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PackagePlus, LogIn, Send, ImagePlus, Tag, MapPin, Check, X, Store as StoreIcon } from 'lucide-react'
import AppHeader from '../components/AppHeader'
import { Btn, EmptyState, Spinner, Sheet, Field, Input, Select, Textarea, Badge, SectionTitle } from '../components/ui'
import { ImgBox } from '../components/cards'
import { useLiveShared } from '../lib/useLive'
import { useApp } from '../context/AppContext'
import { auth } from '../lib/auth'
import { db } from '../lib/db'
import { fmt, money, shortDate, uploadImage } from '../api'
import { GOVERNORATES } from '../data/yemen'

export default function WantedPage() {
  const navigate = useNavigate()
  const { user, profile, city, notify } = useApp()
  const [tab, setTab] = useState('open')
  const [createOpen, setCreateOpen] = useState(false)
  const [authModalOpen, setAuthModalOpen] = useState(false)
  const [detail, setDetail] = useState(null)
  const [offerFor, setOfferFor] = useState(null)
  const [busy, setBusy] = useState(false)

  const { data: requests, loading } = useLiveShared('wanted', { order: '-createdAt' })
  const { data: offers } = useLiveShared('wanted_offers', { order: '-createdAt' })
  const { data: stores } = useLiveShared('stores', { order: '-createdAt' })

  const myStore = useMemo(() => (stores || []).find((s) => s.ownerId === user?.id), [stores, user])

  // نموذج الطلب
  const [title, setTitle] = useState('')
  const [desc, setDesc] = useState('')
  const [qty, setQty] = useState('1')
  const [gov, setGov] = useState(city?.governorate || '')
  const [district, setDistrict] = useState(city?.district || '')
  const [expected, setExpected] = useState('')
  const [image, setImage] = useState('')
  const [uploading, setUploading] = useState(false)

  // نموذج العرض
  const [price, setPrice] = useState('')
  const [offerQty, setOfferQty] = useState('')
  const [offerNote, setOfferNote] = useState('')
  const [offerDays, setOfferDays] = useState('')

  const mine = useMemo(() => (requests || []).filter((r) => r.customerId === user?.id), [requests, user])
  const list = tab === 'mine' ? mine : (requests || []).filter((r) => r.status !== 'closed')

  const offersOf = useMemo(() => {
    const map = {}
    ;(offers || []).forEach((o) => {
      map[o.wantedId] = map[o.wantedId] || []
      map[o.wantedId].push(o)
    })
    return map
  }, [offers])

  async function pickImage(file) {
    if (!file) return
    setUploading(true)
    try {
      const url = await uploadImage(file)
      setImage(url)
    } catch {
      notify('تعذّر رفع الصورة', 'error')
    } finally {
      setUploading(false)
    }
  }

  async function createRequest() {
    if (!user) {
      await auth.signIn()
      return
    }
    if (!title.trim() || !gov) {
      notify('اكتب اسم المنتج والمحافظة', 'error')
      return
    }
    setBusy(true)
    try {
      await db.insertShared(
        'wanted',
        {
          title: title.trim(),
          description: desc.trim(),
          qty: Number(qty) || 1,
          governorate: gov,
          district: district.trim(),
          expectedPrice: Number(expected) || 0,
          image,
          customerId: user.id,
          customerName: profile?.name || user.displayName || 'عميل',
          status: 'open',
        },
        undefined,
        { visibleTo: 'public' },
      )
      setCreateOpen(false)
      setTitle('')
      setDesc('')
      setQty('1')
      setExpected('')
      setImage('')
      setTab('mine')
      notify('تم نشر طلبك — سيصلك عرض من التجار')
    } catch (e) {
      notify('تعذّر نشر الطلب', 'error')
    } finally {
      setBusy(false)
    }
  }

  async function sendOffer() {
    if (!user) {
      await auth.signIn()
      return
    }
    if (!price) {
      notify('أدخل السعر المقترح', 'error')
      return
    }
    setBusy(true)
    try {
      await db.insertShared(
        'wanted_offers',
        {
          wantedId: offerFor.id,
          wantedTitle: offerFor.title,
          customerId: offerFor.customerId,
          merchantId: user.id,
          merchantName: myStore?.name || profile?.name || user.displayName || 'تاجر',
          storeId: myStore?.id || '',
          price: Number(price) || 0,
          qty: Number(offerQty) || Number(offerFor.qty) || 1,
          deliveryFee: Number(myStore?.deliveryFee) || 0,
          readyDays: offerDays.trim(),
          note: offerNote.trim(),
          status: 'pending',
        },
        undefined,
        { groupId: 'key:khidmati-offers', visibleTo: `user:${offerFor.customerId}`, writableBy: 'user:' + offerFor.customerId, writableFields: ['status'] },
      )
      setOfferFor(null)
      setPrice('')
      setOfferNote('')
      setOfferQty('')
      setOfferDays('')
      notify('تم إرسال عرضك للعميل')
    } catch (e) {
      notify('تعذّر إرسال العرض', 'error')
    } finally {
      setBusy(false)
    }
  }

  async function decideOffer(offer, status) {
    setBusy(true)
    try {
      await db.updateShared('wanted_offers', offer.id, { status })
      if (status === 'accepted') {
        await db.updateShared('wanted', offer.wantedId, { status: 'closed', acceptedOfferId: offer.id, acceptedMerchant: offer.merchantName })
      }
      notify(status === 'accepted' ? 'تم قبول العرض' : 'تم رفض العرض', 'info')
    } catch (e) {
      notify('تعذّر تحديث العرض', 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="min-h-full bg-[#F7F5F2] pb-8">
      <AppHeader />
      <div className="max-w-3xl mx-auto w-full px-4 md:px-6 pt-4">
        <div className="rounded-3xl bg-[#172B3A] text-white p-4 relative overflow-hidden">
          <div className="absolute -left-6 -bottom-8 w-28 h-28 rounded-full bg-primary/30 blur-2xl" />
          <div className="relative">
            <div className="flex items-center gap-2 text-[11px] font-extrabold text-primary"><PackagePlus size={14} /> اطلب ما تريد</div>
            <h1 className="mt-1.5 text-[17px] font-extrabold">لم تجد المنتج في التطبيق؟</h1>
            <p className="text-[12px] text-white/60 mt-1 leading-relaxed">انشر طلبك وسيصل إلى التجار القادرين على توفيره، ثم اختر العرض الأنسب.</p>
            <Btn className="mt-3" size="sm" onClick={() => (user ? setCreateOpen(true) : setAuthModalOpen(true))} icon={user ? PackagePlus : LogIn}>
              {user ? 'أنشئ طلباً خاصاً' : 'سجّل الدخول لتنشر طلبك'}
            </Btn>
          </div>
        </div>

        <div className="mt-4 bg-white rounded-2xl p-1 flex soft-shadow">
          {[
            { id: 'open', label: 'طلبات العملاء' },
            { id: 'mine', label: `طلباتي (${mine.length})` },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex-1 rounded-xl py-2.5 text-[12px] font-extrabold transition ${tab === t.id ? 'bg-primary text-white' : 'text-secondary/55'}`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="mt-4 space-y-2.5">
          {loading ? (
            <Spinner label="جارٍ التحميل…" />
          ) : list.length ? (
            list.map((r) => {
              const count = (offersOf[r.id] || []).length
              return (
                <button key={r.id} onClick={() => setDetail(r)} className="w-full text-right bg-white rounded-3xl soft-shadow p-3.5 flex gap-3">
                  {r.image ? <ImgBox src={r.image} alt={r.title} className="w-20 h-20 shrink-0" rounded="rounded-2xl" /> : null}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-[13px] font-extrabold leading-snug line-clamp-2">{r.title}</h3>
                      <Badge color={r.status === 'closed' ? '#15803D' : '#B45309'} bg={r.status === 'closed' ? '#DCFCE7' : '#FEF3C7'}>
                        {r.status === 'closed' ? 'مغلق' : 'مفتوح'}
                      </Badge>
                    </div>
                    {r.description ? <p className="text-[11.5px] text-secondary/50 mt-1 line-clamp-2">{r.description}</p> : null}
                    <div className="flex items-center gap-2 mt-1.5 flex-wrap text-[10.5px] text-secondary/45">
                      <span className="flex items-center gap-1"><MapPin size={10} /> {r.district || r.governorate}</span>
                      <span>الكمية: {fmt(r.qty)}</span>
                      {Number(r.expectedPrice) ? <span className="text-primary font-bold">يتوقع {money(r.expectedPrice)}</span> : null}
                    </div>
                    <div className="mt-1.5 flex items-center justify-between">
                      <span className="text-[10.5px] text-secondary/35">{shortDate(r.createdAt)}</span>
                      {count ? <span className="text-[10.5px] font-extrabold text-primary">{count} عرض</span> : null}
                    </div>
                  </div>
                </button>
              )
            })
          ) : (
            <EmptyState
              icon={PackagePlus}
              title="لا توجد طلبات خاصة بعد"
              body="عندما ينشر العملاء طلبات لمنتجات غير متوفرة ستظهر هنا — ويمكنك تقديم عرضك لها."
            />
          )}
        </div>
      </div>

      {/* تفاصيل الطلب + العروض */}
      <Sheet open={!!detail} onClose={() => setDetail(null)} title={detail?.title || 'تفاصيل الطلب'} wide>
        {detail ? (
          <div className="space-y-3">
            {detail.image ? <ImgBox src={detail.image} alt={detail.title} className="w-full h-40" /> : null}
            {detail.description ? <p className="text-[12.5px] text-secondary/65 leading-relaxed">{detail.description}</p> : null}
            <div className="grid grid-cols-2 gap-2 text-[11.5px]">
              <div className="bg-[#F8F9FA] rounded-xl p-2.5"><span className="text-secondary/45 block">الكمية</span><span className="font-extrabold">{fmt(detail.qty)}</span></div>
              <div className="bg-[#F8F9FA] rounded-xl p-2.5"><span className="text-secondary/45 block">الموقع</span><span className="font-extrabold">{detail.district || detail.governorate}</span></div>
              <div className="bg-[#F8F9FA] rounded-xl p-2.5"><span className="text-secondary/45 block">السعر المتوقع</span><span className="font-extrabold text-primary">{Number(detail.expectedPrice) ? money(detail.expectedPrice) : 'غير محدد'}</span></div>
              <div className="bg-[#F8F9FA] rounded-xl p-2.5"><span className="text-secondary/45 block">صاحب الطلب</span><span className="font-extrabold">{detail.customerName || 'عميل'}</span></div>
            </div>

            <SectionTitle title="العروض المقدَّمة" />
            {(offersOf[detail.id] || []).length ? (
              <div className="space-y-2">
                {offersOf[detail.id].map((o) => (
                  <div key={o.id} className="rounded-2xl border border-black/10 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12.5px] font-extrabold flex items-center gap-1"><StoreIcon size={13} className="text-primary" /> {o.merchantName}</span>
                      <span className="text-[13px] font-extrabold text-primary">{money(o.price)}</span>
                    </div>
                    <div className="text-[11px] text-secondary/50 mt-1">
                      الكمية: {fmt(o.qty)} {o.readyDays ? `• التجهيز: ${o.readyDays}` : ''} {Number(o.deliveryFee) ? `• التوصيل ${money(o.deliveryFee)}` : ''}
                    </div>
                    {o.note ? <p className="text-[11.5px] text-secondary/60 mt-1">{o.note}</p> : null}
                    {detail.customerId === user?.id && o.status === 'pending' ? (
                      <div className="flex gap-2 mt-2">
                        <Btn size="sm" disabled={busy} onClick={() => decideOffer(o, 'accepted')} icon={Check}>قبول</Btn>
                        <Btn size="sm" variant="danger" disabled={busy} onClick={() => decideOffer(o, 'rejected')} icon={X}>رفض</Btn>
                      </div>
                    ) : o.status !== 'pending' ? (
                      <Badge className="mt-2" color={o.status === 'accepted' ? '#15803D' : '#B91C1C'} bg={o.status === 'accepted' ? '#DCFCE7' : '#FEE2E2'}>
                        {o.status === 'accepted' ? 'تم قبول هذا العرض' : 'مرفوض'}
                      </Badge>
                    ) : null}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[12px] text-secondary/45 text-center py-4">لا توجد عروض على هذا الطلب بعد.</p>
            )}

            {detail.status !== 'closed' && detail.customerId !== user?.id ? (
              <Btn full icon={Tag} onClick={() => { setOfferFor(detail); setDetail(null) }}>
                قدّم عرض سعرك
              </Btn>
            ) : null}
          </div>
        ) : null}
      </Sheet>

      {/* إنشاء طلب */}
      <Sheet open={createOpen} onClose={() => setCreateOpen(false)} title="اطلب ما تريد" footer={<Btn full disabled={busy} onClick={createRequest}>نشر الطلب</Btn>}>
        <div className="space-y-3">
          <Field label="اسم المنتج أو الخدمة" required>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="مثال: شاشة لابتوب 15 إنش" />
          </Field>
          <Field label="المواصفات والتفاصيل">
            <Textarea value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="النوع، المقاس، اللون، أي تفاصيل تساعد التاجر" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="الكمية">
              <Input value={qty} onChange={(e) => setQty(e.target.value)} inputMode="numeric" />
            </Field>
            <Field label="السعر المتوقع (اختياري)">
              <Input value={expected} onChange={(e) => setExpected(e.target.value)} inputMode="numeric" placeholder="بالريال اليمني" />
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
              <Input value={district} onChange={(e) => setDistrict(e.target.value)} placeholder="مثال: المظفر" />
            </Field>
          </div>
          <label className="flex items-center justify-center gap-2 rounded-2xl border border-dashed border-primary/40 bg-primary/5 py-3 text-[12px] font-extrabold text-primary cursor-pointer">
            <ImagePlus size={15} /> {uploading ? 'جارٍ الرفع…' : image ? 'تم إرفاق صورة — تغييرها' : 'أرفق صورة للمنتج (اختياري)'}
            <input type="file" accept="image/*" className="hidden" onChange={(e) => pickImage(e.target.files?.[0])} />
          </label>
          {image ? <ImgBox src={image} alt="" className="w-full h-32" /> : null}
        </div>
      </Sheet>

      {/* تقديم عرض */}
      <Sheet open={!!offerFor} onClose={() => setOfferFor(null)} title="تقديم عرض سعر" footer={<Btn full disabled={busy} onClick={sendOffer} icon={Send}>إرسال العرض</Btn>}>
        {offerFor ? (
          <div className="space-y-3">
            <div className="rounded-2xl bg-[#F8F9FA] p-3">
              <p className="text-[12.5px] font-extrabold">{offerFor.title}</p>
              <p className="text-[11px] text-secondary/50 mt-1">الكمية المطلوبة: {fmt(offerFor.qty)} • {offerFor.district || offerFor.governorate}</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="سعرك للوحدة" required>
                <Input value={price} onChange={(e) => setPrice(e.target.value)} inputMode="numeric" placeholder="ريال" />
              </Field>
              <Field label="الكمية المتوفرة">
                <Input value={offerQty} onChange={(e) => setOfferQty(e.target.value)} inputMode="numeric" placeholder={String(offerFor.qty || 1)} />
              </Field>
            </div>
            <Field label="مدة التجهيز / التوصيل">
              <Input value={offerDays} onChange={(e) => setOfferDays(e.target.value)} placeholder="مثال: 2 أيام" />
            </Field>
            <Field label="ملاحظات">
              <Textarea value={offerNote} onChange={(e) => setOfferNote(e.target.value)} placeholder="المواصفات، الضمان، شروط التوصيل" />
            </Field>
            <p className="text-[10.5px] text-secondary/40 leading-relaxed">يصل عرضك إلى صاحب الطلب فقط، ولا يراه باقي التجار.</p>
          </div>
        ) : null}
      </Sheet>

      <AuthModal open={authModalOpen} onClose={() => setAuthModalOpen(false)} onNotify={notify} />
    </div>
  )
}
